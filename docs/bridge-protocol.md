# 本地桥任务协议 v1

这份协议描述 Tela 供应商与 `telaStart` 启动的本地 CLI 兼容桥之间的请求。Toonflow 用户不需要手工调用；它用于明确桥会接受什么、拒绝什么，以及每次真实运行留下了哪些证据。

## 提交任务

`POST /v1/tasks` 接收 JSON。`protocolVersion` 必须为 `1`，`recipeId` 选择注册表里的配方，其余字段必须由配方声明且类型正确。未知字段直接返回 HTTP 400，不再被静默忽略。

| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `protocolVersion` | 整数 | 固定为 `1` |
| `recipeId` | 字符串 | `fl2va-turbo8`、`ref2va-pika6` 或 `ref2va-singularity-v3` |
| `prompt` | 字符串 | 非空 |
| `seed` | 整数 | 1 至 9007199254740991；供应商默认随机生成并写入清单 |
| `durationSeconds` | 整数 | 4–15；帧数向上对齐到 `17k + 5` |
| `resolution` | 字符串 | 配方声明的 `480p` 或 `768p` |
| `aspectRatio` | 字符串 | 配方声明的五种画幅 |
| `generateAudio` | 布尔 | 三个配方都固定为 `true` |
| `firstFrame`、`lastFrame` | 图片 data URI | 仅 FL2VA；供应商按所选模式决定首尾帧组合 |
| `references` | 对象数组 | 仅 Ref2VA；1–16 项，每项只允许 `{ data: 图片 data URI }` |

图片支持 PNG、JPEG、WebP，每张上限 32 MB；服务端会核对 data URI 的 MIME 与文件魔数。参考图尺寸档由配方统一决定，不接受请求自选。旧的无类型 `POST /v1/videos` 现在返回 HTTP 410，避免旧调用悄悄绕过校验。

配方的底座、LoRA 文件与强度、采样器、步数、CFG、shift、knots、音频、解码精度与参考尺寸都由注册表解析。调用者不能通过请求覆盖这些字段。CLI 的启动参数从最终生效配方生成，不把请求里的任意字符串拼进命令行。V3 的 LoRA 栈为空并且不声明 knots：桥传 `--lora none`，不传 `--lora` 文件参数，也不传 `--knots`，由 Tela 使用默认时间步调度。

## 查询、成片与取消

| 方法与路径 | 返回 |
| --- | --- |
| `GET /v1/tasks/{id}` | 任务状态、进度、配方 ID、seed、帧数和 `manifest_url` |
| `GET /v1/tasks/{id}/manifest` | 最近一次写入的运行清单 |
| `GET /v1/tasks/{id}/content` | 完成任务的成片字节；支持单段 `Range: bytes=start-end` |
| `DELETE /v1/tasks/{id}` | 排队中移出队列，运行中向 CLI 子进程发送 SIGTERM，并记录取消原因 |
| `GET /health` | 桥版本、协议版本、探测到的 Tela 版本、运行与排队数量 |

旧路径 `GET /v1/videos/{id}`、`/manifest`、`/content` 与 `DELETE /v1/videos/{id}` 暂时保留为只读或取消别名，便于已有排错脚本过渡。新的供应商只使用 `/v1/tasks/{id}`。

## 运行清单

每个被接受的任务在 `~/.telaForToonflow/work/jobs/<任务ID>/` 留存自己的提示词文本、输入图片、`tela-cli.log`、`manifest.json` 与成功时的 `output.mp4`。清单在入队、开始、进度更新、取消或结束时原子写入。主要字段如下。

| 字段 | 内容 |
| --- | --- |
| `manifestVersion`、`jobId`、`protocolVersion` | 清单与任务标识 |
| `bridge` | 桥名、桥版本、协议版本、从 `tela.exe --version` 探测到的版本 |
| `recipe` | 配方 ID、注册表版本、配方完整快照与 SHA-256 修订号 |
| `request` | 提示词哈希、seed、时长、清晰度、画幅与音频设定 |
| `inputs` | 每个输入的角色、编号、落盘文件名、MIME、字节数与 SHA-256 |
| `resolved`、`effectiveArgs` | 最终生效的解析参数与实际传给 CLI 的参数；其中保存本机路径，分享前请检查 |
| `timings` | 入队、启动、结束时间，排队等待、CLI 进程耗时、首步输出耗时与总耗时 |
| `progress` | 观测次数、最后解析到的步数与总步数 |
| `vram` | 整卡 `memory.used` 的周期采样基线、峰值与增量，明确标注为整卡口径；不可用时记录 `unavailable` |
| `output`、`exit`、`error` | 成片路径、字节数与 SHA-256；退出原因、退出码与信号；失败时的可读尾行 |
| `logs.cli` | 该任务单独的 CLI 日志绝对路径 |

显存遥测包含同一张卡上其他进程的占用，不能当作单任务显存。若系统没有提供 `nvidia-smi`，清单会明确写 `unavailable`，不推断数值。日志尾行会去掉加载横幅，保留真实错误信息。

## 当前边界

- 桥仍是每条任务启动一次 `tela.exe render`，由桥串行排队；一次失败或取消不会重用上一个任务的子进程。
- 协议 v1 只覆盖当前三条已验证配方和它们的文字、首尾帧与图片参考输入。它不接受参考视频、参考音频、外部音频路径、任意 LoRA、任意采样参数或 `other` 扩展。
- 供应商仍在 Toonflow 的受限 VM 中运行并生成新 seed；要让某次运行可复现，先在清单里查实际 seed，再通过受信任的本地开发或后续显式配方入口复跑。请求目前没有用户指定 seed 字段。
- `manifest.json`、CLI 日志、输入图片与成片不会自动清理。向别人分享前请检查其中是否包含提示词、本机路径、私人图片或成片。
