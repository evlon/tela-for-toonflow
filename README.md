# Tela for Toonflow

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> 非官方社区适配。把本机的 [Tela](https://github.com/sfumato-ai/tela) 推理引擎接入 [Toonflow](https://github.com/Toonflow/Toonflow)，提供带原生音频的 MiniMax H3 FL2VA 与 Ref2VA 视频供应商、本地服务管理和模型下载面板，以及把已完成素材排成新成片的原生节点「Tela 成片」。Ref2VA Pika6 支持参考图片、参考视频与独立音频参考输入；另有可选的 AnyFlow2 四步蒸馏 LoRA 配方。插件代码以 MIT 许可开源；Tela、Toonflow、MiniMax H3 及其权重不包含在本仓库中。

English overview: **Tela for Toonflow** is a community tool plugin plus canvas nodes that let Toonflow use a locally installed Tela engine for FL2VA and Ref2VA video generation with audio. Ref2VA Pika6 accepts reference images plus optional video and audio references; Singularity V3 accepts reference images only. An optional experimental Ref2VA recipe folds the AnyFlow2 LoRA into the INT8 base for four-step sampling. The optional Tela Studio node arranges finished clips on one timeline with trim, per-clip audio, independent audio and version-safe snapshots, then exports a whole film or episode files. Its optional AI assistant uses a Toonflow-configured model to read the canvas and propose selections; nothing is collected until the user accepts. Studio does not generate media. The generation path requires a separate Tela installation, model weights, and FFmpeg. The documentation below is in Chinese.

把本机的 [Tela](https://github.com/sfumato-ai/tela) 视频推理引擎接成 Toonflow 的本地媒体供应商。装上这个工具插件后，Toonflow 的 Agent 可以安装供应商、启动或停止 Tela 服务并检查状态；画布里的视频节点随即可以选到 **本地 Tela · MiniMax H3（Turbo8 / Ref2VA / Singularity V3 / AnyFlow2）**。

## 它提供什么

- **一个 Toonflow 媒体供应商：** 文件 `telaLocalH3.ts`，包含四个模型，生成时自动带原生音频。Ref2VA Pika6 在接受图片的同时可接受一个 MP4 参考视频和/或一段独立参考音频。Singularity V3 是独立可选的原生 Ref2VA 底座，不加载 LoRA，不替换 Pika6，输入仍只接受参考图片。AnyFlow2 是建立在 Ref2VA INT8 底座上的可选实验配方，以 `fold` 合并蒸馏 LoRA 后使用 Euler 四步采样；本次只验收了 4 秒、480p、16:9 的参考图输入。
- **一个工具插件：** 包内自带上述供应商源码和本地兼容服务桥。安装工具不会自动改供应商；让 Agent 调用 `telaInstall` 才会把供应商安全地加进 Toonflow。
- **服务管理：** `telaStart` 在后台启动本插件自带的本地兼容桥；桥把每个任务交给官方 `tela render` CLI 串行执行。`telaStop` 只停自己启动的桥及其当前任务，`telaStatus` 检查 Tela、模型、FFmpeg、端口、已有供应商和服务状态，`telaLogs` 读服务日志，`telaUninstall` 只卸载本插件添加的供应商文件。
- **模型下载与管理：** `telaModels` 统一负责查询模型目录与下载任务、按当前配置补齐缺失模型、下载/暂停/继续/取消以及校验文件；`action=start` 单独启动模型中心后台。模型下载默认来自 ModelScope，也可以明确选择 HF-Mirror；Singularity V3 只从 HF-Mirror 下载。状态结果同时按配方列出所需底座、LoRA、文本编码器与 VAE 是否齐备并通过校验，不把“文件在磁盘上”当成“配方就绪”。
- **配套画布节点：** 仓库里的 `telaModelCenter.umd.js` 是可选安装的独立节点插件。装上后，在 Toonflow 画布添加「Tela 模型中心」，即可先查看四条配方是否就绪、缺什么或待校验，再查看单个模型的占用空间、下载进度，并用按钮下载、暂停、继续、取消或校验文件。
- **配套成片节点：** 仓库里的 `telaStudio/` 是另一个可选安装的原生节点插件。它在 Toonflow 当前工作区内编排已经完成的视频和音频，支持主视频轨片段排序与裁剪、逐段原声或静音、一条独立音轨、冻结源版本，并导出整片或按目标时长分集的 H.264 / AAC MP4。AI 助手只读取画布快照并提出结构化的选片建议，只有用户确认后才采集；它不直接改动工程。Studio 不调用 Tela，也不生成素材。

| 供应商里的模型 | 做什么 | 输入 |
| --- | --- | --- |
| **MiniMax H3 Turbo8（带原生音频）** | 文生视频、首帧/尾帧图生视频 | 提示词，可选一张首帧或尾帧图片 |
| **MiniMax H3 Ref2VA Pika6（参考主体 · 原生音频）** | 参考人物、角色、场景或道具生视频，可选动作视频线索或声音参考 | 提示词、1–16 张参考图片；可另接 1 个 MP4 参考视频和/或 1 段参考音频 |
| **MiniMax H3 Ref2VA Singularity V3（参考主体 · 原生音频）** | 独立可选的参考主体视频底座，更重视主体细节与动作 | 提示词和 1–16 张参考图片 |
| **MiniMax H3 Ref2VA AnyFlow2 四步（参考主体 · 原生音频 · 实验可选）** | 独立可选的 INT8 Ref2VA 加 AnyFlow2 LoRA 配方，四步采样 | 提示词和 1–16 张参考图片；本次只验收 2 张参考图、4 秒、480p、16:9 |

它不会修改 Toonflow 原有的 ComfyUI 供应商、模型、节点或别人的服务。

## 适用环境与实测结果

- Windows 11 + Toonflow 桌面端（2026-12-27 版本）。
- Tela v0.6.1、RTX 5060 Ti 16GB。Tela 本体和模型是独立安装的，不随插件分发。
- 实测配置：工具插件本地兼容桥调用官方 `tela.exe render`；FL2VA INT8 DiT 或 Ref2VA INT8 DiT；NVFP4-AWQ 文本编码器 `qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors`；INT8 视频 VAE + FP32 音频 VAE；Spark 开启。v1.3.1 回填了两种模型的真实生成记录；v1.4.0 增加工具侧和画布侧的模型下载管理，不改变已有生成桥与供应商协议。v1.4.1 只更新画布节点 v1.0.2，把面板加宽到 460 像素并让标签与页脚换行。公开发布版 v1.4.2 和节点 v1.0.3 整理了作者信息、默认路径说明和公开文档，没有改动运行逻辑。1.5.0-dev.2 新增共享配方注册表和类型化桥任务协议；1.5.0-dev.3 让状态和节点显示配方级依赖是否校验通过；1.5.0-dev.5 增加 Singularity V3 独立可选底座、HF-Mirror 下载源与热重启，并修复类型化桥的 knots 数组、参考图片传递和 V3 无 LoRA 参数。1.5.0-dev.6 把桥协议升级到 v2，让 Pika6 接受参考视频与独立音频；V3 与旧输入范围不受影响。1.5.0-dev.7 增加可选的 AnyFlow2 四步 Ref2VA 配方和模型中心条目，桥协议仍为 v2，原有四条输入的默认行为不变。1.5.0-dev.8 修正内嵌模型服务版本为 1.2.1，并在中继不能启动模型中心时显示本地路径，不用外部浏览器替代 Toonflow 节点。1.5.0-dev.9 让供应商在发任务前按各配方的实际时长、清晰度和画幅范围拒绝越界请求，并让模型管理工具的先决校验不再触发后台启动。1.5.0-dev.10 在本地桥加入固定配方的潜空间续拍接口，配套新增「Tela 接缝续拍」原生节点；单个固定链已在隔离 Toonflow 桌面端跑通，成功与取消保留旧成片都经过实机检查。下面的公开记录是已发布的 1.3.x 数据；开发版真机回归、V3、参考媒体、AnyFlow2 与接缝续拍见 [验证记录](docs/verification.md)和[接缝续拍实测](docs/seam-runtime.md)。
- **FL2VA Turbo8：** `minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors` 用 `:1.0:fold`；Euler、CFG 1.0、8 步、shift 6/3、9 点 LightX2V LightTransfer knots。2026-12-28 经 Toonflow 视频节点真实生成成功：480p、16:9、4 秒，成片 864×480、24 fps、107 帧、4.458 秒，H.264 视频与 AAC 立体声音频。桥记录任务总耗时 68.1 秒；本次新进程冷加载 20.0 秒，CLI 渲染 67.7 秒，其中 DiT 35.4 秒、文本编码 5.2 秒、VAE 解码 4.6 秒、其余约 22.5 秒，峰值显存 13.41 GiB。旧版 `tela serve` 已加载且命中缓存时曾测得单条 157.3 秒；两套耗时口径不同，不直接当作同一基线的加速比。视频专用 Turbo LoRA 搭配原生音频、CFG 1.0 时 CLI 会提示音频可能欠佳；本条保留音轨且能播放，音频质量未做正式评测。
- **Ref2VA Pika6：** `pika_h3_flex_ref2va_v1_bf16.safetensors` 用 `:1.0:fold`，适配 INT8 底座的融合计算；LCM、CFG 1.0、6 步、shift 12/3、Pika 7 点 knots `1.0,0.972973,0.923077,0.8,0.571429,0.333333,0.0`。2026-12-28 经 Toonflow 视频节点真实生成两次成功。第二次用 2 张参考图，480p、16:9、4 秒，成片 864×480、24 fps、107 帧、4.458 秒，H.264 视频与 AAC 立体声音频。官方 CLI 任务从启动到完成 65.1 秒，其中渲染 64.6 秒，模型冷加载就绪 8.7 秒，新提示词文本编码约 6 秒，日志显存峰值 13.43 GiB。第一次 57.0 秒是因为同一提示词命中缓存，不代表每条都这么快。以上是 RTX 5060 Ti 16GB 的单条样片，不是对所有提示词的性能承诺。
- **Ref2VA Singularity V3：** `Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors` 是独立可选的原生底座，不加载 LoRA；Euler、CFG 1.0、25 步、shift 6/3，Tela 默认时间步调度，不加 knots。2026-12-28 经 Toonflow 视频节点以 `h3Ref2vaSingularityV3` 真实生成：2 张参考图、480p、16:9、4 秒，成片 864×480、24 fps、107 帧、4.458 秒，H.264 视频与 AAC 32 kHz 立体声音频。桥记录总耗时 188.4 秒，其中采样 172.5 秒、VAE 解码 4.9 秒，渲染合计 187.7 秒。成片音轨可解码且未削波，平均电平约 −44.2 dBFS、峰值约 −16.4 dBFS；没有做人类听感评审。以上是 RTX 5060 Ti 16GB 的单条样片，不是对所有提示词的性能承诺。
- **Ref2VA Pika6 · 参考视频动作样例：** 在同一 Toonflow 真实链路中，以 2 张参考图、1 个 1.29 MB 的 5 秒 MP4 参考视频、480p、16:9、5 秒为输入；请求实际为 124 帧、864×480、24 fps、约 5.167 秒，H.264 视频与 AAC 音轨。桥 0.9.0 记录总耗时 124.882 秒，整卡采样显存从基线 984 MiB 到峰值 14596 MiB；实际参数包含两条图片 `--ref`、一条视频 `--ref` 和 `--audio forced`。成片 975234 字节，SHA-256 `f537717b52c7b0053688aeeadc6a34f641c47cea80af558227d3195aae467e5f`。目视确认人物、旧设备和双手动作在抽样的起点、转折、终点与 1:1 裁切中连续；未做动作复刻精度、逐帧质量或跨素材保证。
- **Ref2VA Pika6 · 独立音频参考样例：** 同样从 Toonflow 节点提交 2 张参考图和 1 段 WAV 音频参考，480p、16:9、5 秒、无参考视频；桥记录总耗时 80.438 秒，整卡采样显存从基线 1016 MiB 到峰值 14694 MiB，实际参数为 `--ref ref-audio-1.wav --audio generate`。成片 124 帧、864×480、24 fps、约 5.167 秒，889145 字节，SHA-256 `e5a0ab6a0f47ca2a9c60c8830d83ea637f81e5df92f9667dbdb178f7e04bcd1f`。音轨可解码，平均电平约 −32.99 dBFS、峰值约 −12.3 dBFS；抽样可见说话时的口型变化和末段指示灯亮起。独立音频是声学风格与音色线索，不能据此保证克隆说话人身份、逐字台词或自动语音识别结果。两条样片均属于私有创作项目，未随仓库分发。
- **Ref2VA AnyFlow2 四步（实验可选）：** `anyflow2_h3_ref2va_33b_4step_bf16.safetensors` 用 `:1.0:fold` 合并到 Ref2VA INT8 底座；Euler、CFG 1.0、4 步、shift 12/3，原生音频。2026-12-29 从 Toonflow 真实视频节点提交 2 张参考图、无对白的设备维护提示词，480p、16:9、4 秒，成功得到 864×480、24 fps、107 帧、4.458 秒的 H.264 + AAC 32 kHz 立体声成片，921996 字节，SHA-256 `24969b72a13067d2d2ec379a1246447b105891611497c911bd1fe17f0f3a01b2`。桥记录任务总耗时 44.955 秒，整卡采样显存从基线 1154 MiB 到峰值 14744 MiB。抽样打开 16 帧、原生像素面部与手部裁切并量测音轨，未见新增明显多指、融合、重影或画面反转；音轨峰值 −5.8 dBFS，能量集中在一次触觉瞬态附近。该档位未与 Pika6 做同种子、同条件的正式速度或画质对照，模型中心仍标为实验性可选，不应外推到其他尺寸、步数或提示词。
- Tela 的 nvfp4a8 文本编码器只用于 RTX 50 / Blackwell；其他显卡可在设置里改 `int8`，但需要自己下载对应的 INT8 文本编码器，速度会明显更慢。

## 前置准备

1. 安装 **Tela v0.6.1** 或兼容版本。默认安装位置 `%LOCALAPPDATA%\tela` 下的 `app\bin\tela.exe`，也可自行解压。
2. 准备 **模型根目录**。至少能找到这些文件，子目录名可保留 Tela 官方布局：

   | 相对位置 | 文件 |
   | --- | --- |
   | `diffusion_models/` | 必需：`minimax_h3_fl2va_pruned_int8_convrot.safetensors`、`minimax_h3_ref2va_pruned_int8_convrot.safetensors`；可选：`Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors` |
   | `text_encoders/` | `qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors` 用于 RTX 50 系的 nvfp4a8，或 `qwen3vl_32b_minimax_h3_int8_convrot.safetensors` 用于 int8 |
   | `vae/` | `minimax_h3_video_vae_int8_convrot.safetensors`、`minimax_h3_audio_vae_fp32.safetensors` |
   | `loras/` | `minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors` 或带 `_768p_` 的官方变体，以及 `pika_h3_flex_ref2va_v1_bf16.safetensors`；可选实验：`anyflow2_h3_ref2va_33b_4step_bf16.safetensors` |

   也可以直接指向已经放好这些文件的任意模型根目录。缺少模型时，可以用工具插件新增的模型管理功能下载或校验；工具会先检查模型是否齐全，模型根目录选择错误时报错会列出缺失项。V3 底座约 19.5 GiB，AnyFlow2 LoRA 约 2.6 GiB；两者各自独立可选，未安装不影响 Turbo8 或 Pika6。

   如果习惯手动下载，可以用 Hugging Face 的 `hf` CLI 从镜像拉取 V3 底座或 AnyFlow2 LoRA。在 PowerShell 中执行：

   ```powershell
   python -m pip install -U huggingface_hub
   $env:HF_ENDPOINT = "https://hf-mirror.com"
   hf download DataifyResearch/Minimax-h3_Singularity_V3 Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors --local-dir "<模型根目录>\diffusion_models"
   hf download sfumato-ai/AnyFlow2-H3-safetensors anyflow2_h3_ref2va_33b_4step_bf16.safetensors --local-dir "<模型根目录>\loras"
    ```

   上面两条下载分别保存到对应子目录；2026-12-29 本机用官方 `hf` CLI 经 HF-Mirror 收到了完整 AnyFlow2 文件并通过整文件 SHA-256 校验。下载后到「Tela 模型中心」点一次校验，确认文件通过校验再使用。模型中心的下载按钮也能完成同样的下载，不需要另装 `hf`。
3. **FFmpeg 与 FFprobe**：Tela 需要它们在 PATH 中。插件会自动查找 PATH、`ffmpegDir` 配置和 Toonflow 自带的 `data\ffmpeg` 子目录；本机实测为 `<Toonflow 安装目录>\data\ffmpeg\win32-x64`。找到后桥只把它临时加进自己启动的进程环境，不修改系统 PATH。

## 仓库结构

| 路径 | 内容 |
| --- | --- |
| `package.json`, `plugin.json`, `src/` | Toonflow 工具插件源码与元数据 |
| `build/telaForToonflow.tool.js` | 可安装的工具插件产物 |
| `telaModelCenter/` | 独立的画布节点插件，含 Vue 源码、元数据和产物 |
| `telaStudio/` | 独立的「Tela 成片」原生节点，含 Vue 源码、元数据、预构建产物和验收截图 |
| `telaSeam/` | 独立的「Tela 接缝续拍」原生节点，含 Vue 源码、元数据、预构建产物和节点说明 |
| `docs/verification.md` | 本机实测、视觉验收、边界和未测范围 |
| `docs/toonflow-native-studio-adr.md` | Tela Studio 作为 Toonflow 原生成片节点的方向、MVP 边界与验收 |
| `docs/seam-design.md` | 潜空间续拍的分期设计、能力边界与 Toonflow 接入方式 |
| `docs/seam-stage0.md` | 公开版 Tela 0.6.1 的真机续拍、连续解码与取消边界 |
| `docs/seam-runtime.md` | 工具桥续拍接口、原生节点真机验收、取消修复与当前边界 |
| `LICENSE` | 本仓库原创代码的 MIT 许可证 |

## 安装与使用

### 方式 A：使用预构建产物

在 Toonflow 的插件/工具安装入口选择 `build/telaForToonflow.tool.js` 安装并启用；也支持通过 Agent 的开发工具安装 `.tool.js`。安装完成后点击插件的设置按钮检查路径。要使用模型中心，再安装 `telaModelCenter/build/telaModelCenter.umd.js`。要使用成片节点，另安装 `telaStudio/build/telaStudio.umd.js`；成片节点不需要 Tela 或模型权重。要试制潜空间续拍，更新到工具 `1.5.0-dev.10` 或更新版，并另安装 `telaSeam/build/telaSeam.umd.js`。原生节点依赖本机桥和 Tela，必须先让 Tela 助手启动桥。

### 方式 B：让 Toonflow 的 Agent 现场开发构建

把本仓库放进任意 Toonflow 工作区的 `plugins/telaForToonflow/`。让 Agent 用 `developPlugin` 的 `build` 操作编译，请求里的 `target.directory` 填工作区、`args.action` 填 `build`、`args.path` 填 `plugins/telaForToonflow`；再 `install` 即可。`build` 失败时按报错调整源文件；更新同名插件要先提升 `package.json` 的 `version`。编译 `telaModelCenter/` 时用同一个 `build` 操作并把 `args.path` 指向节点插件目录。上传商店是可选的最后一步，由用户在 Toonflow 打开的预填表单里提交审核。

### 配置

打开工具设置，填这几项；留空的会按环境变量或常见位置自动找：

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `telaExe` | 自动 | `tela.exe` 的完整路径。自动查 `PATH`、`TELA_EXE`、`%LOCALAPPDATA%\tela`。 |
| `modelsDir` | 自动 | 模型根目录；自动查 `TELA_MODELS`、`~/.tela/models`、`%LOCALAPPDATA%\tela\models`。 |
| `ffmpegDir` | 自动 | 同时含 `ffmpeg.exe` 和 `ffprobe.exe` 的目录；自动查 PATH 与 Toonflow 自带目录。 |
| `port` | `18765` | 本地兼容桥仅监听 `127.0.0.1:<port>`。选 18765 是为了不和常见本地服务抢 8765。 |
| `textQuant` | `nvfp4a8` | RTX 50 系实测用 `nvfp4a8`；其他卡可改 `int8` 或 `auto`。 |
| `sparkEnabled` | `true` | 开启 Spark 稀疏注意力。 |

### 让 Agent 做的四步

对 Toonflow 的 Agent 说：“用 telaForToonflow 检查并安装 Tela 供应商，然后启动服务。” 它会依次：

1. `telaStatus`：看缺什么。
2. `telaInstall`：先检查模型与静态校验内置供应商源码，再通过 Toonflow 的媒体供应商接口添加或按 `revision` 更新 `telaLocalH3.ts`。
3. `telaStart`：写入并后台启动本插件自带的本地兼容桥。桥的 `/readyz` 数秒内返回成功，此时只是接收任务的 HTTP 服务就绪；模型在每条任务开始后才加载。若已经运行本插件启动的旧桥，`telaInstall` 更新供应商后会停止旧桥并启动新的桥。
4. `telaStatus` 再确认 `ok: true`。

然后在画布中给视频节点选择该供应商里的模型。桥默认按本机内存选择量化配置跑官方 CLI，每次任务独立加载配方对应的底座，任务结束后释放进程；LoRA、采样器、步数和时间步在每次请求中完整设置，不继承上一个模型的调度。V3 配方不加载 LoRA，也不传 knots。桥一次只跑一个视频任务，多个请求按顺序排队；它不反复使用 Tela `serve` 的内存缓存。

**为什么不用 `tela serve`：** 本机 Tela v0.6.1 的 HTTP `serve` 在带参考图的请求上会在内部准入检查报 `cannot upgrade shared ledger gate`。插件不修改 Tela 本体，改用同样的官方 CLI 推理路径并按任务传完整参数，因此没有这个 HTTP 内部锁问题。代价是每条任务重新加载模型，连续生成不能复用已驻留显存和提示词缓存。

Turbo8、Pika6 和 V3 支持 4–15 秒整数、5 种画幅比例和 480p/768p。实验性 AnyFlow2 目前只声明 480p、16:9、4 秒，本次用两张参考图验收。尺寸按短边命名：768p 的 16:9 是 1376×768，9:16 是 768×1376，1:1 是 768×768，4:3 是 1024×768，3:4 是 768×1024。480p 对应 864×480、480×864、480×480、640×480、480×640。Tela 会按 24 fps 把所选时长换算到最近的可用帧数，所以成片实际时长可能与输入秒数略有差异。V3 实测了 480p、16:9、4 秒和两张参考图；AnyFlow2 只实测同一档位；其余范围沿用配方声明，尚未逐项真机验证。

### FL2VA 的用法

- **文生视频**：选「文生」模式，只写提示词；模型仍会生成原生音频。
- **首帧图生视频**：选「尾帧可选」模式，只上传首帧。
- **单尾帧视频**：选「首帧可选」模式，只上传尾帧。
- **首尾帧视频**：选上面任一可选模式，上传两张图，第一张是首帧、第二张是尾帧。

FL2VA 不接受普通参考图片、参考视频或参考音频。需要按多张图片锁定人物或道具时改用下面的 Ref2VA。

### Ref2VA 的用法

1. 在视频节点的模型里选 **MiniMax H3 Ref2VA Pika6（参考主体 · 原生音频）**、**MiniMax H3 Ref2VA Singularity V3（参考主体 · 原生音频）** 或实验可选的 **MiniMax H3 Ref2VA AnyFlow2 四步（参考主体 · 原生音频）**。Pika6 更快，能接受参考图片之外的视频或音频线索；V3 更重视主体细节与动作，生成更慢，需要单独下载底座，输入仍只接受参考图片。AnyFlow2 需要单独下载可选 LoRA，以 INT8 Ref2VA 底座做四步采样，当前只验收 480p、16:9、4 秒。三者都使用参考图片模式，不要选首帧或尾帧模式。
2. 把清晰的正面或多角度角色设定图、场景图、道具图接到视频节点的**参考图片**输入。按连接顺序，第 1 张是 `<Picture 1>`，第 2 张是 `<Picture 2>`，最多 16 张。若用 Agent 设置节点，先连接图片，再用 `node:setConfig` 把 `providerId` 设为 `telaLocalH3`、`modelId` 设为 `h3Ref2vaPika6`、`h3Ref2vaSingularityV3` 或 `h3Ref2vaAnyFlow2Step4`、`mode` 设为 `["imageReference:16"]`。
3. 在提示词中直接写 `<Picture 1>` 等标记，说明每张图锁定什么。Tela 不识别 Toonflow 的 `{{ref N}}`，本适配会在请求前直接拒绝该写法。
4. 建议写完整的 H3 六段式提示词，明确主体定义、保留程度、镜头动作、环境声和音乐。角色图适合锁定外观；如果只想借风格、光影或局部特征，写 `partially_preserved` 或 `attribute_transfer`，不要一律写 `fully_preserved`。同一个主体需要多个角度时，可以指定参考图对应同一角色的不同视角，并说明各自补充什么。详细模板和骨架见工具内嵌的供应商说明。

Pika6 的完整输入是至少 1 张、最多 16 张参考图片，另可接 1 个参考视频、1 段参考音频或两者同时；V3 与 AnyFlow2 只接受 1–16 张参考图片。不要给任一配方混用首帧/尾帧，也不要传额外 `other` 参数或关闭音频。图片支持 PNG、JPEG、WebP，每张上限 32 MB；参考视频支持 MP4，上限 64 MB；参考音频支持 WAV、FLAC、OGG、MP3、M4A，上限 32 MB。请求前会核对数量、大小、声明的 MIME 与文件魔数。

### Pika6 的参考视频与独立音频

- **只连参考图片**：与旧用法相同，生成原生音轨。`mode` 为 `["imageReference:16"]`。
- **参考图片加参考视频**：把 1 个 MP4 接到视频节点的参考视频输入。桥向 Tela 传 `--ref <video>` 和 `--audio forced`，输出保留视频里的原声；适合提供动作节奏、镜头或画面线索。不要把“提供参考视频”理解成逐帧复制或精确动作捕捉。
- **参考图片加独立音频**：把 1 段音频接到参考音频输入，不连参考视频。桥传 `--ref <audio> --audio generate`，模型生成新的画面与音轨，音频参考提供声学风格或音色线索。它不等同于专门的音色克隆服务，也不保证台词逐字准确。
- **参考图片、参考视频和独立音频都连接**：桥同时接收两者，传两条 `--ref`，并因存在独立音频而使用 `--audio generate`。若只提供参考视频而没有独立音频，才保留视频原声。

在 Toonflow 里连接上述素材时，Pika6 的组合模式为 `["imageReference:16","videoReference:1","audioReference:1"]`，可只取其中可用的音视频类别；不要手动填首尾帧模式。用 Agent 调用 `node:setConfig` 时，`providerId` 设为 `telaLocalH3`、`modelId` 设为 `h3Ref2vaPika6`；可先连接素材再读取节点模式，或明确提交包含实际接入类别的模式数组。实际生成会记录清单，排查可看 `request.referenceCounts` 与 `request.audioMode`。

参考视频/音频适配的原始 Toonflow 入口实测、从拒绝到通过的验证与边界见 [参考媒体实现记录](docs/wave3-input-contract.md)。

## 模型中心节点

插件设置页适合填路径和端口；经常要看的模型状态与下载操作放在画布上的「Tela 模型中心」节点里。

![Tela 模型中心在实际窗口中的显示效果](telaModelCenter/verified-wide.png)

### 安装

1. 先安装工具插件 `telaForToonflow.tool.js`，并在它的设置里确认 `modelsDir`。
2. 在 Toonflow 的节点插件安装入口选择 `telaModelCenter/build/telaModelCenter.umd.js`。它和工具插件是两个独立文件，节点不能单独下载模型，需要工具插件提供后台。
3. 在画布添加节点时选择「Tela 模型中心」。节点没有输入输出端口，不参与视频生成，只负责显示和管理。

### 使用

- 第一次打开时如果提示后台尚未启动，让 Toonflow 的 Agent 调用 `telaModels`，`action` 填 `start`；也可以在设置工具的地方点击刷新按钮重新检测。
- 节点显示 7 项必需模型与 3 项可选模型的安装、校验及下载状态，同时显示模型根目录所在磁盘的剩余空间。V3 与 AnyFlow2 是独立可选的配方依赖，INT8 文本编码器是可选备用。
- 节点 v1.0.6 的面板宽 460 像素，完整文件名、状态和按钮使用整行空间；分组标签或页脚放不下时自动换行。实验性 AnyFlow2 条目单独标明，不拉低必需配方的就绪数。
- 对未安装模型点「下载」，节点会使用该条目的首个可用下载源。一般模型默认从 ModelScope 拉取；V3 只有 HF-Mirror 源，节点会自动选用它。工具侧 `telaModels` 的 `download` 还支持 `source: "hfmirror"`。文件先写入同目录 `.part`，完整收到后再校验 SHA-256 并转正。
- 下载中可以「暂停」「继续」或「取消」。暂停和继续保留下载断点，取消会删除这次未完成的 `.part` 文件；已经安装好的模型不会受取消影响。
- 「校验文件」会读取整份权重并核对大小与 SHA-256，体积大的模型需要一些时间。绿色只表示模型已安装就绪；做过校验的模型会额外显示校验通过。
- 需要让 Agent 一次补齐当前配置缺少的必需模型时，用 `telaModels` 且 `action: "missing"`。独立可选的 V3 底座不计入必需项，不会因未安装而阻塞 FL2VA 或 Pika6；可单独下载 `singularityV3Int8`，或在模型中心节点点「下载」。只想看状态用 `action: "status"`，停止后台用 `action: "stop"`，停止会保留下载断点。

模型后台只监听本机 `127.0.0.1:18766`，使用模型根目录下的默认位置。节点界面固定连接这个默认端口；如果修改了工具设置里的 `modelPort`，节点不会跟随。模型中心状态和任务记录保存在 `~/.telaForToonflow/model-service-state.json`，后台日志是同目录下的 `model-service.log`。

「文本编码器 · INT8」是可选的备用项。RTX 5060 Ti 本机用 NVFP4-AWQ 文本编码器，不需要下载它；只有把工具设置里的 `textQuant` 改成 `int8` 或使用其他没有 NVFP4 支持的显卡时才需要。下载会占用网络和磁盘，开始前看清界面显示的可用空间。

## Tela 成片节点

生成和编排是两条独立的路径。「Tela 成片」在 Toonflow 的画布节点里剪接已经完成的素材，不启动 Tela、不切换模型、不管理显存，也不会因为装了这个节点就改动画布上原有的生成节点。

![Tela 成片在 Toonflow 中的实际界面，显示两段视频、独立音轨、裁剪参数与导出栏](telaStudio/verified-studio.png)

### 安装

在 Toonflow 的节点插件安装入口选择 `telaStudio/build/telaStudio.umd.js`。然后在画布添加「Tela 成片」。也可以把 `telaStudio` 目录放进工作区的 `plugins/`，让 Agent 用 `developPlugin` 构建并安装；完整步骤和节点说明见 [Tela 成片说明](telaStudio/readme.md)。

### 工作流

1. 点击「工作区素材」选取已有成片。节点也提供了「上游成片」与「独立音频」输入端口；本次实机验收使用工作区素材入口，没有把画布连线输入列为通过项。
2. 在右侧设置所选片段的入点、出点、原声或静音；用「← 提前」「延后 →」移动片段。界面也实现了裁剪把手和卡片拖放；本次实机验收实际使用的是按钮路径，没有把鼠标拖动列为通过项。
3. 播放预览检查裁剪结果，再点「导出整片」。每次整片导出保存为 `assets/<节点目录>/studio/film-<导出ID>.mp4`，最近一次成功导出通过节点的「Tela 成片」输出交给下游。也可以填写每集目标秒数，再点「分集导出」生成 `episode-01-<导出ID>.mp4` 等文件；分集只在片段边界切开，不更新视频输出端口。
4. 首次加入的素材会冻结工作区内的快照。上游源文件或工作区素材变化后，点「检查更新」才会提示；「保留旧版」继续使用当前快照，「确认替换新版」切换到这个片段的新快照。旧快照保留在工程记录和磁盘里，不会因确认新版而被原地覆盖。
5. 需要 AI 帮忙挑片时，打开「✦ AI 助手」，选好宿主已配置的模型再提交需求。读画布和整理提案可能需要等待；模型额度不足或网络失败会显示在对话里。提案列出要采集的来源，点「采纳并采集」后才入库，随后仍可手工调整；「撤销到采纳前」可以撤回这一次采集。

### 已验证范围

2026-12-29 在 Windows 11、Toonflow 桌面端和隔离工作区内实测：从真实画布节点装入两段已完成视频，保留第一段原声并裁切 0.6 秒，加入 5.18 秒独立环境音，导出 864×480、24 fps、容器时长 9.434 秒的 MP4。解码画面与冻结源的裁切对齐；解码音频与前 AAC 混音参考的相关系数为 0.999763。实测也覆盖源变化后保留旧版、确认替换、切回旧源，以及同输入重复导出的字节一致。后续 0.1.9 至 0.1.12 修复了实测发现的跨片段预览停留、原始 FFmpeg 错误外露和新导出残留旧提示；安装后的节点已真机验证正常跨段播放、坏输入与损坏或丢失冻结源的失败提示、取消导出无半成品、恢复后重导出，以及 95.367 秒三条片段成功出片。最终 0.1.12 的 5.367 秒成片逐帧匹配冻结源裁剪，AAC 与编码前混音相关 0.999568。测量方法、逐项证据和未测范围以[验证记录](docs/verification.md)为准。最初发布的节点只编排一根主视频轨、最多一条独立音频；没有多轨编辑器、字幕、转场或动画关键帧，详见 [Tela 成片说明](telaStudio/readme.md)。

0.1.18 又实测了 AI 助手与分集导出。自定义网关模型读取真实画布，只提出一段尚未采集的独立音频，外加每集 30 秒的建议。采纳前三个已有片段未变；采纳后新增 5.184 秒冻结音轨。四集导出视频分别为 720、720、720、246 帧，画面总量 2406 帧与整片一致。第一集保留片段原声并混入独立音轨；独立音轨自然结束后，后三集保留完整原声，且与同一次修正后的无独立音轨基线逐字节一致。这个测试还发现并修复了短音轨送入后续空分集时会截短原声的问题，并在导出记录和顶部提示中逐集标明实际声音。刷新后模型选择和工程仍在。0.1.19 补正中文视频/音频输出类型的识别，并重新构建安装；未改变测试所用的英文类型或导出行为。未验证其他 AI 供应商、视频选片提案或联网中断，详见[验证记录](docs/verification.md)。

0.1.20 修复了画布节点面板的“采集所选”错误。旧版本把点击事件传进本应接收有序 ID 数组的函数，导致节点显示 `object is not iterable`。隔离工程中已实际采集两段视频，刷新后工程和冻结来源仍在；新版也已安装回原 Toonflow 并恢复原工程界面。采集未修改源视频，没有新增 AI 调用或导出回归结论，详见[验证记录](docs/verification.md)。

## Tela 接缝续拍节点

工具插件 `1.5.0-dev.10` 在本地兼容桥加入接缝接口，配套的独立节点「Tela 接缝续拍」`1.0.0` 已实现第一条窄链。它不是整个 Director 的替代品，也不改变「Tela 成片」的定位。现有 Studio 继续负责剪辑和导出已完成素材；接缝续拍只处理从潜空间继续生成的关系。

### 安装与使用

1. 更新工具插件到 `1.5.0-dev.10` 或更新版，确认 Tela 助手能启动本地桥。在 Toonflow 的节点插件安装入口选择 `telaSeam/build/telaSeam.umd.js`，再在画布添加「Tela 接缝续拍」。节点源码、安装、资源和流式进度见 [Tela 接缝续拍说明](telaSeam/readme.md)。
2. 确认本机有 FL2VA INT8 底座、Turbo8 LoRA、可用文本编码器、音视频 VAE 和 FFmpeg。状态接口会在提交前报告缺失文件。
3. 填入前段提示词与续拍提示词，可按需要改两个种子，点击「开始续拍试制」。节点显示当前阶段与进度，完成后预览保存到当前项目的 56 帧成片，并可从视频端口交给下游。
4. 点击「取消本次续拍」只停止当前任务，上次成功成片与其预览保持不变。服务重启不会自动恢复未完成任务。

### 已验收边界

2026-12-30 在 Windows 11、RTX 5060 Ti 16GB、公开版 Tela 0.6.1 上，用隔离 Toonflow 桌面端实际从节点提交并完成固定链：前段 39 帧、续段 56 帧、一次连续解码成 864×480、24 fps、2.33 秒带音轨 MP4。任务从提交到完成 109.665 秒；前段引擎耗时 58.94 秒，续段 42.74 秒，连续解码 5.46 秒。日志确认 `extend count=1` 与 `frames=56 segments=2 audio=yes`。两份潜空间和最终成片的哈希、取消保留旧成片、刷新持久化及测试缺口见[接缝续拍实测](docs/seam-runtime.md)。

目前只支持 `tela-seam-fl2va-turbo8-v1` 这一套固定配方：39 帧前接、56 帧续段、两个提示词与两个种子。不开放任意时长、任意重叠帧、重拍分支、自动恢复、音频注入、换模型或额外 CLI 参数。Turbo8 原生音频的听感与质量边界仍沿用[阶段 0](docs/seam-stage0.md)的警告；续拍成片尚不能当作整套影视生成或高可信配乐。更宽的路线与条件见[接缝设计](docs/seam-design.md)。

## 任务协议与运行清单

开发版 1.5.0-dev.2 把供应商到本地桥的请求改为带版本的类型化任务，并在每个任务旁记录可复查的运行清单。1.5.0-dev.6 将协议升级到 v2，新增参考视频与参考音频两类输入；正常使用 Toonflow 时不需要手工调用这些接口，供应商会按配方填写请求。协议、字段与清单内容见 [任务协议 v2](docs/bridge-protocol.md)。

- 桥只接收配方声明的输入和值；未知字段与不支持的组合会明确报错，不再静默忽略。
- 每个任务保留提示词、输入图片、CLI 日志、成片与 `manifest.json`；清单包含最终生效的 CLI 参数、配方修订、seed、输入与输出哈希、计时、显存遥测、退出原因和版本。
- 当前仍是每条任务独立启动一次官方 CLI，由桥串行排队，因此没有跨任务的常驻热模型。

开发版在模型中心状态里返回 `recipes`，并为每个配方列出底座、LoRA、文本编码器和两项 VAE 的实际状态与阻塞原因。`telaModels` 状态只返回配方摘要；画布节点 v1.0.5 顶部显示必需配方的就绪数与可选底座的就绪数，模型列表仍显示单个文件的“已安装”与“已校验”。两类状态含义不同：必需文件安装齐但未完成本轮 SHA-256 校验时，配方显示待校验而不是就绪。V3 未安装时显示「可选未下载」，不会拉低必需配方的就绪数。

开发版的检查范围仍有限：注册表和桥契约通过直接调用与类型/回归检查，模型中心的配方就绪视图在本机实际权重目录与空目录下验证过。1.5.0-dev.8 实测模型服务 1.2.1 返回四条配方；十项模型中九项已安装并通过本轮校验，只剩可选的 INT8 文本编码器未安装，四条配方均已就绪。Turbo8、Pika6 图片参考、V3 和 AnyFlow2 都完成了 Toonflow 真机端到端生成；Pika6 另外验收了 5 秒、两张参考图加一个参考视频，以及两张参考图加一段独立 WAV。当前只实测 480p、16:9、4 或 5 秒及少量参考图；768p、更长时长、满载 16 张参考图、仅视频与仅音频的独立真机样片仍未逐项验收。AnyFlow2 只实测一条 480p、16:9、4 秒样片，没有同条件 Pika6 对照。1.5.0-dev.9 补验供应商四配方参数矩阵与模型中心非法调用的无启动副作用；这一版没有新增真实 GPU 生成，AnyFlow2 的画质和跨配方速度比较仍缺同条件样本。

## 分发说明

- 构建产物是单个自包含的 `telaForToonflow.tool.js`：里面嵌了工具代码、交互说明和 Tela 供应商源码模板，但不含 Tela 可执行文件、模型或 FFmpeg。使用者需要自己准备 Tela 和模型。
- 对方安装后，在他的 Toonflow 里点开该工具的设置填上自己的路径，再让 Agent 跑 `telaInstall`、`telaStart` 即可。供应商会写进他自己的 Toonflow 数据目录，不会影响发布者。
- 要扩大分享范围，可以用 Toonflow 的 `developPlugin` 的 `upload` 操作打开官方插件市场的预填表单，由登录账号的所有者补截图并提交审核；插件作者无法代你提交或保证通过审核。本文件没有替你上传或提交。
- 更新时请提高 `package.json` 的 `version`；工具插件元数据里的版本会随构建嵌入。同名插件只能安装更高版本。`telaInstall` 比较供应商源码哈希，只有服务地址或模板变化时才更新已有供应商；若本插件启动的桥仍在运行，更新后会一起重启以加载新的桥与配方。

## 卸载与恢复

1. `telaStop`：结束本插件启动的本地服务桥及其当前 Tela CLI 任务。它先请求桥的关闭端点，让桥结束自己的子进程并退出；端点不可用时才按 `~/.telaForToonflow/server.json` 的 PID 兜底。不会结束别的 Tela 或 workbench。
2. `telaUninstall`：只删除 Toonflow 里的 `telaLocalH3.ts` 供应商文件；原有 `comfyLocalMinimaxH3.ts` 等完全不动。
3. 在 Toonflow 的工具管理里禁用或卸载 `telaForToonflow`。

注意：如果只卸载工具而忘记执行 `telaUninstall`，已安装的供应商会留在 Toonflow 里，但服务可能已停；如果只 `telaUninstall` 而没 `telaStop`，本地服务桥和当前生成的 Tela 子进程会继续运行，直到你停止它或关机。

## 排错

| 现象 | 处理 |
| --- | --- |
| `telaStatus` 说找不到可执行文件 | 在设置里填 `telaExe` 的完整路径；不要填命令名。 |
| 缺少模型文件 | 看 `models.files` 和 `models.missing`，确认 `modelsDir` 选的是含四个子目录的根，而不是 `diffusion_models` 本身。FL2VA 与 Ref2VA Pika6 需要各自的必需底座和 LoRA；V3 需要另下载独立底座 `singularityV3Int8`，约 19.5 GiB，未装时只影响 V3。按当前 `textQuant` 可在「Tela 模型中心」或 `telaModels` 下载缺失项；`textInt8` 只在确实使用 INT8 文本编码器时需要。 |
| 找不到 FFmpeg | 填含 `ffmpeg.exe` 与 `ffprobe.exe` 的目录；Tela 需要两个都在。 |
| 服务桥启动后退出 | 调 `telaLogs` 看末尾；常见是端口被占、Tela 路径错或配置无法解析。桥就绪不代表模型已加载，首个任务是否成功要看任务状态和日志里的 `dit_load`、错误尾行。 |
| 端口 `18765` 被占 | 换一个端口。若是本插件上次遗留的进程，先 `telaStop` 再 `telaStart`。若端口被独立启动的 Tela `serve` 占用，桥会报告端口被占，不会接管那个实例。 |
| 生成很久没完成 | 先用 `telaStatus`、`telaLogs` 或桥的 `/health` 看是否有任务在跑。每条任务都会重新冷加载模型；FL2VA 768p、5 秒旧版已加载样片约 157 秒，Ref2VA 4 秒 480p 的两次完整桥任务约 57 秒和 65 秒。更高分辨率、更长时长或排队会更久，不要重复点生成。请求超时 90 分钟；取消时桥会结束对应 CLI 子进程，Toonflow 可能把取消显示为任务失败。排查时可直接读 `work/jobs/<任务ID>/manifest.json`，其中的退出原因和耗时来自实际 CLI 子进程。 |
| 生成报 Tela 拒绝，HTTP 4xx 或任务失败 | 看错误和 `telaLogs`。常见是量化或模型在当前显卡不支持、LoRA 与底座不匹配、输入参数有问题。CLI 的 `warning` 不等于失败；例如视频专用 Turbo LoRA 搭配原生音频在 CFG 1.0 时会提示音频可能欠佳，是否可接受要看成片。 |
| 提示词引用报错 | FL2VA 首尾帧用节点的首帧/尾帧模式。Ref2VA 把图片接到参考图片输入，提示词用 `<Picture N>`，不要用 `{{ref N}}`。 |
| 更新后设置还是旧的 | 工具设置是 Toonflow 里保存的配置；先确认 `telaStatus.config` 的端口等确实变了，停旧服务再启动。 |

## 技术边界与安全

- 供应商只调用本机回环 `http://127.0.0.1:18765`。提示词、参考图和成片只交给本机桥和本机官方 Tela CLI，不向任何第三方上传；Tela 本身是本地推理程序。下载模型是单独的手动操作，按所选源从 ModelScope 或 HF-Mirror 拉取权重，不上传本地素材。
- 供应商运行在 Toonflow 的受限媒体供应商 VM 中，没有文件系统或子进程权限；图片通过 Toonflow 传入的请求素材读取，再以 data URI 提交给桥。最多 16 张参考图片；桥按类型化任务协议接收请求，并提供任务状态、运行清单与成片内容接口，Toonflow 照常取回成片。
- 工具插件在 Toonflow 服务端以可信代码运行，会写入并启动 `~/.telaForToonflow/tela-cli-bridge.mjs`，按你的配置启动或结束本地桥及 `tela.exe` 子进程，并读写 `~/.telaForToonflow/` 的 `server.json`、`tela-server.log`、`work/`。参考图、提示词文本和输出成片会暂存在 `work/jobs/<任务ID>/`，不会自动清理；分享日志或工作目录前请自行检查是否含素材。请只安装来源可信的 `.tool.js`。
- 「Tela 成片」通过 Toonflow 提供的节点文件与 FFmpeg 能力读写当前工作区，不直接调用 Tela，也不访问其他工作区。它会在节点自己的 `assets/<节点目录>/studio/` 下保存工程、素材快照和历史成片；分享工作区或将其换到另一台机器前，请自行检查这些文件。请只安装来源可信的节点产物。
- Tela 的许可是 BUSL-1.1，每个版本发布 4 年后转 Apache-2.0；小规模或非生产通常免费，大规模商业生产、白标或托管竞品 API 可能需商业许可，以 Tela 仓库为准。H3 模型权重有各自许可。分享本插件不等于分发或转授 Tela 本体或模型的许可，请对方按 Tela 官方文档自行安装。
- 本插件适配四种配置：FL2VA INT8 加 8 步 Turbo LoRA，Ref2VA INT8 加 Pika flex LoRA 的参考主体与可选视频/音频参考，独立可选的 Ref2VA Singularity V3 INT8 原生底座，以及实验可选的 Ref2VA INT8 加 AnyFlow2 LoRA 的四步配方。Pika 与 AnyFlow2 使用适合 INT8 的 `fold` 融合，不使用 `branch`；V3 不加载 LoRA，仍只接受参考图片。四者都不提供水印开关、分段多镜头、二采、任意 LoRA、任意调度或开放参数表单。参考视频与独立音频输入只在 Pika6 上开放，数量上限各为 1；桥仍串行执行任务，每条任务独立冷加载模型。

## 参与开发与许可证

- 只有你拥有明确授权的内容和素材才用于测试；不要把私人提示词、参考图、成片或本机日志提交到 Issue。
- 提交代码前请先在实际 Toonflow 与 Tela 环境中验证；本项目目前没有跨平台的自动化 GPU 测试。验证范围可参考 `docs/verification.md`。
- 本仓库原创的插件与节点代码采用 [MIT License](LICENSE)。上游 Tela、Toonflow、MiniMax H3、模型权重和示例中提及的第三方名称受各自条款约束；本仓库不重分发它们的二进制或权重。本项目与这些上游项目的维护者没有隶属或官方背书关系。
