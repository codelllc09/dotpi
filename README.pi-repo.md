# ~/.pi 版本控制

这个仓库只跟踪白名单里的文件（见 `.gitignore`）：

- `agent/extensions/dev-environment.ts` — 本机编辑/容器验证扩展
- `agent/dev-environment/` — Containerfile、启动脚本、README
- `agent/settings.json` — 全局设置（无密钥；auth.json 永不入库）

其余（auth、sessions、npm 包、缓存、skills）一律忽略。要跟踪新文件，在 `.gitignore` 末尾加对应 `!` 规则。

## 当前未完成事项（Roadmap）

- worktree 模式：容器挂载临时 `git worktree` 而非项目根，试验在旁路树进行，diff 审查后再合并（详见 agent/dev-environment/README.md 的 Roadmap）
- Obsidian 插件项目试点 `/dev-init`
