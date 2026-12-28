# ~/.pi 配置仓库

pi 全局配置目录 `~/.pi` 本体即本仓库。只跟踪 `.gitignore` 白名单内的文件，其余一律忽略。

## 跟踪内容

| 文件 | 说明 |
|---|---|
| `agent/settings.json` | 全局设置；不含密钥、设备 ID、绝对路径 |
| `agent/AGENTS.md` | 全局约定 |
| `agent/keybindings.json` | 快捷键 |
| `agent/mcp-adapter.json` | MCP 服务器（playwright、anki） |
| `agent/models.example.json` | 自定义 provider 模板；真实 `models.json` 含 apiKey，不入库 |
| `agent/npm/package.json` + `package-lock.json` | npm 包版本锚，pi 启动时按此安装 |
| [`agent/extensions/stderr-guard/`](agent/extensions/stderr-guard/docs/README.zh-CN.md) | 自动加载，只读检查丢弃标准错误且输出为空时提醒 |
| [`agent/extensions/write-guard/`](agent/extensions/write-guard/docs/README.zh-CN.md) | 自动加载，防止覆盖未读或已变更的文件 |
| `agent/extensions/ant-ling-decision.ts` | 凭据走 `pi auth login` |
| `agent/extensions/gondolin-launcher/index.ts` | `--gondolin` 启动器，仅带旗标时加载 gondolin |
| `agent/extensions-available/gondolin/` | Gondolin 沙箱扩展源码与依赖锁，不自动加载 |
| `agent/bin/pi-extedit` | Ctrl+G 外部编辑器：WezTerm 右侧分屏开 nvim |
| `agent/scripts/ssh-run` | 密码走 keyring 的 ssh 包装 |
| `agent/scripts/task_status.py` | 任务进度条写入器 |
| `agent/scripts/audit-privacy.py` | push 前隐私审计 |


## 新设备复现

1. `git clone <url> ~/.pi`
2. `cp ~/.pi/agent/models.example.json ~/.pi/agent/models.json`，填入 apiKey
3. `pi auth login` 登录各 provider
4. `git clone https://github.com/codelllc09/pi-extensions.git ~/Work/pi-extensions`
   本地包按 `settings.json` 中的相对路径加载；没有该仓库时移除对应条目
5. `git clone https://github.com/codelllc09/skills.git ~/Work/skills && bash ~/Work/skills/install.sh`
   装 13 个 skill 到 `~/.agents/skills`；`tui-test` 的 tag 取自本机 `tui-test --version`，先装该 CLI 再跑
6. `bash ~/Work/pi-extensions/install-these-pkgs.sh && bash ~/Work/pi-extensions/install-recommended-pkgs.sh`
   settings.json 里已声明的 npm 包按 `agent/npm/package-lock.json` 一次装齐（版本精确），未声明的走 `pi install`。
   **勿用 `pi update --extensions`**——它对未钉版本的包强制 `@latest` 并改写 lock；有意升级后重新提交 `agent/npm/package.json` 与 `package-lock.json`
7. `ln -s "$HOME/.pi/agent/bin/pi-extedit" ~/.local/bin/`
   `externalEditor` 以裸命令名查找；Linux 下 pi 不经 shell 启动，`~` 不展开，需 `~/.local/bin` 在 PATH
8. `cd ~/.pi/agent/extensions-available/gondolin && npm ci --ignore-scripts`
   gondolin 仅 `pi --gondolin` 时使用；不装依赖也能启动 pi，只是带旗标时会加载失败

## 新增跟踪文件

在 `.gitignore` 末尾加 `!` 规则；提交前跑 `python3 agent/scripts/audit-privacy.py --ids <本机用户名>`。
