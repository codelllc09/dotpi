# ~/.pi 版本控制

这个仓库只跟踪白名单里的文件（见 `.gitignore`）：

- `agent/extensions/dev-environment.ts` — 本机编辑/容器验证扩展
- `agent/dev-environment/` — Containerfile、启动脚本、README
- `agent/settings.json` — 全局设置（无密钥；auth.json 永不入库）

其余（auth、sessions、npm 包、缓存、skills）一律忽略。要跟踪新文件，在 `.gitignore` 末尾加对应 `!` 规则。

## 当前未完成事项（Roadmap）

### 迭代阶段（试点后）

- worktree 模式：容器挂载临时 `git worktree` 而非项目根，试验在旁路树进行，diff 审查后再合并（详见 agent/dev-environment/README.md 的 Roadmap）
- Obsidian 插件项目试点 `/dev-init`

### 迁出阶段（频繁迭代/上测试时触发）

搬家清单：
- `mkdir ~/Work/pi-dev-environment && git init`
- 迁移 `dev-environment.ts` + `dev-environment/{Containerfile, start-dev-environment.sh, README.md}`
- `EXTENSION_ROOT = join(getAgentDir(), "dev-environment")` → `import.meta.dirname`（构建上下文随包走）
- settings.json packages 加 `"../../Work/pi-dev-environment"`（nerdfont-unescape 同款模式）
- ~/.pi/.gitignore 删两条白名单，~/.pi 仓库 `git rm` 记录

### 开源准备（与搬家无依赖，可提前做）

- Containerfile：中科大镜像源改 `ARG` 构建参数，默认 Debian 官方源
- 纯函数抽离：`canRunOnHost` / `isBlockedReleaseCommand` / `isolatedPaths` / `containerCwd` / `isolatedVolumeName` → `routing.ts`，配 vitest；绕过手法（`$()`、`env` 前缀、`sed -i`、`find -delete`、`tee`）逐一写成用例
- package.json + pi manifest（`pi install npm:`）+ LICENSE（MIT）
- README 重构：英文 `README.md` 为正式版 + `README.zh-CN.md`，顶部语言徽章互链
