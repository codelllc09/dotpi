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
| `agent/extensions/ant-ling-decision.ts` | 凭据走 `pi auth login` |
| `agent/bin/pi-extedit` | Ctrl+G 外部编辑器：WezTerm 右侧分屏开 nvim |
| `agent/scripts/ssh-run` | 密码走 keyring 的 ssh 包装 |
| `agent/scripts/task_status.py` | 任务进度条写入器 |
| `agent/scripts/audit-privacy.py` | push 前隐私审计 |

永不入库：`auth.json`、`models.json`、`trust.json`、`sessions/`、`status/`、`npm/`、各类缓存。

## 新设备复现

1. `git clone <url> ~/.pi`
2. `cp ~/.pi/agent/models.example.json ~/.pi/agent/models.json`，填入 apiKey
3. `pi auth login` 登录各 provider
4. `ln -s "$HOME/.pi/agent/bin/pi-extedit" ~/.local/bin/`
   （`externalEditor` 以裸命令名查找；Linux 下 pi 不经 shell 启动，`~` 不展开，需 `~/.local/bin` 在 PATH）
5. `packages` 里三个本地包指向 `~/Work/pi-extensions/packages/`；没有该仓库则删去对应三项

## 新增跟踪文件

在 `.gitignore` 末尾加 `!` 规则；提交前跑 `python3 agent/scripts/audit-privacy.py --ids <本机用户名>`。
