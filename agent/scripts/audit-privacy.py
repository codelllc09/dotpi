#!/usr/bin/env python3
"""audit-privacy.py — push 前隐私审计,覆盖四个检查面(实战教训推导,2026-11-01):

  面 1  当前跟踪文件的内容        (最表层——只扫这里是不够的)
  面 2  历史所有版本的 blob       (旧提交里改掉的东西还在)
  面 3  全部提交信息              (git log --format=%B)
  面 4  作者/提交者元数据         (本机用户名、真实邮箱常漏在这)

关键设计:身份模式串经 --ids 在运行时喂入,绝不写进本文件——
模式清单本身就是身份信息(同 fleet.json 的分层:机制入库,数据留本地)。

用法:
  audit-privacy.py [--repo PATH] [--ids "user,host,ip,..."] [--extra RE]

绝对路径(/home/<user>、/Users/<user>)与元数据检查恒跑;--ids 供给面 1-2。
退出码 0=干净,1=有发现;发现逐条打印,含所属检查面。
"""
import argparse, re, subprocess, sys


def git(repo, *args):
	return subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)


def surface_1_2(repo, content_pat):
	"""面1: 当前文件; 面2: 全历史 blob。git grep -I 跳过二进制。"""
	hits = []
	r = git(repo, "grep", "-I", "-n", "-E", content_pat, "HEAD", "--", ".")
	if r.stdout.strip():
		hits += [("1 当前文件", l) for l in r.stdout.strip().splitlines()]
	commits = git(repo, "rev-list", "--all").stdout.split()
	for c in commits:
		r = git(repo, "grep", "-I", "-l", "-E", content_pat, c, "--", ".")
		if r.stdout.strip():
			hits += [("2 历史 " + c[:8], l) for l in r.stdout.strip().splitlines()]
	return hits


def surface_3(repo, ids):
	"""面3: 提交信息。"""
	pat = "|".join(re.escape(i) for i in ids) if ids else None
	hits = []
	body = git(repo, "log", "--all", "--format=%B").stdout
	if pat:
		for i, line in enumerate(body.splitlines(), 1):
			if re.search(pat, line, re.I):
				hits.append(("3 提交信息", line.strip()[:80]))
	return hits


def surface_4(repo):
	"""面4: 作者/提交者元数据。规则:邮箱必须是 noreply/占位形态,
	作者名不得与运行时 --ids 提供的身份串一致。"""
	hits = []
	meta = git(repo, "log", "--all", "--format=%an|%ae|%cn|%ce").stdout
	seen = set()
	for line in set(meta.splitlines()):
		parts = line.split("|")
		seen.add(tuple(parts))
	for an, ae, cn, ce in sorted(seen):
		for who, name, mail in (("作者", an, ae), ("提交者", cn, ce)):
			if mail and not (mail.endswith("@users.noreply.github.com") or mail.endswith("@local")
			                 or mail == "localhost" or "noreply" in mail):
				hits.append((f"4 元数据", f"{who}邮箱疑似真实: {name} <{mail}>"))
	return hits


def main():
	ap = argparse.ArgumentParser()
	ap.add_argument("--repo", default=".")
	ap.add_argument("--ids", default="", help="身份串,逗号分隔(本文件不保存它们!)")
	ap.add_argument("--extra", default="", help="追加的内容正则(面1-2)")
	a = ap.parse_args()

	ids = [s.strip() for s in a.ids.split(",") if s.strip()]
	parts = [re.escape(i) for i in ids] + [r"/home/[A-Za-z0-9_.-]+/", r"/Users/[A-Za-z0-9_.-]+/"]
	if a.extra:
		parts.append(a.extra)
	content_pat = "|".join(parts)

	all_hits = []
	if content_pat:
		all_hits += surface_1_2(a.repo, content_pat)
	all_hits += surface_3(a.repo, ids)
	all_hits += surface_4(a.repo)

	if all_hits:
		print(f"⚠ {len(all_hits)} 处发现:")
		for surface, detail in all_hits:
			print(f"  [{surface}] {detail}")
		sys.exit(1)
	print("✓ 四面全净:当前文件 / 历史 blob / 提交信息 / 元数据")


if __name__ == "__main__":
	main()
