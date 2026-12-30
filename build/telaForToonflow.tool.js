/*! toonflowTool:{"name":"telaForToonflow","version":"1.5.0-dev.10","displayName":"Tela 本地 H3（Toonflow 适配）","description":"把本地 Tela 推理引擎接入 Toonflow：安装\u002f更新「本地 Tela · MiniMax H3（Turbo8 \u002f Ref2VA \u002f Singularity V3）」视频供应商，启动、停止和检查只监听本机的 Tela 服务。适用于在本机跑 H3 的 FL2VA 文生视频、首尾帧图生视频和 Ref2VA 参考主体视频，最多 16 张参考图；Ref2VA Pika6 还可另接参考视频和\u002f或参考音频。除三条常规配方外，可单独下载 AnyFlow2 LoRA 试用 4 步实验配方，四条配方均带原生音频。","prompt":"telaForToonflow 是本地视频后端适配，不改动 Toonflow 原有 ComfyUI 供应商。telaStart 启动的是本插件自带的本地兼容服务桥：它用官方 Tela CLI 按任务串行执行 FL2VA 或 Ref2VA，以避开 Tela v0.6.1 HTTP serve 在参考图请求上的内部锁错误，不修改 Tela 程序。缺模型时用 telaModels 管理「Tela 模型中心」：action=start 启动后台（默认 18766），action=status 看十项模型、下载进度和四条配方的依赖就绪情况，action=missing 一键补齐当前配置缺少的必需模型，action=pause\u002fresume\u002fcancel\u002fverify 管理任务，action=stop 停止且保留下载断点。也可让用户打开画布里的「Tela 模型中心」节点操作。典型流程：先 telaStatus；缺少供应商文件调用 telaInstall，服务未启动调用 telaStart，直到 telaStatus.ok=true；然后在当前 Toonflow 画布用视频节点（remote-videoGenerationNode）的 node:setConfig 选择 providerId=\"telaLocalH3\"。FL2VA 选 modelId=\"h3Fl2vaTurbo8\"，模式有 text（文生）、endFrameOptional（首帧必填、尾帧可选）、startFrameOptional（首帧可选、尾帧必填），mode 为字符串。Ref2VA 参考主体可选 modelId=\"h3Ref2vaPika6\" 或独立可选的 modelId=\"h3Ref2vaSingularityV3\"。两者都至少连接 1 张、最多 16 张参考图片，按连接顺序编号以 <Picture 1> 起。V3 只接受模式 [\"imageReference:16\"]，不要提供首帧、尾帧、参考视频或参考音频。Pika6 接受图片参考模式 [\"imageReference:16\"]，也接受 [\"imageReference:16\",\"videoReference:1\",\"audioReference:1\"]：可在图片之外另接 1 个 MP4 参考视频、1 段参考音频或两者同时，仍用参考图片模式而不是首帧或尾帧模式。只提供参考视频时保留视频原声；提供独立音频参考时生成新音轨。Ref2VA 提示词必须直接用 <Picture 1>、<Picture 2>… 指代参考图并说明锁定什么；不要用 {{ref N}}，会报错。Turbo8、Pika6 与 V3 都是 4–15 秒、480p、768p、五种画幅、原生音频固定开启。另有独立可选的 4 步实验配方 modelId=\"h3Ref2vaAnyFlow2Step4\"，必须先下载并校验 AnyFlow2 LoRA；当前只接受图片参考模式 [\"imageReference:16\"]，只开放 4 秒、480p、16:9，使用 Euler 4 步、CFG 1，不加载 Pika6 LoRA。Pika6 使用 Ref2VA INT8 底座和 Pika6 LoRA；Singularity V3 是独立可选的原生底座，不加载 LoRA，更重视主体细节和动作，生成更慢。V3 与 AnyFlow2 只接受参考图片，不接受参考视频或音频；可选文件未安装时只会拒绝该模型请求，不影响旧模型。用 node:setPrompt 写提示词或调整参考引用，用 node:generateVideo 提交，再 node:getGenerationStatus 查询。不会自动改任何现有节点或设置；未经用户同意不要批量改画布节点。telaStop 只停止本插件记录的本地服务桥及其当前生成进程，telaUninstall 只删除 telaLocalH3.ts 供应商文件，不删除原 ComfyUI 供应商或模型。每个任务会独立冷加载模型，生成很慢，不要重复提交。协议 v2 的任务桥按配方接收带版本的类型化任务，并把实际参数、耗时、显存与退出原因写入该任务目录的 manifest.json；排错时可先让用户或 telaLogs 查看任务清单。","readme":"# Tela for Toonflow\n\n[![License: MIT](https:\u002f\u002fimg.shields.io\u002fbadge\u002flicense-MIT-blue.svg)](LICENSE)\n\n> 非官方社区适配。把本机的 [Tela](https:\u002f\u002fgithub.com\u002fsfumato-ai\u002ftela) 推理引擎接入 [Toonflow](https:\u002f\u002fgithub.com\u002fToonflow\u002fToonflow)，提供带原生音频的 MiniMax H3 FL2VA 与 Ref2VA 视频供应商、本地服务管理和模型下载面板，以及把已完成素材排成新成片的原生节点「Tela 成片」。Ref2VA Pika6 支持参考图片、参考视频与独立音频参考输入；另有可选的 AnyFlow2 四步蒸馏 LoRA 配方。插件代码以 MIT 许可开源；Tela、Toonflow、MiniMax H3 及其权重不包含在本仓库中。\n\nEnglish overview: **Tela for Toonflow** is a community tool plugin plus canvas nodes that let Toonflow use a locally installed Tela engine for FL2VA and Ref2VA video generation with audio. Ref2VA Pika6 accepts reference images plus optional video and audio references; Singularity V3 accepts reference images only. An optional experimental Ref2VA recipe folds the AnyFlow2 LoRA into the INT8 base for four-step sampling. The optional Tela Studio node arranges finished clips on one timeline with trim, per-clip audio, independent audio and version-safe snapshots, then exports a whole film or episode files. Its optional AI assistant uses a Toonflow-configured model to read the canvas and propose selections; nothing is collected until the user accepts. Studio does not generate media. The generation path requires a separate Tela installation, model weights, and FFmpeg. The documentation below is in Chinese.\n\n把本机的 [Tela](https:\u002f\u002fgithub.com\u002fsfumato-ai\u002ftela) 视频推理引擎接成 Toonflow 的本地媒体供应商。装上这个工具插件后，Toonflow 的 Agent 可以安装供应商、启动或停止 Tela 服务并检查状态；画布里的视频节点随即可以选到 **本地 Tela · MiniMax H3（Turbo8 \u002f Ref2VA \u002f Singularity V3 \u002f AnyFlow2）**。\n\n## 它提供什么\n\n- **一个 Toonflow 媒体供应商：** 文件 `telaLocalH3.ts`，包含四个模型，生成时自动带原生音频。Ref2VA Pika6 在接受图片的同时可接受一个 MP4 参考视频和\u002f或一段独立参考音频。Singularity V3 是独立可选的原生 Ref2VA 底座，不加载 LoRA，不替换 Pika6，输入仍只接受参考图片。AnyFlow2 是建立在 Ref2VA INT8 底座上的可选实验配方，以 `fold` 合并蒸馏 LoRA 后使用 Euler 四步采样；本次只验收了 4 秒、480p、16:9 的参考图输入。\n- **一个工具插件：** 包内自带上述供应商源码和本地兼容服务桥。安装工具不会自动改供应商；让 Agent 调用 `telaInstall` 才会把供应商安全地加进 Toonflow。\n- **服务管理：** `telaStart` 在后台启动本插件自带的本地兼容桥；桥把每个任务交给官方 `tela render` CLI 串行执行。`telaStop` 只停自己启动的桥及其当前任务，`telaStatus` 检查 Tela、模型、FFmpeg、端口、已有供应商和服务状态，`telaLogs` 读服务日志，`telaUninstall` 只卸载本插件添加的供应商文件。\n- **模型下载与管理：** `telaModels` 统一负责查询模型目录与下载任务、按当前配置补齐缺失模型、下载\u002f暂停\u002f继续\u002f取消以及校验文件；`action=start` 单独启动模型中心后台。模型下载默认来自 ModelScope，也可以明确选择 HF-Mirror；Singularity V3 只从 HF-Mirror 下载。状态结果同时按配方列出所需底座、LoRA、文本编码器与 VAE 是否齐备并通过校验，不把“文件在磁盘上”当成“配方就绪”。\n- **配套画布节点：** 仓库里的 `telaModelCenter.umd.js` 是可选安装的独立节点插件。装上后，在 Toonflow 画布添加「Tela 模型中心」，即可先查看四条配方是否就绪、缺什么或待校验，再查看单个模型的占用空间、下载进度，并用按钮下载、暂停、继续、取消或校验文件。\n- **配套成片节点：** 仓库里的 `telaStudio\u002f` 是另一个可选安装的原生节点插件。它在 Toonflow 当前工作区内编排已经完成的视频和音频，支持主视频轨片段排序与裁剪、逐段原声或静音、一条独立音轨、冻结源版本，并导出整片或按目标时长分集的 H.264 \u002f AAC MP4。AI 助手只读取画布快照并提出结构化的选片建议，只有用户确认后才采集；它不直接改动工程。Studio 不调用 Tela，也不生成素材。\n\n| 供应商里的模型 | 做什么 | 输入 |\n| --- | --- | --- |\n| **MiniMax H3 Turbo8（带原生音频）** | 文生视频、首帧\u002f尾帧图生视频 | 提示词，可选一张首帧或尾帧图片 |\n| **MiniMax H3 Ref2VA Pika6（参考主体 · 原生音频）** | 参考人物、角色、场景或道具生视频，可选动作视频线索或声音参考 | 提示词、1–16 张参考图片；可另接 1 个 MP4 参考视频和\u002f或 1 段参考音频 |\n| **MiniMax H3 Ref2VA Singularity V3（参考主体 · 原生音频）** | 独立可选的参考主体视频底座，更重视主体细节与动作 | 提示词和 1–16 张参考图片 |\n| **MiniMax H3 Ref2VA AnyFlow2 四步（参考主体 · 原生音频 · 实验可选）** | 独立可选的 INT8 Ref2VA 加 AnyFlow2 LoRA 配方，四步采样 | 提示词和 1–16 张参考图片；本次只验收 2 张参考图、4 秒、480p、16:9 |\n\n它不会修改 Toonflow 原有的 ComfyUI 供应商、模型、节点或别人的服务。\n\n## 适用环境与实测结果\n\n- Windows 11 + Toonflow 桌面端（2026-12-27 版本）。\n- Tela v0.6.1、RTX 5060 Ti 16GB。Tela 本体和模型是独立安装的，不随插件分发。\n- 实测配置：工具插件本地兼容桥调用官方 `tela.exe render`；FL2VA INT8 DiT 或 Ref2VA INT8 DiT；NVFP4-AWQ 文本编码器 `qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors`；INT8 视频 VAE + FP32 音频 VAE；Spark 开启。v1.3.1 回填了两种模型的真实生成记录；v1.4.0 增加工具侧和画布侧的模型下载管理，不改变已有生成桥与供应商协议。v1.4.1 只更新画布节点 v1.0.2，把面板加宽到 460 像素并让标签与页脚换行。公开发布版 v1.4.2 和节点 v1.0.3 整理了作者信息、默认路径说明和公开文档，没有改动运行逻辑。1.5.0-dev.2 新增共享配方注册表和类型化桥任务协议；1.5.0-dev.3 让状态和节点显示配方级依赖是否校验通过；1.5.0-dev.5 增加 Singularity V3 独立可选底座、HF-Mirror 下载源与热重启，并修复类型化桥的 knots 数组、参考图片传递和 V3 无 LoRA 参数。1.5.0-dev.6 把桥协议升级到 v2，让 Pika6 接受参考视频与独立音频；V3 与旧输入范围不受影响。1.5.0-dev.7 增加可选的 AnyFlow2 四步 Ref2VA 配方和模型中心条目，桥协议仍为 v2，原有四条输入的默认行为不变。1.5.0-dev.8 修正内嵌模型服务版本为 1.2.1，并在中继不能启动模型中心时显示本地路径，不用外部浏览器替代 Toonflow 节点。1.5.0-dev.9 让供应商在发任务前按各配方的实际时长、清晰度和画幅范围拒绝越界请求，并让模型管理工具的先决校验不再触发后台启动。下面的公开记录是已发布的 1.3.x 数据；开发版真机回归、V3、参考媒体与 AnyFlow2 样片见 [验证记录](docs\u002fverification.md)。\n- **FL2VA Turbo8：** `minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors` 用 `:1.0:fold`；Euler、CFG 1.0、8 步、shift 6\u002f3、9 点 LightX2V LightTransfer knots。2026-12-28 经 Toonflow 视频节点真实生成成功：480p、16:9、4 秒，成片 864×480、24 fps、107 帧、4.458 秒，H.264 视频与 AAC 立体声音频。桥记录任务总耗时 68.1 秒；本次新进程冷加载 20.0 秒，CLI 渲染 67.7 秒，其中 DiT 35.4 秒、文本编码 5.2 秒、VAE 解码 4.6 秒、其余约 22.5 秒，峰值显存 13.41 GiB。旧版 `tela serve` 已加载且命中缓存时曾测得单条 157.3 秒；两套耗时口径不同，不直接当作同一基线的加速比。视频专用 Turbo LoRA 搭配原生音频、CFG 1.0 时 CLI 会提示音频可能欠佳；本条保留音轨且能播放，音频质量未做正式评测。\n- **Ref2VA Pika6：** `pika_h3_flex_ref2va_v1_bf16.safetensors` 用 `:1.0:fold`，适配 INT8 底座的融合计算；LCM、CFG 1.0、6 步、shift 12\u002f3、Pika 7 点 knots `1.0,0.972973,0.923077,0.8,0.571429,0.333333,0.0`。2026-12-28 经 Toonflow 视频节点真实生成两次成功。第二次用 2 张参考图，480p、16:9、4 秒，成片 864×480、24 fps、107 帧、4.458 秒，H.264 视频与 AAC 立体声音频。官方 CLI 任务从启动到完成 65.1 秒，其中渲染 64.6 秒，模型冷加载就绪 8.7 秒，新提示词文本编码约 6 秒，日志显存峰值 13.43 GiB。第一次 57.0 秒是因为同一提示词命中缓存，不代表每条都这么快。以上是 RTX 5060 Ti 16GB 的单条样片，不是对所有提示词的性能承诺。\n- **Ref2VA Singularity V3：** `Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors` 是独立可选的原生底座，不加载 LoRA；Euler、CFG 1.0、25 步、shift 6\u002f3，Tela 默认时间步调度，不加 knots。2026-12-28 经 Toonflow 视频节点以 `h3Ref2vaSingularityV3` 真实生成：2 张参考图、480p、16:9、4 秒，成片 864×480、24 fps、107 帧、4.458 秒，H.264 视频与 AAC 32 kHz 立体声音频。桥记录总耗时 188.4 秒，其中采样 172.5 秒、VAE 解码 4.9 秒，渲染合计 187.7 秒。成片音轨可解码且未削波，平均电平约 −44.2 dBFS、峰值约 −16.4 dBFS；没有做人类听感评审。以上是 RTX 5060 Ti 16GB 的单条样片，不是对所有提示词的性能承诺。\n- **Ref2VA Pika6 · 参考视频动作样例：** 在同一 Toonflow 真实链路中，以 2 张参考图、1 个 1.29 MB 的 5 秒 MP4 参考视频、480p、16:9、5 秒为输入；请求实际为 124 帧、864×480、24 fps、约 5.167 秒，H.264 视频与 AAC 音轨。桥 0.9.0 记录总耗时 124.882 秒，整卡采样显存从基线 984 MiB 到峰值 14596 MiB；实际参数包含两条图片 `--ref`、一条视频 `--ref` 和 `--audio forced`。成片 975234 字节，SHA-256 `f537717b52c7b0053688aeeadc6a34f641c47cea80af558227d3195aae467e5f`。目视确认人物、旧设备和双手动作在抽样的起点、转折、终点与 1:1 裁切中连续；未做动作复刻精度、逐帧质量或跨素材保证。\n- **Ref2VA Pika6 · 独立音频参考样例：** 同样从 Toonflow 节点提交 2 张参考图和 1 段 WAV 音频参考，480p、16:9、5 秒、无参考视频；桥记录总耗时 80.438 秒，整卡采样显存从基线 1016 MiB 到峰值 14694 MiB，实际参数为 `--ref ref-audio-1.wav --audio generate`。成片 124 帧、864×480、24 fps、约 5.167 秒，889145 字节，SHA-256 `e5a0ab6a0f47ca2a9c60c8830d83ea637f81e5df92f9667dbdb178f7e04bcd1f`。音轨可解码，平均电平约 −32.99 dBFS、峰值约 −12.3 dBFS；抽样可见说话时的口型变化和末段指示灯亮起。独立音频是声学风格与音色线索，不能据此保证克隆说话人身份、逐字台词或自动语音识别结果。两条样片均属于私有创作项目，未随仓库分发。\n- **Ref2VA AnyFlow2 四步（实验可选）：** `anyflow2_h3_ref2va_33b_4step_bf16.safetensors` 用 `:1.0:fold` 合并到 Ref2VA INT8 底座；Euler、CFG 1.0、4 步、shift 12\u002f3，原生音频。2026-12-29 从 Toonflow 真实视频节点提交 2 张参考图、无对白的设备维护提示词，480p、16:9、4 秒，成功得到 864×480、24 fps、107 帧、4.458 秒的 H.264 + AAC 32 kHz 立体声成片，921996 字节，SHA-256 `24969b72a13067d2d2ec379a1246447b105891611497c911bd1fe17f0f3a01b2`。桥记录任务总耗时 44.955 秒，整卡采样显存从基线 1154 MiB 到峰值 14744 MiB。抽样打开 16 帧、原生像素面部与手部裁切并量测音轨，未见新增明显多指、融合、重影或画面反转；音轨峰值 −5.8 dBFS，能量集中在一次触觉瞬态附近。该档位未与 Pika6 做同种子、同条件的正式速度或画质对照，模型中心仍标为实验性可选，不应外推到其他尺寸、步数或提示词。\n- Tela 的 nvfp4a8 文本编码器只用于 RTX 50 \u002f Blackwell；其他显卡可在设置里改 `int8`，但需要自己下载对应的 INT8 文本编码器，速度会明显更慢。\n\n## 前置准备\n\n1. 安装 **Tela v0.6.1** 或兼容版本。默认安装位置 `%LOCALAPPDATA%\\tela` 下的 `app\\bin\\tela.exe`，也可自行解压。\n2. 准备 **模型根目录**。至少能找到这些文件，子目录名可保留 Tela 官方布局：\n\n   | 相对位置 | 文件 |\n   | --- | --- |\n   | `diffusion_models\u002f` | 必需：`minimax_h3_fl2va_pruned_int8_convrot.safetensors`、`minimax_h3_ref2va_pruned_int8_convrot.safetensors`；可选：`Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors` |\n   | `text_encoders\u002f` | `qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors` 用于 RTX 50 系的 nvfp4a8，或 `qwen3vl_32b_minimax_h3_int8_convrot.safetensors` 用于 int8 |\n   | `vae\u002f` | `minimax_h3_video_vae_int8_convrot.safetensors`、`minimax_h3_audio_vae_fp32.safetensors` |\n   | `loras\u002f` | `minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors` 或带 `_768p_` 的官方变体，以及 `pika_h3_flex_ref2va_v1_bf16.safetensors`；可选实验：`anyflow2_h3_ref2va_33b_4step_bf16.safetensors` |\n\n   也可以直接指向已经放好这些文件的任意模型根目录。缺少模型时，可以用工具插件新增的模型管理功能下载或校验；工具会先检查模型是否齐全，模型根目录选择错误时报错会列出缺失项。V3 底座约 19.5 GiB，AnyFlow2 LoRA 约 2.6 GiB；两者各自独立可选，未安装不影响 Turbo8 或 Pika6。\n\n   如果习惯手动下载，可以用 Hugging Face 的 `hf` CLI 从镜像拉取 V3 底座或 AnyFlow2 LoRA。在 PowerShell 中执行：\n\n   ```powershell\n   python -m pip install -U huggingface_hub\n   $env:HF_ENDPOINT = \"https:\u002f\u002fhf-mirror.com\"\n   hf download DataifyResearch\u002fMinimax-h3_Singularity_V3 Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors --local-dir \"<模型根目录>\\diffusion_models\"\n   hf download sfumato-ai\u002fAnyFlow2-H3-safetensors anyflow2_h3_ref2va_33b_4step_bf16.safetensors --local-dir \"<模型根目录>\\loras\"\n    ```\n\n   上面两条下载分别保存到对应子目录；2026-12-29 本机用官方 `hf` CLI 经 HF-Mirror 收到了完整 AnyFlow2 文件并通过整文件 SHA-256 校验。下载后到「Tela 模型中心」点一次校验，确认文件通过校验再使用。模型中心的下载按钮也能完成同样的下载，不需要另装 `hf`。\n3. **FFmpeg 与 FFprobe**：Tela 需要它们在 PATH 中。插件会自动查找 PATH、`ffmpegDir` 配置和 Toonflow 自带的 `data\\ffmpeg` 子目录；本机实测为 `<Toonflow 安装目录>\\data\\ffmpeg\\win32-x64`。找到后桥只把它临时加进自己启动的进程环境，不修改系统 PATH。\n\n## 仓库结构\n\n| 路径 | 内容 |\n| --- | --- |\n| `package.json`, `plugin.json`, `src\u002f` | Toonflow 工具插件源码与元数据 |\n| `build\u002ftelaForToonflow.tool.js` | 可安装的工具插件产物 |\n| `telaModelCenter\u002f` | 独立的画布节点插件，含 Vue 源码、元数据和产物 |\n| `telaStudio\u002f` | 独立的「Tela 成片」原生节点，含 Vue 源码、元数据、预构建产物和验收截图 |\n| `docs\u002fverification.md` | 本机实测、视觉验收、边界和未测范围 |\n| `docs\u002ftoonflow-native-studio-adr.md` | Tela Studio 作为 Toonflow 原生成片节点的方向、MVP 边界与验收 |\n| `docs\u002fseam-design.md` | 潜空间续拍的分期设计、能力边界与 Toonflow 接入方式 |\n| `docs\u002fseam-stage0.md` | 公开版 Tela 0.6.1 的真机续拍、连续解码与取消边界 |\n| `LICENSE` | 本仓库原创代码的 MIT 许可证 |\n\n## 安装与使用\n\n### 方式 A：使用预构建产物\n\n在 Toonflow 的插件\u002f工具安装入口选择 `build\u002ftelaForToonflow.tool.js` 安装并启用；也支持通过 Agent 的开发工具安装 `.tool.js`。安装完成后点击插件的设置按钮检查路径。要使用模型中心，再安装 `telaModelCenter\u002fbuild\u002ftelaModelCenter.umd.js`。要使用成片节点，另安装 `telaStudio\u002fbuild\u002ftelaStudio.umd.js`；成片节点不需要 Tela 或模型权重。\n\n### 方式 B：让 Toonflow 的 Agent 现场开发构建\n\n把本仓库放进任意 Toonflow 工作区的 `plugins\u002ftelaForToonflow\u002f`。让 Agent 用 `developPlugin` 的 `build` 操作编译，请求里的 `target.directory` 填工作区、`args.action` 填 `build`、`args.path` 填 `plugins\u002ftelaForToonflow`；再 `install` 即可。`build` 失败时按报错调整源文件；更新同名插件要先提升 `package.json` 的 `version`。编译 `telaModelCenter\u002f` 时用同一个 `build` 操作并把 `args.path` 指向节点插件目录。上传商店是可选的最后一步，由用户在 Toonflow 打开的预填表单里提交审核。\n\n### 配置\n\n打开工具设置，填这几项；留空的会按环境变量或常见位置自动找：\n\n| 配置 | 默认 | 说明 |\n| --- | --- | --- |\n| `telaExe` | 自动 | `tela.exe` 的完整路径。自动查 `PATH`、`TELA_EXE`、`%LOCALAPPDATA%\\tela`。 |\n| `modelsDir` | 自动 | 模型根目录；自动查 `TELA_MODELS`、`~\u002f.tela\u002fmodels`、`%LOCALAPPDATA%\\tela\\models`。 |\n| `ffmpegDir` | 自动 | 同时含 `ffmpeg.exe` 和 `ffprobe.exe` 的目录；自动查 PATH 与 Toonflow 自带目录。 |\n| `port` | `18765` | 本地兼容桥仅监听 `127.0.0.1:<port>`。选 18765 是为了不和常见本地服务抢 8765。 |\n| `textQuant` | `nvfp4a8` | RTX 50 系实测用 `nvfp4a8`；其他卡可改 `int8` 或 `auto`。 |\n| `sparkEnabled` | `true` | 开启 Spark 稀疏注意力。 |\n\n### 让 Agent 做的四步\n\n对 Toonflow 的 Agent 说：“用 telaForToonflow 检查并安装 Tela 供应商，然后启动服务。” 它会依次：\n\n1. `telaStatus`：看缺什么。\n2. `telaInstall`：先检查模型与静态校验内置供应商源码，再通过 Toonflow 的媒体供应商接口添加或按 `revision` 更新 `telaLocalH3.ts`。\n3. `telaStart`：写入并后台启动本插件自带的本地兼容桥。桥的 `\u002freadyz` 数秒内返回成功，此时只是接收任务的 HTTP 服务就绪；模型在每条任务开始后才加载。若已经运行本插件启动的旧桥，`telaInstall` 更新供应商后会停止旧桥并启动新的桥。\n4. `telaStatus` 再确认 `ok: true`。\n\n然后在画布中给视频节点选择该供应商里的模型。桥默认按本机内存选择量化配置跑官方 CLI，每次任务独立加载配方对应的底座，任务结束后释放进程；LoRA、采样器、步数和时间步在每次请求中完整设置，不继承上一个模型的调度。V3 配方不加载 LoRA，也不传 knots。桥一次只跑一个视频任务，多个请求按顺序排队；它不反复使用 Tela `serve` 的内存缓存。\n\n**为什么不用 `tela serve`：** 本机 Tela v0.6.1 的 HTTP `serve` 在带参考图的请求上会在内部准入检查报 `cannot upgrade shared ledger gate`。插件不修改 Tela 本体，改用同样的官方 CLI 推理路径并按任务传完整参数，因此没有这个 HTTP 内部锁问题。代价是每条任务重新加载模型，连续生成不能复用已驻留显存和提示词缓存。\n\nTurbo8、Pika6 和 V3 支持 4–15 秒整数、5 种画幅比例和 480p\u002f768p。实验性 AnyFlow2 目前只声明 480p、16:9、4 秒，本次用两张参考图验收。尺寸按短边命名：768p 的 16:9 是 1376×768，9:16 是 768×1376，1:1 是 768×768，4:3 是 1024×768，3:4 是 768×1024。480p 对应 864×480、480×864、480×480、640×480、480×640。Tela 会按 24 fps 把所选时长换算到最近的可用帧数，所以成片实际时长可能与输入秒数略有差异。V3 实测了 480p、16:9、4 秒和两张参考图；AnyFlow2 只实测同一档位；其余范围沿用配方声明，尚未逐项真机验证。\n\n### FL2VA 的用法\n\n- **文生视频**：选「文生」模式，只写提示词；模型仍会生成原生音频。\n- **首帧图生视频**：选「尾帧可选」模式，只上传首帧。\n- **单尾帧视频**：选「首帧可选」模式，只上传尾帧。\n- **首尾帧视频**：选上面任一可选模式，上传两张图，第一张是首帧、第二张是尾帧。\n\nFL2VA 不接受普通参考图片、参考视频或参考音频。需要按多张图片锁定人物或道具时改用下面的 Ref2VA。\n\n### Ref2VA 的用法\n\n1. 在视频节点的模型里选 **MiniMax H3 Ref2VA Pika6（参考主体 · 原生音频）**、**MiniMax H3 Ref2VA Singularity V3（参考主体 · 原生音频）** 或实验可选的 **MiniMax H3 Ref2VA AnyFlow2 四步（参考主体 · 原生音频）**。Pika6 更快，能接受参考图片之外的视频或音频线索；V3 更重视主体细节与动作，生成更慢，需要单独下载底座，输入仍只接受参考图片。AnyFlow2 需要单独下载可选 LoRA，以 INT8 Ref2VA 底座做四步采样，当前只验收 480p、16:9、4 秒。三者都使用参考图片模式，不要选首帧或尾帧模式。\n2. 把清晰的正面或多角度角色设定图、场景图、道具图接到视频节点的**参考图片**输入。按连接顺序，第 1 张是 `<Picture 1>`，第 2 张是 `<Picture 2>`，最多 16 张。若用 Agent 设置节点，先连接图片，再用 `node:setConfig` 把 `providerId` 设为 `telaLocalH3`、`modelId` 设为 `h3Ref2vaPika6`、`h3Ref2vaSingularityV3` 或 `h3Ref2vaAnyFlow2Step4`、`mode` 设为 `[\"imageReference:16\"]`。\n3. 在提示词中直接写 `<Picture 1>` 等标记，说明每张图锁定什么。Tela 不识别 Toonflow 的 `{{ref N}}`，本适配会在请求前直接拒绝该写法。\n4. 建议写完整的 H3 六段式提示词，明确主体定义、保留程度、镜头动作、环境声和音乐。角色图适合锁定外观；如果只想借风格、光影或局部特征，写 `partially_preserved` 或 `attribute_transfer`，不要一律写 `fully_preserved`。同一个主体需要多个角度时，可以指定参考图对应同一角色的不同视角，并说明各自补充什么。详细模板和骨架见工具内嵌的供应商说明。\n\nPika6 的完整输入是至少 1 张、最多 16 张参考图片，另可接 1 个参考视频、1 段参考音频或两者同时；V3 与 AnyFlow2 只接受 1–16 张参考图片。不要给任一配方混用首帧\u002f尾帧，也不要传额外 `other` 参数或关闭音频。图片支持 PNG、JPEG、WebP，每张上限 32 MB；参考视频支持 MP4，上限 64 MB；参考音频支持 WAV、FLAC、OGG、MP3、M4A，上限 32 MB。请求前会核对数量、大小、声明的 MIME 与文件魔数。\n\n### Pika6 的参考视频与独立音频\n\n- **只连参考图片**：与旧用法相同，生成原生音轨。`mode` 为 `[\"imageReference:16\"]`。\n- **参考图片加参考视频**：把 1 个 MP4 接到视频节点的参考视频输入。桥向 Tela 传 `--ref <video>` 和 `--audio forced`，输出保留视频里的原声；适合提供动作节奏、镜头或画面线索。不要把“提供参考视频”理解成逐帧复制或精确动作捕捉。\n- **参考图片加独立音频**：把 1 段音频接到参考音频输入，不连参考视频。桥传 `--ref <audio> --audio generate`，模型生成新的画面与音轨，音频参考提供声学风格或音色线索。它不等同于专门的音色克隆服务，也不保证台词逐字准确。\n- **参考图片、参考视频和独立音频都连接**：桥同时接收两者，传两条 `--ref`，并因存在独立音频而使用 `--audio generate`。若只提供参考视频而没有独立音频，才保留视频原声。\n\n在 Toonflow 里连接上述素材时，Pika6 的组合模式为 `[\"imageReference:16\",\"videoReference:1\",\"audioReference:1\"]`，可只取其中可用的音视频类别；不要手动填首尾帧模式。用 Agent 调用 `node:setConfig` 时，`providerId` 设为 `telaLocalH3`、`modelId` 设为 `h3Ref2vaPika6`；可先连接素材再读取节点模式，或明确提交包含实际接入类别的模式数组。实际生成会记录清单，排查可看 `request.referenceCounts` 与 `request.audioMode`。\n\n参考视频\u002f音频适配的原始 Toonflow 入口实测、从拒绝到通过的验证与边界见 [参考媒体实现记录](docs\u002fwave3-input-contract.md)。\n\n## 模型中心节点\n\n插件设置页适合填路径和端口；经常要看的模型状态与下载操作放在画布上的「Tela 模型中心」节点里。\n\n![Tela 模型中心在实际窗口中的显示效果](telaModelCenter\u002fverified-wide.png)\n\n### 安装\n\n1. 先安装工具插件 `telaForToonflow.tool.js`，并在它的设置里确认 `modelsDir`。\n2. 在 Toonflow 的节点插件安装入口选择 `telaModelCenter\u002fbuild\u002ftelaModelCenter.umd.js`。它和工具插件是两个独立文件，节点不能单独下载模型，需要工具插件提供后台。\n3. 在画布添加节点时选择「Tela 模型中心」。节点没有输入输出端口，不参与视频生成，只负责显示和管理。\n\n### 使用\n\n- 第一次打开时如果提示后台尚未启动，让 Toonflow 的 Agent 调用 `telaModels`，`action` 填 `start`；也可以在设置工具的地方点击刷新按钮重新检测。\n- 节点显示 7 项必需模型与 3 项可选模型的安装、校验及下载状态，同时显示模型根目录所在磁盘的剩余空间。V3 与 AnyFlow2 是独立可选的配方依赖，INT8 文本编码器是可选备用。\n- 节点 v1.0.6 的面板宽 460 像素，完整文件名、状态和按钮使用整行空间；分组标签或页脚放不下时自动换行。实验性 AnyFlow2 条目单独标明，不拉低必需配方的就绪数。\n- 对未安装模型点「下载」，节点会使用该条目的首个可用下载源。一般模型默认从 ModelScope 拉取；V3 只有 HF-Mirror 源，节点会自动选用它。工具侧 `telaModels` 的 `download` 还支持 `source: \"hfmirror\"`。文件先写入同目录 `.part`，完整收到后再校验 SHA-256 并转正。\n- 下载中可以「暂停」「继续」或「取消」。暂停和继续保留下载断点，取消会删除这次未完成的 `.part` 文件；已经安装好的模型不会受取消影响。\n- 「校验文件」会读取整份权重并核对大小与 SHA-256，体积大的模型需要一些时间。绿色只表示模型已安装就绪；做过校验的模型会额外显示校验通过。\n- 需要让 Agent 一次补齐当前配置缺少的必需模型时，用 `telaModels` 且 `action: \"missing\"`。独立可选的 V3 底座不计入必需项，不会因未安装而阻塞 FL2VA 或 Pika6；可单独下载 `singularityV3Int8`，或在模型中心节点点「下载」。只想看状态用 `action: \"status\"`，停止后台用 `action: \"stop\"`，停止会保留下载断点。\n\n模型后台只监听本机 `127.0.0.1:18766`，使用模型根目录下的默认位置。节点界面固定连接这个默认端口；如果修改了工具设置里的 `modelPort`，节点不会跟随。模型中心状态和任务记录保存在 `~\u002f.telaForToonflow\u002fmodel-service-state.json`，后台日志是同目录下的 `model-service.log`。\n\n「文本编码器 · INT8」是可选的备用项。RTX 5060 Ti 本机用 NVFP4-AWQ 文本编码器，不需要下载它；只有把工具设置里的 `textQuant` 改成 `int8` 或使用其他没有 NVFP4 支持的显卡时才需要。下载会占用网络和磁盘，开始前看清界面显示的可用空间。\n\n## Tela 成片节点\n\n生成和编排是两条独立的路径。「Tela 成片」在 Toonflow 的画布节点里剪接已经完成的素材，不启动 Tela、不切换模型、不管理显存，也不会因为装了这个节点就改动画布上原有的生成节点。\n\n![Tela 成片在 Toonflow 中的实际界面，显示两段视频、独立音轨、裁剪参数与导出栏](telaStudio\u002fverified-studio.png)\n\n### 安装\n\n在 Toonflow 的节点插件安装入口选择 `telaStudio\u002fbuild\u002ftelaStudio.umd.js`。然后在画布添加「Tela 成片」。也可以把 `telaStudio` 目录放进工作区的 `plugins\u002f`，让 Agent 用 `developPlugin` 构建并安装；完整步骤和节点说明见 [Tela 成片说明](telaStudio\u002freadme.md)。\n\n### 工作流\n\n1. 点击「工作区素材」选取已有成片。节点也提供了「上游成片」与「独立音频」输入端口；本次实机验收使用工作区素材入口，没有把画布连线输入列为通过项。\n2. 在右侧设置所选片段的入点、出点、原声或静音；用「← 提前」「延后 →」移动片段。界面也实现了裁剪把手和卡片拖放；本次实机验收实际使用的是按钮路径，没有把鼠标拖动列为通过项。\n3. 播放预览检查裁剪结果，再点「导出整片」。每次整片导出保存为 `assets\u002f<节点目录>\u002fstudio\u002ffilm-<导出ID>.mp4`，最近一次成功导出通过节点的「Tela 成片」输出交给下游。也可以填写每集目标秒数，再点「分集导出」生成 `episode-01-<导出ID>.mp4` 等文件；分集只在片段边界切开，不更新视频输出端口。\n4. 首次加入的素材会冻结工作区内的快照。上游源文件或工作区素材变化后，点「检查更新」才会提示；「保留旧版」继续使用当前快照，「确认替换新版」切换到这个片段的新快照。旧快照保留在工程记录和磁盘里，不会因确认新版而被原地覆盖。\n5. 需要 AI 帮忙挑片时，打开「✦ AI 助手」，选好宿主已配置的模型再提交需求。读画布和整理提案可能需要等待；模型额度不足或网络失败会显示在对话里。提案列出要采集的来源，点「采纳并采集」后才入库，随后仍可手工调整；「撤销到采纳前」可以撤回这一次采集。\n\n### 已验证范围\n\n2026-12-29 在 Windows 11、Toonflow 桌面端和隔离工作区内实测：从真实画布节点装入两段已完成视频，保留第一段原声并裁切 0.6 秒，加入 5.18 秒独立环境音，导出 864×480、24 fps、容器时长 9.434 秒的 MP4。解码画面与冻结源的裁切对齐；解码音频与前 AAC 混音参考的相关系数为 0.999763。实测也覆盖源变化后保留旧版、确认替换、切回旧源，以及同输入重复导出的字节一致。后续 0.1.9 至 0.1.12 修复了实测发现的跨片段预览停留、原始 FFmpeg 错误外露和新导出残留旧提示；安装后的节点已真机验证正常跨段播放、坏输入与损坏或丢失冻结源的失败提示、取消导出无半成品、恢复后重导出，以及 95.367 秒三条片段成功出片。最终 0.1.12 的 5.367 秒成片逐帧匹配冻结源裁剪，AAC 与编码前混音相关 0.999568。测量方法、逐项证据和未测范围以[验证记录](docs\u002fverification.md)为准。最初发布的节点只编排一根主视频轨、最多一条独立音频；没有多轨编辑器、字幕、转场或动画关键帧，详见 [Tela 成片说明](telaStudio\u002freadme.md)。\n\n0.1.18 又实测了 AI 助手与分集导出。自定义网关模型读取真实画布，只提出一段尚未采集的独立音频，外加每集 30 秒的建议。采纳前三个已有片段未变；采纳后新增 5.184 秒冻结音轨。四集导出视频分别为 720、720、720、246 帧，画面总量 2406 帧与整片一致。第一集保留片段原声并混入独立音轨；独立音轨自然结束后，后三集保留完整原声，且与同一次修正后的无独立音轨基线逐字节一致。这个测试还发现并修复了短音轨送入后续空分集时会截短原声的问题，并在导出记录和顶部提示中逐集标明实际声音。刷新后模型选择和工程仍在。0.1.19 补正中文视频\u002f音频输出类型的识别，并重新构建安装；未改变测试所用的英文类型或导出行为。未验证其他 AI 供应商、视频选片提案或联网中断，详见[验证记录](docs\u002fverification.md)。\n\n0.1.20 修复了画布节点面板的“采集所选”错误。旧版本把点击事件传进本应接收有序 ID 数组的函数，导致节点显示 `object is not iterable`。隔离工程中已实际采集两段视频，刷新后工程和冻结来源仍在；新版也已安装回原 Toonflow 并恢复原工程界面。采集未修改源视频，没有新增 AI 调用或导出回归结论，详见[验证记录](docs\u002fverification.md)。\n\n潜空间续拍的设计与阶段 0 真机证据单独记录在[接缝设计](docs\u002fseam-design.md)和[阶段 0 验收](docs\u002fseam-stage0.md)。公开版 Tela 0.6.1 已验证前接潜空间、连续解码和中断取消边界；Toonflow 接缝节点与协调器尚未实现。\n\n## 任务协议与运行清单\n\n开发版 1.5.0-dev.2 把供应商到本地桥的请求改为带版本的类型化任务，并在每个任务旁记录可复查的运行清单。1.5.0-dev.6 将协议升级到 v2，新增参考视频与参考音频两类输入；正常使用 Toonflow 时不需要手工调用这些接口，供应商会按配方填写请求。协议、字段与清单内容见 [任务协议 v2](docs\u002fbridge-protocol.md)。\n\n- 桥只接收配方声明的输入和值；未知字段与不支持的组合会明确报错，不再静默忽略。\n- 每个任务保留提示词、输入图片、CLI 日志、成片与 `manifest.json`；清单包含最终生效的 CLI 参数、配方修订、seed、输入与输出哈希、计时、显存遥测、退出原因和版本。\n- 当前仍是每条任务独立启动一次官方 CLI，由桥串行排队，因此没有跨任务的常驻热模型。\n\n开发版在模型中心状态里返回 `recipes`，并为每个配方列出底座、LoRA、文本编码器和两项 VAE 的实际状态与阻塞原因。`telaModels` 状态只返回配方摘要；画布节点 v1.0.5 顶部显示必需配方的就绪数与可选底座的就绪数，模型列表仍显示单个文件的“已安装”与“已校验”。两类状态含义不同：必需文件安装齐但未完成本轮 SHA-256 校验时，配方显示待校验而不是就绪。V3 未安装时显示「可选未下载」，不会拉低必需配方的就绪数。\n\n开发版的检查范围仍有限：注册表和桥契约通过直接调用与类型\u002f回归检查，模型中心的配方就绪视图在本机实际权重目录与空目录下验证过。1.5.0-dev.8 实测模型服务 1.2.1 返回四条配方；十项模型中九项已安装并通过本轮校验，只剩可选的 INT8 文本编码器未安装，四条配方均已就绪。Turbo8、Pika6 图片参考、V3 和 AnyFlow2 都完成了 Toonflow 真机端到端生成；Pika6 另外验收了 5 秒、两张参考图加一个参考视频，以及两张参考图加一段独立 WAV。当前只实测 480p、16:9、4 或 5 秒及少量参考图；768p、更长时长、满载 16 张参考图、仅视频与仅音频的独立真机样片仍未逐项验收。AnyFlow2 只实测一条 480p、16:9、4 秒样片，没有同条件 Pika6 对照。1.5.0-dev.9 补验供应商四配方参数矩阵与模型中心非法调用的无启动副作用；这一版没有新增真实 GPU 生成，AnyFlow2 的画质和跨配方速度比较仍缺同条件样本。\n\n## 分发说明\n\n- 构建产物是单个自包含的 `telaForToonflow.tool.js`：里面嵌了工具代码、交互说明和 Tela 供应商源码模板，但不含 Tela 可执行文件、模型或 FFmpeg。使用者需要自己准备 Tela 和模型。\n- 对方安装后，在他的 Toonflow 里点开该工具的设置填上自己的路径，再让 Agent 跑 `telaInstall`、`telaStart` 即可。供应商会写进他自己的 Toonflow 数据目录，不会影响发布者。\n- 要扩大分享范围，可以用 Toonflow 的 `developPlugin` 的 `upload` 操作打开官方插件市场的预填表单，由登录账号的所有者补截图并提交审核；插件作者无法代你提交或保证通过审核。本文件没有替你上传或提交。\n- 更新时请提高 `package.json` 的 `version`；工具插件元数据里的版本会随构建嵌入。同名插件只能安装更高版本。`telaInstall` 比较供应商源码哈希，只有服务地址或模板变化时才更新已有供应商；若本插件启动的桥仍在运行，更新后会一起重启以加载新的桥与配方。\n\n## 卸载与恢复\n\n1. `telaStop`：结束本插件启动的本地服务桥及其当前 Tela CLI 任务。它先请求桥的关闭端点，让桥结束自己的子进程并退出；端点不可用时才按 `~\u002f.telaForToonflow\u002fserver.json` 的 PID 兜底。不会结束别的 Tela 或 workbench。\n2. `telaUninstall`：只删除 Toonflow 里的 `telaLocalH3.ts` 供应商文件；原有 `comfyLocalMinimaxH3.ts` 等完全不动。\n3. 在 Toonflow 的工具管理里禁用或卸载 `telaForToonflow`。\n\n注意：如果只卸载工具而忘记执行 `telaUninstall`，已安装的供应商会留在 Toonflow 里，但服务可能已停；如果只 `telaUninstall` 而没 `telaStop`，本地服务桥和当前生成的 Tela 子进程会继续运行，直到你停止它或关机。\n\n## 排错\n\n| 现象 | 处理 |\n| --- | --- |\n| `telaStatus` 说找不到可执行文件 | 在设置里填 `telaExe` 的完整路径；不要填命令名。 |\n| 缺少模型文件 | 看 `models.files` 和 `models.missing`，确认 `modelsDir` 选的是含四个子目录的根，而不是 `diffusion_models` 本身。FL2VA 与 Ref2VA Pika6 需要各自的必需底座和 LoRA；V3 需要另下载独立底座 `singularityV3Int8`，约 19.5 GiB，未装时只影响 V3。按当前 `textQuant` 可在「Tela 模型中心」或 `telaModels` 下载缺失项；`textInt8` 只在确实使用 INT8 文本编码器时需要。 |\n| 找不到 FFmpeg | 填含 `ffmpeg.exe` 与 `ffprobe.exe` 的目录；Tela 需要两个都在。 |\n| 服务桥启动后退出 | 调 `telaLogs` 看末尾；常见是端口被占、Tela 路径错或配置无法解析。桥就绪不代表模型已加载，首个任务是否成功要看任务状态和日志里的 `dit_load`、错误尾行。 |\n| 端口 `18765` 被占 | 换一个端口。若是本插件上次遗留的进程，先 `telaStop` 再 `telaStart`。若端口被独立启动的 Tela `serve` 占用，桥会报告端口被占，不会接管那个实例。 |\n| 生成很久没完成 | 先用 `telaStatus`、`telaLogs` 或桥的 `\u002fhealth` 看是否有任务在跑。每条任务都会重新冷加载模型；FL2VA 768p、5 秒旧版已加载样片约 157 秒，Ref2VA 4 秒 480p 的两次完整桥任务约 57 秒和 65 秒。更高分辨率、更长时长或排队会更久，不要重复点生成。请求超时 90 分钟；取消时桥会结束对应 CLI 子进程，Toonflow 可能把取消显示为任务失败。排查时可直接读 `work\u002fjobs\u002f<任务ID>\u002fmanifest.json`，其中的退出原因和耗时来自实际 CLI 子进程。 |\n| 生成报 Tela 拒绝，HTTP 4xx 或任务失败 | 看错误和 `telaLogs`。常见是量化或模型在当前显卡不支持、LoRA 与底座不匹配、输入参数有问题。CLI 的 `warning` 不等于失败；例如视频专用 Turbo LoRA 搭配原生音频在 CFG 1.0 时会提示音频可能欠佳，是否可接受要看成片。 |\n| 提示词引用报错 | FL2VA 首尾帧用节点的首帧\u002f尾帧模式。Ref2VA 把图片接到参考图片输入，提示词用 `<Picture N>`，不要用 `{{ref N}}`。 |\n| 更新后设置还是旧的 | 工具设置是 Toonflow 里保存的配置；先确认 `telaStatus.config` 的端口等确实变了，停旧服务再启动。 |\n\n## 技术边界与安全\n\n- 供应商只调用本机回环 `http:\u002f\u002f127.0.0.1:18765`。提示词、参考图和成片只交给本机桥和本机官方 Tela CLI，不向任何第三方上传；Tela 本身是本地推理程序。下载模型是单独的手动操作，按所选源从 ModelScope 或 HF-Mirror 拉取权重，不上传本地素材。\n- 供应商运行在 Toonflow 的受限媒体供应商 VM 中，没有文件系统或子进程权限；图片通过 Toonflow 传入的请求素材读取，再以 data URI 提交给桥。最多 16 张参考图片；桥按类型化任务协议接收请求，并提供任务状态、运行清单与成片内容接口，Toonflow 照常取回成片。\n- 工具插件在 Toonflow 服务端以可信代码运行，会写入并启动 `~\u002f.telaForToonflow\u002ftela-cli-bridge.mjs`，按你的配置启动或结束本地桥及 `tela.exe` 子进程，并读写 `~\u002f.telaForToonflow\u002f` 的 `server.json`、`tela-server.log`、`work\u002f`。参考图、提示词文本和输出成片会暂存在 `work\u002fjobs\u002f<任务ID>\u002f`，不会自动清理；分享日志或工作目录前请自行检查是否含素材。请只安装来源可信的 `.tool.js`。\n- 「Tela 成片」通过 Toonflow 提供的节点文件与 FFmpeg 能力读写当前工作区，不直接调用 Tela，也不访问其他工作区。它会在节点自己的 `assets\u002f<节点目录>\u002fstudio\u002f` 下保存工程、素材快照和历史成片；分享工作区或将其换到另一台机器前，请自行检查这些文件。请只安装来源可信的节点产物。\n- Tela 的许可是 BUSL-1.1，每个版本发布 4 年后转 Apache-2.0；小规模或非生产通常免费，大规模商业生产、白标或托管竞品 API 可能需商业许可，以 Tela 仓库为准。H3 模型权重有各自许可。分享本插件不等于分发或转授 Tela 本体或模型的许可，请对方按 Tela 官方文档自行安装。\n- 本插件适配四种配置：FL2VA INT8 加 8 步 Turbo LoRA，Ref2VA INT8 加 Pika flex LoRA 的参考主体与可选视频\u002f音频参考，独立可选的 Ref2VA Singularity V3 INT8 原生底座，以及实验可选的 Ref2VA INT8 加 AnyFlow2 LoRA 的四步配方。Pika 与 AnyFlow2 使用适合 INT8 的 `fold` 融合，不使用 `branch`；V3 不加载 LoRA，仍只接受参考图片。四者都不提供水印开关、分段多镜头、二采、任意 LoRA、任意调度或开放参数表单。参考视频与独立音频输入只在 Pika6 上开放，数量上限各为 1；桥仍串行执行任务，每条任务独立冷加载模型。\n\n## 参与开发与许可证\n\n- 只有你拥有明确授权的内容和素材才用于测试；不要把私人提示词、参考图、成片或本机日志提交到 Issue。\n- 提交代码前请先在实际 Toonflow 与 Tela 环境中验证；本项目目前没有跨平台的自动化 GPU 测试。验证范围可参考 `docs\u002fverification.md`。\n- 本仓库原创的插件与节点代码采用 [MIT License](LICENSE)。上游 Tela、Toonflow、MiniMax H3、模型权重和示例中提及的第三方名称受各自条款约束；本仓库不重分发它们的二进制或权重。本项目与这些上游项目的维护者没有隶属或官方背书关系。\n","components":[],"author":"evlon","github":"https:\u002f\u002fgithub.com\u002fevlon\u002ftela-for-toonflow","configRules":[{"type":"input","field":"telaExe","title":"Tela 可执行文件","value":"","props":{"placeholder":"留空自动查找 PATH 或 %LOCALAPPDATA%\u002ftela；也可填 tela.exe 的完整路径"}},{"type":"input","field":"modelsDir","title":"Tela 模型根目录","value":"","props":{"placeholder":"留空查 TELA_MODELS 或 ~\u002f.tela\u002fmodels；需含 diffusion_models、text_encoders、vae、loras"}},{"type":"input","field":"ffmpegDir","title":"FFmpeg \u002f FFprobe 所在目录","value":"","props":{"placeholder":"留空自动查找 PATH 或 Toonflow 自带目录；也可填含 ffmpeg 与 ffprobe 的目录"}},{"type":"inputNumber","field":"port","title":"Tela 本地服务端口","value":18765,"props":{"min":1024,"max":65535,"step":1}},{"type":"inputNumber","field":"modelPort","title":"Tela 模型中心后台端口","value":18766,"props":{"min":1024,"max":65535,"step":1}},{"type":"select","field":"textQuant","title":"文本编码器量化（text）","value":"nvfp4a8","options":[{"label":"NVFP4-AWQ · RTX 50 系实测（nvfp4a8）","value":"nvfp4a8"},{"label":"INT8 · RTX 40 系等（需相应模型文件，较慢）","value":"int8"},{"label":"自动选择已安装的编码器（auto）","value":"auto"}]},{"type":"switch","field":"sparkEnabled","title":"启用 Spark 稀疏注意力（实测 16GB 可用）","value":true}]} */
// @bun
import{z as A}from"toonflow:tool-zod";import{spawn as Ee,spawnSync as ce}from"child_process";import{createHash as Oe}from"crypto";import{closeSync as Ae,existsSync as E,openSync as Se,statSync as H}from"fs";import{appendFile as Te,mkdir as se,readFile as z,unlink as T,writeFile as B}from"fs/promises";import f from"path";import G from"os";var D=`// Tela \u672C\u5730 H3 \u5A92\u4F53\u4F9B\u5E94\u5546\u3002\u7531 telaForToonflow \u5DE5\u5177\u63D2\u4EF6\u751F\u6210\u5E76\u5B89\u88C5\u5230 Toonflow\u3002
// \u8FD9\u6BB5\u6E90\u7801\u5728 Toonflow \u7684\u53D7\u9650 VM \u4E2D\u6267\u884C\uFF1A\u4E0D\u80FD import\uFF0C\u4E5F\u4E0D\u80FD\u8BFB\u5199\u6587\u4EF6\u7CFB\u7EDF\u3002
const TELA_BASE_URL = "__TELA_BASE_URL__";
const RECIPE_REGISTRY_DATA = __RECIPE_REGISTRY__;
if (!RECIPE_REGISTRY_DATA || RECIPE_REGISTRY_DATA.schemaVersion !== 1 || !Array.isArray(RECIPE_REGISTRY_DATA.recipes)) {
  throw new Error("\u5185\u7F6E Tela \u914D\u65B9\u6CE8\u518C\u8868\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u5B89\u88C5 telaForToonflow \u5DE5\u5177\u63D2\u4EF6\u3002");
}
const RECIPE_REGISTRY = RECIPE_REGISTRY_DATA.recipes;
const MODEL_SPECS = Object.fromEntries(RECIPE_REGISTRY.map(recipe => [recipe.modelId, recipe]));
const POLL_INTERVAL_MS = 2000;
const TASK_TIMEOUT_MS = 90 * 60 * 1000;
const DIMENSIONS = {
  "480p": { "16:9": [864, 480], "9:16": [480, 864], "1:1": [480, 480], "4:3": [640, 480], "3:4": [480, 640] },
  "768p": { "16:9": [1376, 768], "9:16": [768, 1376], "1:1": [768, 768], "4:3": [1024, 768], "3:4": [768, 1024] },
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function randomSeed() {
  return Math.floor(Math.random() * Number.MAX_SAFE_INTEGER) + 1;
}

function waitForPoll(signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason ?? new Error("\u8BF7\u6C42\u5DF2\u53D6\u6D88"));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(signal.reason ?? new Error("\u8BF7\u6C42\u5DF2\u53D6\u6D88"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, POLL_INTERVAL_MS);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function validateRequest(request) {
  if (!isRecord(request)) throw new Error("\u89C6\u9891\u751F\u6210\u8BF7\u6C42\u683C\u5F0F\u65E0\u6548\u3002");
  const spec = Object.prototype.hasOwnProperty.call(MODEL_SPECS, request.model) ? MODEL_SPECS[request.model] : null;
  if (!spec) {
    throw new Error("\u5F53\u524D Tela \u4F9B\u5E94\u5546\u53EA\u63D0\u4F9B Turbo8\uFF08\u6587\u5B57/\u9996\u5C3E\u5E27\uFF09\u3001Pika6 \u4E0E Singularity V3\uFF08\u53C2\u8003\u4E3B\u4F53\uFF09\u89C6\u9891\u6A21\u578B\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u6A21\u578B\u3002");
  }

  const prompt = typeof request.prompt === "string" ? request.prompt.trim() : "";
  if (!prompt) throw new Error("\u8BF7\u8F93\u5165\u89C6\u9891\u63D0\u793A\u8BCD\u3002");

  const images = Array.isArray(request.images) ? request.images : [];
  const videos = Array.isArray(request.videos) ? request.videos : [];
  const audios = Array.isArray(request.audios) ? request.audios : [];
  const hasFirst = request.firstFrame !== undefined && request.firstFrame !== null;
  const hasLast = request.lastFrame !== undefined && request.lastFrame !== null;

  if (spec.reference) {
    const allowedModes = spec.modes.filter(mode => Array.isArray(mode));
    let selectedMode = null;
    if (request.mode !== undefined && request.mode !== null) {
      if (Array.isArray(request.mode)) {
        selectedMode = allowedModes.find(mode => mode.length === request.mode.length && mode.every(token => request.mode.includes(token))) || null;
      }
      if (!selectedMode) throw new Error("\u6240\u9009 Ref2VA \u6A21\u578B\u4E0D\u652F\u6301\u8FD9\u4E2A\u53C2\u8003\u6A21\u5F0F\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u6A21\u5F0F\u3002");
    }
    if (!images.length && !videos.length && !audios.length) {
      throw new Error("\u53C2\u8003\u4E3B\u4F53\u6A21\u5F0F\u81F3\u5C11\u9700\u8981\u8FDE\u63A5\u4E00\u5F20\u53C2\u8003\u56FE\u7247\u3001\u4E00\u4E2A\u53C2\u8003\u89C6\u9891\u6216\u4E00\u6BB5\u53C2\u8003\u97F3\u9891\u3002");
    }
    const maxImages = spec.maxReferenceImages || 0;
    const maxVideos = spec.maxReferenceVideos || 0;
    const maxAudios = spec.maxReferenceAudios || 0;
    const modeLimit = type => {
      if (!selectedMode) return null;
      const token = selectedMode.find(item => item.startsWith(type + "Reference:"));
      return token ? Number(token.slice((type + "Reference:").length)) : 0;
    };
    const imageLimit = modeLimit("image");
    const videoLimit = modeLimit("video");
    const audioLimit = modeLimit("audio");
    if (imageLimit !== null && images.length > imageLimit) {
      throw new Error(imageLimit ? "\u5F53\u524D\u6240\u9009\u53C2\u8003\u6A21\u5F0F\u6700\u591A\u63A5\u53D7 " + imageLimit + " \u5F20\u53C2\u8003\u56FE\u7247\uFF0C\u5F53\u524D\u63D0\u4F9B\u4E86 " + images.length + " \u5F20\uFF1B\u8BF7\u8C03\u6574\u8F93\u5165\u6216\u91CD\u65B0\u9009\u62E9\u6A21\u5F0F\u3002" : "\u5F53\u524D\u6240\u9009\u53C2\u8003\u6A21\u5F0F\u4E0D\u63A5\u53D7\u53C2\u8003\u56FE\u7247\uFF1B\u8BF7\u8C03\u6574\u8F93\u5165\u6216\u91CD\u65B0\u9009\u62E9\u6A21\u5F0F\u3002");
    }
    if (videoLimit !== null && videos.length > videoLimit) {
      throw new Error(videoLimit ? "\u5F53\u524D\u6240\u9009\u53C2\u8003\u6A21\u5F0F\u6700\u591A\u63A5\u53D7 " + videoLimit + " \u4E2A\u53C2\u8003\u89C6\u9891\uFF0C\u5F53\u524D\u63D0\u4F9B\u4E86 " + videos.length + " \u4E2A\uFF1B\u8BF7\u8C03\u6574\u8F93\u5165\u6216\u91CD\u65B0\u9009\u62E9\u6A21\u5F0F\u3002" : "\u5F53\u524D\u6240\u9009\u53C2\u8003\u6A21\u5F0F\u4E0D\u652F\u6301\u53C2\u8003\u89C6\u9891\uFF1B\u8BF7\u6539\u7528\u652F\u6301\u89C6\u9891\u53C2\u8003\u7684\u6A21\u5F0F\u6216\u79FB\u9664\u89C6\u9891\u5F15\u7528\u3002");
    }
    if (audioLimit !== null && audios.length > audioLimit) {
      throw new Error(audioLimit ? "\u5F53\u524D\u6240\u9009\u53C2\u8003\u6A21\u5F0F\u6700\u591A\u63A5\u53D7 " + audioLimit + " \u6BB5\u53C2\u8003\u97F3\u9891\uFF0C\u5F53\u524D\u63D0\u4F9B\u4E86 " + audios.length + " \u6BB5\uFF1B\u8BF7\u8C03\u6574\u8F93\u5165\u6216\u91CD\u65B0\u9009\u62E9\u6A21\u5F0F\u3002" : "\u5F53\u524D\u6240\u9009\u53C2\u8003\u6A21\u5F0F\u4E0D\u652F\u6301\u53C2\u8003\u97F3\u9891\uFF1B\u8BF7\u6539\u7528\u652F\u6301\u97F3\u9891\u53C2\u8003\u7684\u6A21\u5F0F\u6216\u79FB\u9664\u97F3\u9891\u5F15\u7528\u3002");
    }
    if (images.length > maxImages) throw new Error("Tela Ref2VA \u53C2\u8003\u4E3B\u4F53\u6A21\u5F0F\u6700\u591A\u63A5\u53D7 " + maxImages + " \u5F20\u53C2\u8003\u56FE\u7247\uFF0C\u5F53\u524D\u63D0\u4F9B\u4E86 " + images.length + " \u5F20\u3002");
    if (videos.length > maxVideos) {
      throw new Error(maxVideos
        ? "Tela \u914D\u65B9\u300C" + spec.label + "\u300D\u6700\u591A\u63A5\u53D7 " + maxVideos + " \u4E2A\u53C2\u8003\u89C6\u9891\uFF0C\u5F53\u524D\u63D0\u4F9B\u4E86 " + videos.length + " \u4E2A\u3002"
        : "Tela \u914D\u65B9\u300C" + spec.label + "\u300D\u53EA\u652F\u6301\u53C2\u8003\u56FE\u7247\uFF0C\u4E0D\u652F\u6301\u53C2\u8003\u89C6\u9891\uFF1B\u8BF7\u6539\u7528\u652F\u6301\u89C6\u9891\u53C2\u8003\u7684\u914D\u65B9\u6216\u79FB\u9664\u89C6\u9891\u5F15\u7528\u3002");
    }
    if (audios.length > maxAudios) {
      throw new Error(maxAudios
        ? "Tela \u914D\u65B9\u300C" + spec.label + "\u300D\u6700\u591A\u63A5\u53D7 " + maxAudios + " \u6BB5\u53C2\u8003\u97F3\u9891\uFF0C\u5F53\u524D\u63D0\u4F9B\u4E86 " + audios.length + " \u6BB5\u3002"
        : "Tela \u914D\u65B9\u300C" + spec.label + "\u300D\u53EA\u652F\u6301\u53C2\u8003\u56FE\u7247\uFF0C\u4E0D\u652F\u6301\u53C2\u8003\u97F3\u9891\uFF1B\u8BF7\u6539\u7528\u652F\u6301\u97F3\u9891\u53C2\u8003\u7684\u914D\u65B9\u6216\u79FB\u9664\u97F3\u9891\u5F15\u7528\u3002");
    }
    if (hasFirst || hasLast) throw new Error("\u53C2\u8003\u4E3B\u4F53\u6A21\u5F0F\u4E0D\u4F7F\u7528\u9996\u5E27\u6216\u5C3E\u5E27\uFF1B\u8BF7\u628A\u56FE\u7247\u4F5C\u4E3A\u53C2\u8003\u7D20\u6750\u8FDE\u63A5\u3002");
    if (/\\{\\{\\s*ref\\s+\\d+\\s*\\}\\}/.test(prompt)) {
      throw new Error("Tela \u63D0\u793A\u8BCD\u4E0D\u4F7F\u7528 Toonflow \u7684 {{ref N}} \u6807\u8BB0\u3002\u8BF7\u5728\u63D0\u793A\u8BCD\u4E2D\u7528 <Picture N>\u3001<Video N>\u3001<Audio N> \u6307\u4EE3\u53C2\u8003\u7D20\u6750\uFF08\u6309\u8FDE\u63A5\u987A\u5E8F\u7F16\u53F7\uFF09\uFF0C\u5E76\u8BF4\u660E\u5404\u53C2\u8003\u9501\u5B9A\u7684\u4E3B\u4F53\u3001\u5916\u89C2\u3001\u52A8\u4F5C\u6216\u97F3\u8272\u3002");
    }
  } else {
    let mode = request.mode;
    if (mode === undefined || mode === null) mode = hasFirst || hasLast ? "endFrameOptional" : "text";
    if (mode !== "text" && mode !== "endFrameOptional" && mode !== "startFrameOptional") {
      throw new Error("\u5F53\u524D FL2VA \u6A21\u578B\u53EA\u652F\u6301\u6587\u751F\u89C6\u9891\u3001\u9996\u5E27\u5FC5\u586B/\u5C3E\u5E27\u53EF\u9009\u3001\u9996\u5E27\u53EF\u9009/\u5C3E\u5E27\u5FC5\u586B\uFF1B\u4E0D\u652F\u6301\u53C2\u8003\u56FE\u7247\u3001\u53C2\u8003\u89C6\u9891\u6216\u53C2\u8003\u97F3\u9891\u3002\u5982\u9700\u9501\u5B9A\u53C2\u8003\u4E3B\u4F53\uFF0C\u8BF7\u6539\u9009 Ref2VA \u6A21\u578B\u3002");
    }
    const unexpectedReferences = [];
    if (images.length) unexpectedReferences.push("\u53C2\u8003\u56FE\u7247");
    if (videos.length) unexpectedReferences.push("\u53C2\u8003\u89C6\u9891");
    if (audios.length) unexpectedReferences.push("\u53C2\u8003\u97F3\u9891");
    if (unexpectedReferences.length) {
      throw new Error("\u5F53\u524D FL2VA \u6A21\u578B\u4E0D\u652F\u6301" + unexpectedReferences.join("\u3001") + "\u3002\u9996\u5E27/\u5C3E\u5E27\u8BF7\u7528\u5BF9\u5E94\u7684\u89C6\u9891\u6A21\u5F0F\u5E76\u63D0\u4EA4\u5355\u5F20\u56FE\u7247\uFF1B\u5982\u9700\u53C2\u8003\u4E3B\u4F53\uFF0C\u8BF7\u6539\u9009 Ref2VA \u6A21\u578B\u3002");
    }
    if (mode === "text" && (hasFirst || hasLast)) {
      throw new Error("\u6587\u751F\u89C6\u9891\u6A21\u5F0F\u4E0D\u63A5\u53D7\u9996\u5E27\u6216\u5C3E\u5E27\u56FE\u7247\uFF1B\u8BF7\u5207\u6362\u5230\u5E26\u9996\u5C3E\u5E27\u7684\u6A21\u5F0F\u3002");
    }
    if (mode !== "text" && !hasFirst && !hasLast) {
      throw new Error("\u8FD9\u4E2A\u6A21\u5F0F\u81F3\u5C11\u9700\u8981\u4E00\u5F20\u9996\u5E27\u6216\u5C3E\u5E27\u56FE\u7247\u3002");
    }
  }
  if (request.generateAudio === false) {
    throw new Error("\u672C\u5730 Tela H3 \u6210\u7247\u56FA\u5B9A\u5305\u542B\u539F\u751F\u97F3\u9891\uFF0C\u4E0D\u80FD\u5173\u95ED\u97F3\u9891\u3002");
  }
  if (request.watermark === true) throw new Error("\u672C\u5730 Tela H3 \u6CA1\u6709\u6C34\u5370\u9009\u9879\u3002");
  if (request.watermark !== undefined && request.watermark !== false) throw new Error("\u4E0D\u652F\u6301\u6C34\u5370\u53C2\u6570\u3002");
  if (isRecord(request.other) && Object.keys(request.other).length) {
    throw new Error("\u5F53\u524D\u6A21\u578B\u6CA1\u6709\u5F00\u653E\u989D\u5916\u53C2\u6570\uFF08other\uFF09\u3002");
  }

  const duration = request.duration === undefined
    ? (spec.durations.includes(5) ? 5 : spec.durations[0])
    : request.duration;
  if (typeof duration !== "number" || !Number.isInteger(duration) || duration < 4 || duration > 15) {
    throw new Error("\u89C6\u9891\u65F6\u957F\u53EA\u652F\u6301 4\u201315 \u79D2\u7684\u6574\u6570\u3002");
  }
  if (!spec.durations.includes(duration)) {
    throw new Error("Tela \u914D\u65B9\u300C" + spec.label + "\u300D\u7684\u89C6\u9891\u65F6\u957F\u53EA\u652F\u6301 " + spec.durations.join("\u3001") + " \u79D2\u3002");
  }
  const resolution = request.resolution === undefined
    ? (spec.resolutions.includes("480p") ? "480p" : spec.resolutions[0])
    : typeof request.resolution === "string" ? request.resolution.trim().toLowerCase() : request.resolution;
  if (resolution !== "480p" && resolution !== "768p") throw new Error("\u6E05\u6670\u5EA6\u53EA\u652F\u6301 480p \u6216 768p\u3002");
  if (!spec.resolutions.includes(resolution)) {
    throw new Error("Tela \u914D\u65B9\u300C" + spec.label + "\u300D\u7684\u6E05\u6670\u5EA6\u53EA\u652F\u6301 " + spec.resolutions.join("\u3001") + "\u3002");
  }
  const ratio = request.ratio === undefined
    ? (spec.ratios.includes("16:9") ? "16:9" : spec.ratios[0])
    : typeof request.ratio === "string" ? request.ratio.trim() : request.ratio;
  if (!spec.ratios.includes(ratio)) throw new Error("\u753B\u9762\u6BD4\u4F8B\u53EA\u652F\u6301 " + spec.ratios.join("\u3001") + "\u3002");

  const [width, height] = DIMENSIONS[resolution][ratio];
  return {
    prompt, duration, resolution, ratio, width, height, spec,
    referenceImages: spec.reference ? images : [],
    referenceVideos: spec.reference ? videos : [],
    referenceAudios: spec.reference ? audios : [],
    firstFrame: !spec.reference && hasFirst ? request.firstFrame : undefined,
    lastFrame: !spec.reference && hasLast ? request.lastFrame : undefined,
  };
}

function decodeBase64(value) {
  let text = value;
  if (text.startsWith("data:")) {
    const comma = text.indexOf(",");
    if (comma < 0) throw new Error("\u5A92\u4F53\u7684 data URL \u7F3A\u5C11\u6709\u6548\u5185\u5BB9\u3002");
    text = text.slice(comma + 1);
  }
  text = text.replace(/\\s+/g, "");
  if (!text || !/^[a-zA-Z0-9+/]+={0,2}$/.test(text) || text.length % 4 === 1) throw new Error("\u5A92\u4F53\u7684 Base64 \u5185\u5BB9\u65E0\u6548\u3002");
  let binary;
  try {
    binary = atob(text);
  } catch {
    throw new Error("\u5A92\u4F53\u7684 Base64 \u5185\u5BB9\u65E0\u6CD5\u89E3\u7801\u3002");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function detectImageFormat(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return { extension: "png", mime: "image/png" };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { extension: "jpeg", mime: "image/jpeg" };
  }
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { extension: "webp", mime: "image/webp" };
  }
  return null;
}

function detectVideoFormat(bytes) {
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return { extension: "mp4", mime: "video/mp4" };
  }
  return null;
}

function detectAudioFormat(bytes) {
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45) {
    return { extension: "wav", mime: "audio/wav" };
  }
  if (bytes.length >= 4 && bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) {
    return { extension: "flac", mime: "audio/flac" };
  }
  if (bytes.length >= 4 && bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
    return { extension: "ogg", mime: "audio/ogg" };
  }
  if (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return { extension: "mp3", mime: "audio/mpeg" };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x06) !== 0) {
    return { extension: "mp3", mime: "audio/mpeg" };
  }
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return { extension: "m4a", mime: "audio/mp4" };
  }
  return null;
}

const MEDIA_RULES = {
  image: { noun: "\u56FE\u7247", maxBytes: 32 * 1024 * 1024, limit: "32MB", accepted: "PNG\u3001JPEG \u6216 WebP", detect: detectImageFormat },
  video: { noun: "\u89C6\u9891", maxBytes: 64 * 1024 * 1024, limit: "64MB", accepted: "MP4", detect: detectVideoFormat },
  audio: { noun: "\u97F3\u9891", maxBytes: 32 * 1024 * 1024, limit: "32MB", accepted: "WAV\u3001MP3\u3001FLAC\u3001OGG \u6216 M4A", detect: detectAudioFormat },
};

async function readInputMediaBytes(input, label, signal, context, mediaType = "image") {
  const rule = MEDIA_RULES[mediaType];
  const noun = rule.noun;
  if (!input || typeof input !== "object") throw new Error(label + "\u5185\u5BB9\u65E0\u6548\u3002");
  let bytes;
  if (input.type === "url") {
    if (typeof input.url !== "string" || !/^https?:\\/\\//i.test(input.url)) throw new Error(label + "\u5730\u5740\u5FC5\u987B\u662F HTTP \u6216 HTTPS \u5730\u5740\u3002");
    let response;
    try {
      response = await context.tool.fetch(input.url, { method: "GET", signal, redirect: "follow" });
    } catch (error) {
      if (signal.aborted) throw signal.reason ?? error;
      throw new Error("\u8BFB\u53D6" + label + "\u5931\u8D25\uFF1A\u65E0\u6CD5\u4E0B\u8F7D" + noun + "\u5730\u5740\u3002");
    }
    if (!response.ok) throw new Error("\u8BFB\u53D6" + label + "\u5931\u8D25\uFF08HTTP " + response.status + "\uFF09\u3002");
    try {
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      if (signal.aborted) throw signal.reason ?? error;
      throw new Error("\u8BFB\u53D6" + label + "\u5931\u8D25\uFF1A" + noun + "\u4E0B\u8F7D\u4E2D\u65AD\u3002");
    }
  } else if (input.type === "base64") {
    if (typeof input.data !== "string") throw new Error(label + "\u7684 Base64 \u5185\u5BB9\u65E0\u6548\u3002");
    bytes = decodeBase64(input.data);
  } else if (input.type === "binary") {
    const raw = input.data;
    if (raw instanceof Uint8Array) bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    else if (ArrayBuffer.isView(raw)) bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    else if (raw instanceof ArrayBuffer) bytes = new Uint8Array(raw);
    else throw new Error(label + "\u7684\u4E8C\u8FDB\u5236\u5185\u5BB9\u65E0\u6548\u3002");
  } else {
    throw new Error(label + "\u7684\u7C7B\u578B\u4E0D\u53D7\u652F\u6301\uFF0C\u8BF7\u4F7F\u7528 url\u3001base64 \u6216 binary \u5F62\u5F0F\u7684 " + rule.accepted + "\u3002");
  }
  if (bytes.length > rule.maxBytes) throw new Error(label + "\u8D85\u8FC7 " + rule.limit + "\uFF0C\u8BF7\u5148\u538B\u7F29\u6216\u7F29\u5C0F\u5A92\u4F53\u3002");
  const format = rule.detect(bytes);
  if (!format) throw new Error(label + "\u7684\u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF0C\u8BF7\u4F7F\u7528 " + rule.accepted + "\u3002");
  return { bytes, format };
}

function toDataUri(media) {
  return "data:" + media.format.mime + ";base64," + Buffer.from(media.bytes).toString("base64");
}

async function responseMessage(response) {
  try {
    const text = await response.text();
    if (!text) return "";
    try {
      const body = JSON.parse(text);
      const message = body?.error?.message ?? body?.message ?? body?.error;
      return typeof message === "string" ? message.slice(0, 1200) : text.slice(0, 1200);
    } catch {
      return text.slice(0, 1200);
    }
  } catch {
    return "";
  }
}

async function cancelTelaJob(context, jobId) {
  try {
    await context.tool.fetch(TELA_BASE_URL + "/v1/tasks/" + encodeURIComponent(jobId), {
      method: "DELETE",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // \u53D6\u6D88\u5931\u8D25\u4E0D\u8986\u76D6\u771F\u6B63\u7684\u4E2D\u65AD/\u8D85\u65F6\u539F\u56E0\uFF1B\u7528\u6237\u53EF\u5728 Tela \u670D\u52A1\u4E2D\u67E5\u770B\u3002
  }
}

function mediaTaskFailed(message) {
  return Object.assign(new Error(message), { code: "MEDIA_TASK_FAILED" });
}

export default {
  id: "telaLocalH3",
  label: "\u672C\u5730 Tela \xB7 MiniMax H3\uFF08Turbo8 / Ref2VA / V3\uFF09",
  version: "1.4.0-dev.3",
  readme: "## \u672C\u5730 Tela \xB7 MiniMax H3\uFF08Turbo8 / Ref2VA / Singularity V3\uFF09\\n\\n\u7528\u8FD9\u53F0\u7535\u8111\u4E0A\u7684 Tela v0.6.1 \u63A8\u7406\u5F15\u64CE\u751F\u6210**\u5E26\u539F\u751F\u97F3\u9891**\u7684\u89C6\u9891\u3002\u53EA\u628A\u63D0\u793A\u8BCD\u3001\u53C2\u8003\u56FE\u7247\u3001\u53C2\u8003\u89C6\u9891\u6216\u53C2\u8003\u97F3\u9891\u53D1\u7ED9 \`127.0.0.1\` \u4E0A\u7684 Tela HTTP \u670D\u52A1\uFF1B\u9700\u8981\u5148\u7531 \`telaForToonflow\` \u5DE5\u5177\u63D2\u4EF6\u6267\u884C \`telaStart\`\u3002\u539F\u6709 ComfyUI \u4F9B\u5E94\u5546\u4E0D\u53D7\u5F71\u54CD\u3002\\n\\n### \u4E09\u4E2A\u6A21\u578B\\n\\n| \u6A21\u578B | \u7528\u9014 | \u8F93\u5165 |\\n| --- | --- | --- |\\n| **MiniMax H3 Turbo8\uFF08\u5E26\u539F\u751F\u97F3\u9891\uFF09** | \u6587\u5B57\u751F\u89C6\u9891\u3001\u9996\u5E27/\u5C3E\u5E27\u751F\u89C6\u9891\uFF1BFL2VA INT8 + 8 \u6B65 FL2V Turbo LoRA\uFF08Euler\uFF09 | \u6587\u5B57\u3001\u9996\u5E27\u3001\u5C3E\u5E27 |\\n| **MiniMax H3 Ref2VA Pika6\uFF08\u53C2\u8003\u4E3B\u4F53 \xB7 \u539F\u751F\u97F3\u9891\uFF09** | \u9501\u5B9A\u53C2\u8003\u4E3B\u4F53\uFF1BRef2VA INT8 + Pika flex LoRA\uFF08LCM 6 \u6B65\uFF09\uFF0C\u53EF\u63A5\u53D7\u53C2\u8003\u52A8\u4F5C\u89C6\u9891\u4E0E\u72EC\u7ACB\u97F3\u9891\u53C2\u8003 | 1\u201316 \u5F20\u53C2\u8003\u56FE\u7247\uFF1B\u53EF\u53E6\u63A5 1 \u4E2A MP4 \u53C2\u8003\u89C6\u9891\u548C/\u6216 1 \u6BB5\u53C2\u8003\u97F3\u9891 |\\n| **MiniMax H3 Ref2VA Singularity V3\uFF08\u53C2\u8003\u4E3B\u4F53 \xB7 \u539F\u751F\u97F3\u9891\uFF09** | \u72EC\u7ACB\u53EF\u9009\u7684\u539F\u751F\u5E95\u5EA7\uFF0C\u66F4\u91CD\u89C6\u4E3B\u4F53\u7EC6\u8282\u4E0E\u52A8\u4F5C\uFF1B\u65E0 LoRA\uFF0CEuler 25 \u6B65\uFF0C\u751F\u6210\u6BD4 Pika6 \u6162 | 1\u201316 \u5F20\u53C2\u8003\u56FE\u7247\uFF08\u6309\u8FDE\u63A5\u987A\u5E8F\uFF09 |\\n\\n\u4E09\u8005\u90FD\u80FD\u9009\u62E9 480p / 768p\u300116:9 / 9:16 / 1:1 / 4:3 / 3:4\u30014\u201315 \u79D2\uFF0C\u5E76\u56FA\u5B9A\u751F\u6210\u539F\u751F\u97F3\u9891\uFF08\u4E0D\u80FD\u5173\u95ED\uFF09\u3002Tela \u4F1A\u628A\u6240\u9009\u65F6\u957F\u6362\u7B97\u6210 17 \u7684\u500D\u6570\u52A0 5 \u7684\u6700\u8FD1\u53EF\u7528\u5E27\u6570\uFF0824 fps\uFF09\uFF0C\u6240\u4EE5\u6210\u7247\u5B9E\u9645\u65F6\u957F\u53EF\u80FD\u4E0E\u8F93\u5165\u79D2\u6570\u7565\u6709\u5DEE\u5F02\u3002\\n\\n### Ref2VA \u600E\u4E48\u7528\uFF08\u91CD\u8981\uFF09\\n\\n1. \u5728\u89C6\u9891\u8282\u70B9\u7684\u6A21\u578B\u91CC\u9009 **MiniMax H3 Ref2VA Pika6** \u6216\u72EC\u7ACB\u53EF\u9009\u7684 **MiniMax H3 Ref2VA Singularity V3**\u3002\u4E24\u8005\u90FD\u81F3\u5C11\u8FDE\u63A5 1 \u5F20\u53C2\u8003\u56FE\u7247\uFF0C\u4E0D\u8981\u9009\u9996\u5E27\u6216\u5C3E\u5E27\u6A21\u5F0F\u3002**Pika6** \u53EF\u5728\u53C2\u8003\u56FE\u7247\u4E4B\u5916\u518D\u8FDE\u63A5 1 \u4E2A\u53C2\u8003\u89C6\u9891\u30011 \u6BB5\u53C2\u8003\u97F3\u9891\u6216\u4E24\u8005\u540C\u65F6\uFF1B\u53EA\u8FDE\u56FE\u7247\u65F6\u4FDD\u6301\u751F\u6210\u65B0\u97F3\u8F68\u3002\u53EA\u63D0\u4F9B\u53C2\u8003\u89C6\u9891\u65F6\u4FDD\u7559\u89C6\u9891\u539F\u58F0\uFF1B\u63D0\u4F9B\u72EC\u7ACB\u97F3\u9891\u53C2\u8003\u65F6\u751F\u6210\u65B0\u97F3\u8F68\uFF0C\u5176\u58F0\u5B66\u7279\u5F81\u53EF\u4F5C\u4E3A\u98CE\u683C\u63D0\u793A\uFF0C\u4F46\u4E0D\u4FDD\u8BC1\u514B\u9686\u8EAB\u4EFD\u6216\u53F0\u8BCD\u5185\u5BB9\u3002**V3** \u53EA\u63A5\u53D7\u53C2\u8003\u56FE\u7247\uFF0C\u4E0D\u8981\u7ED9\u5B83\u8FDE\u63A5\u89C6\u9891\u6216\u97F3\u9891\u3002\\n2. \u628A\u89D2\u8272\u8BBE\u5B9A\u56FE\u3001\u573A\u666F\u56FE\u6216\u9053\u5177\u56FE\u63A5\u5230\u89C6\u9891\u8282\u70B9\u7684**\u53C2\u8003\u56FE\u7247**\u8F93\u5165\uFF1B\u540C\u4E00\u8282\u70B9\u7684\u8FDE\u63A5\u987A\u5E8F\u5C31\u662F\u53C2\u8003\u7F16\u53F7\uFF1A\u7B2C 1 \u5F20\u662F \`<Picture 1>\`\uFF0C\u7B2C 2 \u5F20\u662F \`<Picture 2>\`\u2026\u2026\u6700\u591A 16 \u5F20\u3002\u89D2\u8272\u56FE\u5EFA\u8BAE\u7528\u6E05\u6670\u7684\u6B63\u9762/\u591A\u89D2\u5EA6\u8BBE\u5B9A\u56FE\u3002\\n3. \u5728\u63D0\u793A\u8BCD\u4E2D**\u76F4\u63A5\u5199 \`<Picture 1>\` \u7B49\u6807\u8BB0**\uFF0C\u8BF4\u660E\u6BCF\u5F20\u56FE\u9501\u5B9A\u4EC0\u4E48\u3002Tela \u4E0D\u4F1A\u8BC6\u522B Toonflow \u7684 \`{{ref N}}\` \u6807\u8BB0\uFF0C\u8FD9\u4E2A\u9002\u914D\u4E5F\u4E0D\u4F1A\u81EA\u52A8\u66FF\u6362\u5B83\u2014\u2014\u5199\u4E86\u4F1A\u88AB\u76F4\u63A5\u62A5\u9519\u63D0\u793A\u3002\u8282\u70B9\u53EF\u80FD\u628A\u5B57\u7B26\u4E32\u53C2\u8003\u9644\u5728\u63D0\u793A\u8BCD\u672B\u5C3E\uFF0C\u8BF7\u4EE5 \`<Picture N>\` \u4E3A\u51C6\u3002\\n4. \u63A8\u8350\u5B8C\u6574\u516D\u6BB5\u5F0F\u63D0\u793A\u8BCD\uFF08\`subject_definitions\`\u3001\`summary\`\u3001\`retention_analysis\`\u3001\`detailed_description\`\u3001\`overall_soundscape\`\u3001\`non_diegetic_music\`\uFF09\u3002\u65E0\u5BFC\u6F14\u97F3\u9891\u8F93\u5165\u65F6\u7528 \`[reference generation]\`\uFF1B\u8981\u89D2\u8272\u8BF4\u8BDD\uFF0C\u53EF\u5728 \`detailed_description\` \u5199 \`(S1)\` \u4E0E \`<d>[English] ...</d>\`\u3002\u4E0B\u9762\u7684\u9AA8\u67B6\u6309\u5B9E\u9645\u53C2\u8003\u66FF\u6362\u5C16\u62EC\u53F7\u5185\u5BB9\uFF1A\\n\\n\`\`\`text\\nsubject_definitions:\\n<Subject 1>: The <\u89D2\u8272/\u4E3B\u4F53> from <Picture 1>, with <\u53EA\u63CF\u8FF0\u9700\u8981\u9501\u5B9A\u7684\u5916\u89C2>\u3002\\n<Subject 2>: <\u8981\u4FDD\u7559\u7684\u573A\u666F\u3001\u9053\u5177\u6216\u5C5E\u6027> from <Picture 2>.\\n\\nsummary:\\n[reference generation] A <shot size> shot of <Subject 1> <doing what>, <where, when, lighting>.\\n\\nretention_analysis:\\n<Subject 1>: fully_preserved from <Picture 1>.\\n<Subject 2>: partially_preserved from <Picture 2>.\\n\\ndetailed_description:\\n[Shot 1] <camera, composition, action, environment>. (S1) <dialogue if any> <d>[English] <spoken line></d>\\n\\noverall_soundscape:\\n<ambient sound and diegetic action sounds>.\\n\\nnon_diegetic_music:\\n<music or N/A>.\\n\`\`\`\\n\\n\u6BCF\u4E2A\u53C2\u8003\u90FD\u5E94\u5728 \`subject_definitions\` \u4E2D\u70B9\u540D\uFF1B\u53EA\u501F\u98CE\u683C\u3001\u5149\u5F71\u6216\u5C40\u90E8\u7279\u5F81\u65F6\u6539\u7528 \`partially_preserved\` / \`attribute_transfer\`\uFF0C\u4E0D\u8981\u4E00\u5F8B\u5199 \`fully_preserved\`\u3002\u53C2\u8003\u56FE\u4F1A\u5148\u7F29\u5230\u6700\u957F\u8FB9\u7EA6 0.92 \u767E\u4E07\u50CF\u7D20\uFF08\u53EA\u7F29\u5C0F\u4E0D\u653E\u5927\uFF09\u518D\u9001\u7ED9\u6A21\u578B\u3002\u53C2\u8003\u8D8A\u591A\u3001\u53C2\u8003\u56FE\u8D8A\u5927\u901A\u5E38\u8D8A\u6162\uFF1B16 GB \u663E\u5B58\u5EFA\u8BAE\u5148\u7528 1\u20133 \u5F20\u5173\u952E\u53C2\u8003\u3001480p \u6216 768p \u505A\u6D4B\u8BD5\u3002\\n\\n### \u753B\u9762\u5C3A\u5BF8\\n\\n| \u6863\u4F4D | 16:9 | 9:16 | 1:1 | 4:3 | 3:4 |\\n| --- | --- | --- | --- | --- | --- |\\n| 480p | 864\xD7480 | 480\xD7864 | 480\xD7480 | 640\xD7480 | 480\xD7640 |\\n| 768p | 1376\xD7768 | 768\xD71376 | 768\xD7768 | 1024\xD7768 | 768\xD71024 |\\n\\n### RTX 5060 Ti 16GB \u672C\u673A\u53C2\u8003\u6570\u636E\\n\\n- **FL2VA Turbo8**\uFF1A768p\u30015 \u79D2\u3001124 \u5E27\u3002Tela CLI \u51B7\u542F\u52A8\u7EA6 204 \u79D2\uFF1B\u7ECF Toonflow \u8C03\u7528\uFF08\u670D\u52A1\u5DF2\u9884\u52A0\u8F7D\u3001\u63D0\u793A\u8BCD\u547D\u4E2D\u524D\u7F00\u7F13\u5B58\uFF09Tela \u8BB0\u5F55 157.3 \u79D2\uFF0C\u663E\u5B58\u5CF0\u503C\u7EA6 13.57 GiB\u3002\u6B64\u524D\u5728 Toonflow \u7ECF ComfyUI + 8 \u6B65 Turbo \u7684\u540C\u89C4\u683C\u751F\u6210\u7EA6 528.5 \u79D2\u3002\\n- **Ref2VA Pika6**\uFF1A480p\u300116:9\u30014 \u79D2\u3001\u4E24\u5F20\u53C2\u8003\u56FE\uFF0C\u6210\u7247 864\xD7480\u300124 fps\u3001107 \u5E27\u30014.458 \u79D2\uFF1B\u5B98\u65B9 CLI 65.1 \u79D2\uFF0C\u51B7\u52A0\u8F7D 8.7 \u79D2\uFF0C\u65B0\u63D0\u793A\u8BCD\u6587\u672C\u7F16\u7801\u7EA6 6 \u79D2\uFF0C\u65E5\u5FD7\u663E\u5B58\u5CF0\u503C 13.43 GiB\u3002INT8 \u5E95\u5EA7\u914D\u5408 Pika LoRA \`:1.0:fold\`\u3001LCM\u3001CFG 1.0\u30016 \u6B65\u3001shift 12/3 \u548C\u4E03\u70B9 knots\u3002\u7B2C\u4E00\u6B21 57.0 \u79D2\u662F\u76F8\u540C\u63D0\u793A\u8BCD\u547D\u4E2D\u7F13\u5B58\uFF0C\u4E0D\u4EE3\u8868\u6BCF\u6761\u90FD\u8FD9\u4E48\u5FEB\u3002\\n\\n\u6BCF\u6B21\u8BF7\u6C42\u90FD\u4F1A\u663E\u5F0F\u6307\u5B9A\u6A21\u578B\u3001LoRA\uFF08\u5148\u6E05\u7A7A\u65E7 LoRA\uFF0C\u518D\u6302\u5F53\u524D\u6A21\u578B\u7684 Turbo8 \u6216 Pika6\uFF1BSingularity V3 \u663E\u5F0F\u4E0D\u6302 LoRA\uFF09\u3001\u91C7\u6837\u5668\u3001\u6B65\u6570\u3001CFG\u3001shift\uFF0C\u5E76\u5728\u65E7\u914D\u65B9\u9700\u8981\u65F6\u4F20\u5165 knots\uFF0C\u6240\u4EE5\u540C\u4E00\u4E2A Tela \u670D\u52A1\u91CC\u53EF\u4EE5\u5728\u4E09\u4E2A\u6A21\u578B\u95F4\u5207\u6362\uFF1B\u9996\u6B21\u5207\u5230\u67D0\u4E2A\u6A21\u578B\u6216\u9996\u6B21\u751F\u6210\u957F\u89C6\u9891\u4F1A\u5305\u542B\u52A0\u8F7D/\u7F16\u8BD1\u65F6\u95F4\u3002\u4EE5\u4E0A\u662F\u65E7\u6A21\u578B\u7684\u5355\u6761\u5B9E\u6D4B\uFF0C\u4E0D\u662F\u5BF9\u6240\u6709\u63D0\u793A\u8BCD\u6216 V3 \u7684\u6027\u80FD\u627F\u8BFA\u3002Singularity V3 \u9700\u5728 Tela \u6A21\u578B\u4E2D\u5FC3\u5355\u72EC\u4E0B\u8F7D\u5E76\u6821\u9A8C\uFF1B\u4E0D\u4E0B\u8F7D\u5B83\u4E0D\u5F71\u54CD Turbo8 \u4E0E Pika6\u3002\\n\\n### \u8FB9\u754C\\n\\n- Ref2VA \u81F3\u5C11\u9700\u8981 1 \u5F20\u53C2\u8003\u56FE\u7247\u3002**Pika6** \u652F\u6301\u53C2\u8003\u56FE\u7247\uFF0C\u4EE5\u53CA\u53EF\u9009\u7684 1 \u4E2A MP4 \u53C2\u8003\u89C6\u9891\u548C/\u6216 1 \u6BB5\u72EC\u7ACB\u53C2\u8003\u97F3\u9891\uFF1B\u4EC5\u6709\u53C2\u8003\u89C6\u9891\u65F6\u4FDD\u7559\u539F\u58F0\uFF0C\u6709\u72EC\u7ACB\u97F3\u9891\u53C2\u8003\u65F6\u751F\u6210\u65B0\u97F3\u8F68\u3002**Singularity V3** \u53EA\u652F\u6301\u53C2\u8003\u56FE\u7247\u3002\u4E24\u8005\u90FD\u4E0D\u652F\u6301\u9996\u5E27\u6216\u5C3E\u5E27\u4E0E\u53C2\u8003\u56FE\u6DF7\u7528\u3001\u6C34\u5370\u63A7\u5236\u3001\u81EA\u5B9A\u4E49\u989D\u5916\u53C2\u6570\u6216\u5206\u6BB5\u591A\u955C\u5934\uFF1B\`generateAudio: false\` \u4F1A\u88AB\u62D2\u7EDD\u3002\u53C2\u8003\u89C6\u9891\u53EA\u4F20\u9012\u52A8\u4F5C\u4E0E\u753B\u9762\u7EBF\u7D22\uFF0C\u4E0D\u4FDD\u8BC1\u9010\u5E27\u590D\u5236\uFF1B\u72EC\u7ACB\u97F3\u9891\u53C2\u8003\u662F\u58F0\u5B66\u98CE\u683C\u63D0\u793A\uFF0C\u4E0D\u4FDD\u8BC1\u514B\u9686\u97F3\u8272\u6216\u9010\u5B57\u590D\u8FF0\u3002\\n- \u8BE5 H3 \u6743\u91CD\u81EA\u5E26\u5408\u6210\u97F3\u9891\u80FD\u529B\uFF1B\u97F3\u9891\u5185\u5BB9\u3001\u65F6\u957F\u4EE5\u6A21\u578B\u5B9E\u9645\u8F93\u51FA\u4E3A\u51C6\u3002\u753B\u9762\u3001\u58F0\u97F3\u4E0E\u8096\u50CF\u6743\u7B49\u8BF7\u9075\u5B88 Tela \u4E0E\u5404\u6A21\u578B\u6743\u91CD\u8BB8\u53EF\u53CA\u5F53\u5730\u6CD5\u89C4\u3002\\n- \u4EFB\u52A1\u6700\u957F\u7B49\u5F85 90 \u5206\u949F\uFF1B\u53D6\u6D88\u6216\u8D85\u65F6\u4F1A\u5C3D\u529B\u5411\u672C\u5730\u517C\u5BB9\u6865\u53D1\u9001 \`DELETE /v1/tasks/{\u4EFB\u52A1}\` \u53D6\u6D88\u3002\u82E5 Tela \u5DF2\u8FDB\u5165\u4E0D\u53EF\u53D6\u6D88\u9636\u6BB5\uFF0C\u670D\u52A1\u4F1A\u8FD4\u56DE\u51B2\u7A81\uFF0C\u9700\u7528 \`telaLogs\` \u67E5\u72B6\u6001\u3002\\n- \u63D0\u793A\u8BCD\u4E0E\u6A21\u578B\u8BF4\u660E\u89C1 Tela \u5B98\u65B9\u6587\u6863\uFF1B\u672C\u4F9B\u5E94\u5546\u4E0D\u81EA\u5E26 Tela \u7A0B\u5E8F\u6216\u6743\u91CD\u3002\\n",
  rules: [],
  models: __PROVIDER_MODELS__,

  async generateVideo(request) {
    const parentSignal = this.signal;
    const signal = parentSignal
      ? AbortSignal.any([AbortSignal.timeout(TASK_TIMEOUT_MS), parentSignal])
      : AbortSignal.timeout(TASK_TIMEOUT_MS);
    let jobId;
    let finished = false;

    try {
      signal.throwIfAborted();
      const plan = validateRequest(request);
      const seed = randomSeed();
      const first = plan.firstFrame ? await readInputMediaBytes(plan.firstFrame, "\u9996\u5E27\u56FE\u7247", signal, this, "image") : null;
      const last = plan.lastFrame ? await readInputMediaBytes(plan.lastFrame, "\u5C3E\u5E27\u56FE\u7247", signal, this, "image") : null;
      const references = [];
      for (let index = 0; index < plan.referenceImages.length; index += 1) {
        references.push(await readInputMediaBytes(plan.referenceImages[index], "\u53C2\u8003\u56FE\u7247 " + (index + 1), signal, this, "image"));
      }
      const referenceVideos = [];
      for (let index = 0; index < plan.referenceVideos.length; index += 1) {
        referenceVideos.push(await readInputMediaBytes(plan.referenceVideos[index], "\u53C2\u8003\u89C6\u9891 " + (index + 1), signal, this, "video"));
      }
      const referenceAudios = [];
      for (let index = 0; index < plan.referenceAudios.length; index += 1) {
        referenceAudios.push(await readInputMediaBytes(plan.referenceAudios[index], "\u53C2\u8003\u97F3\u9891 " + (index + 1), signal, this, "audio"));
      }

      const payload = {
        protocolVersion: 2,
        recipeId: plan.spec.id,
        prompt: plan.prompt,
        seed,
        durationSeconds: plan.duration,
        resolution: plan.resolution,
        aspectRatio: plan.ratio,
        generateAudio: true,
      };
      if (plan.spec.reference) {
        payload.references = references.map(image => ({ data: toDataUri(image) }));
        payload.referenceVideos = referenceVideos.map(video => ({ data: toDataUri(video) }));
        payload.referenceAudios = referenceAudios.map(audio => ({ data: toDataUri(audio) }));
      } else {
        if (first) payload.firstFrame = toDataUri(first);
        if (last) payload.lastFrame = toDataUri(last);
      }

      let response;
      try {
        response = await this.tool.fetch(TELA_BASE_URL + "/v1/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal,
        });
      } catch (error) {
        if (signal.aborted) throw signal.reason ?? error;
        throw new Error("\u65E0\u6CD5\u8FDE\u63A5\u672C\u5730 Tela \u670D\u52A1\uFF08" + TELA_BASE_URL + "\uFF09\u3002\u8BF7\u786E\u8BA4\u5DF2\u542F\u52A8 Tela \u670D\u52A1\uFF1A\u53EF\u5728 Toonflow \u4E2D\u8FD0\u884C telaForToonflow \u7684 telaStatus / telaStart\uFF0C\u6216\u68C0\u67E5\u670D\u52A1\u8BBE\u7F6E\u3002");
      }
      if (!response.ok) {
        const detail = await responseMessage(response);
        throw mediaTaskFailed("Tela \u62D2\u7EDD\u4E86\u89C6\u9891\u751F\u6210\u8BF7\u6C42\uFF08HTTP " + response.status + "\uFF09" + (detail ? "\uFF1A" + detail : "\u3002"));
      }
      let accepted;
      try {
        accepted = await response.json();
      } catch {
        throw mediaTaskFailed("Tela \u63A5\u5355\u54CD\u5E94\u4E0D\u662F\u6709\u6548 JSON\uFF1B\u8BF7\u67E5\u770B Tela \u670D\u52A1\u65E5\u5FD7\u3002");
      }
      if (!accepted || typeof accepted.id !== "string" || !accepted.id) {
        throw mediaTaskFailed("Tela \u63A5\u5355\u54CD\u5E94\u7F3A\u5C11\u4EFB\u52A1 ID\uFF08id\uFF09\uFF1B\u8BF7\u67E5\u770B Tela \u670D\u52A1\u65E5\u5FD7\u3002");
      }
      jobId = accepted.id;

      while (true) {
        signal.throwIfAborted();
        let state;
        try {
          const poll = await this.tool.fetch(TELA_BASE_URL + "/v1/tasks/" + encodeURIComponent(jobId), { method: "GET", signal });
          if (!poll.ok) {
            const detail = await responseMessage(poll);
            if (poll.status >= 500 || poll.status === 408 || poll.status === 429) throw new Error("Tela \u6682\u65F6\u4E0D\u53EF\u7528");
            throw mediaTaskFailed("\u67E5\u8BE2 Tela \u4EFB\u52A1\u5931\u8D25\uFF08HTTP " + poll.status + "\uFF09" + (detail ? "\uFF1A" + detail : "\u3002"));
          }
          state = await poll.json();
        } catch (error) {
          if (signal.aborted || error?.code === "MEDIA_TASK_FAILED") throw error;
          // \u6682\u65F6\u65AD\u7F51\u3001\u8FDB\u7A0B\u5FD9\u6216 5xx\uFF1A\u4FDD\u7559\u4EFB\u52A1 ID\uFF0C\u7EE7\u7EED\u91CD\u8BD5\u76F4\u5230\u5B8C\u6210\u6216\u8D85\u65F6\u3002
        }

        if (state) {
          const status = typeof state.status === "string" ? state.status.toLowerCase() : "";
          if (status === "completed" || status === "succeeded" || status === "success") {
            finished = true;
            return [{
              mediaType: "video",
              type: "url",
              url: TELA_BASE_URL + "/v1/tasks/" + encodeURIComponent(jobId) + "/content",
              mimeType: "video/mp4",
            }];
          }
          if (status === "failed" || status === "cancelled" || status === "canceled") {
            finished = true;
            const message = typeof state.error === "string" ? state.error : state.error?.message ? JSON.stringify(state.error.message) : "Tela \u672A\u63D0\u4F9B\u9519\u8BEF\u8BE6\u60C5";
            throw mediaTaskFailed("Tela \u751F\u6210\u5931\u8D25\uFF08job " + jobId + "\uFF09\uFF1A" + message);
          }
        }
        await waitForPoll(signal);
      }
    } catch (error) {
      if (signal.aborted) {
        if (jobId && !finished) await cancelTelaJob(this, jobId);
        const reason = signal.reason;
        if (parentSignal?.aborted) throw reason ?? error;
        if (reason?.name === "TimeoutError" || error?.name === "TimeoutError") {
          throw new Error("\u7B49\u5F85\u672C\u5730 Tela \u751F\u6210\u8D85\u65F6\uFF0890 \u5206\u949F\uFF0Cjob " + (jobId ?? "\u672A\u77E5") + "\uFF09\u3002\u5DF2\u5C3D\u529B\u8BF7\u6C42\u53D6\u6D88\u8BE5\u4EFB\u52A1\uFF1B\u53EF\u5728 Tela \u670D\u52A1\u6216\u65E5\u5FD7\u4E2D\u786E\u8BA4\u3002");
        }
        throw reason ?? error;
      }
      throw error;
    }
  },
};
`;var X=`// Tela CLI bridge for telaForToonflow. Runs under Toonflow's bundled Bun runtime.
// Tela v0.6.1 serve can fail reference-image jobs in admission::Ledger::refresh;
// this bridge launches the official one-shot CLI for each generation instead.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";

const RECIPE_REGISTRY_DATA = __RECIPE_REGISTRY__;
if (!RECIPE_REGISTRY_DATA || RECIPE_REGISTRY_DATA.schemaVersion !== 1 || !Array.isArray(RECIPE_REGISTRY_DATA.recipes)) {
  console.error("telaCliBridge: invalid embedded recipe registry");
  process.exit(2);
}
const RECIPES = new Map(RECIPE_REGISTRY_DATA.recipes.map(recipe => [recipe.id, recipe]));
const BRIDGE_VERSION = "1.0.0";
const PROTOCOL_VERSION = 2;
const SEAM_SERVICE_VERSION = "1.0.0";
const FPS = 24;
const MAX_IMAGE_BYTES = 32 * 1024 * 1024;
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;
const MAX_AUDIO_BYTES = 32 * 1024 * 1024;
const VRAM_SAMPLE_INTERVAL_MS = 2000;
const DIMENSIONS = {
  "480p": { "16:9": [864, 480], "9:16": [480, 864], "1:1": [480, 480], "4:3": [640, 480], "3:4": [480, 640] },
  "768p": { "16:9": [1376, 768], "9:16": [768, 1376], "1:1": [768, 768], "4:3": [1024, 768], "3:4": [768, 1024] },
};
const TASK_KEYS = new Set(["protocolVersion", "recipeId", "prompt", "seed", "durationSeconds", "resolution", "aspectRatio", "generateAudio", "firstFrame", "lastFrame", "references", "referenceVideos", "referenceAudios"]);
const SEAM_RECIPE_ID = "tela-seam-fl2va-turbo8-v1";
const SEAM_KEYS = new Set(["recipeId", "promptA", "promptB", "seedA", "seedB"]);
const SEAM_RECIPE = {
  id: SEAM_RECIPE_ID,
  checkpoint: "minimax_h3_fl2va_pruned_int8_convrot.safetensors",
  lora: "minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors",
  knots: "1.0,0.976744,0.947368,0.909091,0.857143,0.782609,0.666667,0.461538,0.0",
  framesA: 39,
  framesB: 56,
  fps: FPS,
  size: "864x480",
  maxPromptChars: 4000,
};

const flags = {};
for (let i = 2; i < process.argv.length; i += 2) flags[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
const port = Number(flags.port);
const exe = flags.exe;
const modelsDir = flags.models;
const ffmpegDir = flags.ffmpeg;
const textQuant = flags["text-quant"] || "nvfp4a8";
const spark = flags.spark || "on";
const logFile = flags.log;
const workRoot = flags.work;
if (!port || !exe || !modelsDir || !logFile || !workRoot) {
  console.error("telaCliBridge: missing required arguments");
  process.exit(2);
}
fs.mkdirSync(workRoot, { recursive: true });
fs.mkdirSync(path.dirname(logFile), { recursive: true });

function log(message) {
  try { fs.appendFileSync(logFile, \`[bridge \${new Date().toISOString()}] \${message}\\n\`, "utf8"); } catch {}
}
function sha256(value) { return createHash("sha256").update(value).digest("hex"); }
function iso(ms) { return ms ? new Date(ms).toISOString() : null; }
function sendJson(res, status, body) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": data.length, "Cache-Control": "no-store" });
  res.end(data);
}
function readBody(req, limit = 256 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
      size += chunk.length;
      if (size > limit) { reject(new Error("request body too large")); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
function taskError(message) { const error = new Error(message); error.status = 400; return error; }
function formatDecimal(value) { return Number.isInteger(value) ? value.toFixed(1) : String(value); }
function recipeRevision(recipe) { return sha256(JSON.stringify({ schemaVersion: RECIPE_REGISTRY_DATA.schemaVersion, recipe })); }
function detectImageMime(bytes) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}
function decodeImage(value, label) {
  if (typeof value !== "string") throw taskError(\`\${label} \u5FC5\u987B\u662F\u56FE\u7247 data URI\`);
  const match = /^data:(image\\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw taskError(\`\${label} \u5FC5\u987B\u662F PNG\u3001JPEG \u6216 WebP \u7684 base64 \u56FE\u7247 data URI\`);
  if (match[2].length % 4 !== 0) throw taskError(\`\${label} \u7684 base64 \u7F16\u7801\u957F\u5EA6\u65E0\u6548\`);
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length) throw taskError(\`\${label} \u56FE\u7247\u5185\u5BB9\u4E3A\u7A7A\`);
  if (bytes.length > MAX_IMAGE_BYTES) throw taskError(\`\${label} \u56FE\u7247\u8D85\u8FC7 32MB\`);
  const observed = detectImageMime(bytes);
  if (!observed || observed !== match[1]) throw taskError(\`\${label} \u7684\u58F0\u660E\u7C7B\u578B\u4E0E\u5B9E\u9645\u56FE\u7247\u683C\u5F0F\u4E0D\u4E00\u81F4\`);
  const ext = observed === "image/png" ? ".png" : observed === "image/jpeg" ? ".jpg" : ".webp";
  return { bytes, mime: observed, ext };
}
function decodeVideo(value, label) {
  if (typeof value !== "string") throw taskError(\`\${label} \u5FC5\u987B\u662F\u89C6\u9891 data URI\`);
  const match = /^data:(video\\/mp4);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw taskError(\`\${label} \u5FC5\u987B\u662F MP4 \u7684 base64 \u89C6\u9891 data URI\`);
  if (match[2].length % 4 !== 0) throw taskError(\`\${label} \u7684 base64 \u7F16\u7801\u957F\u5EA6\u65E0\u6548\`);
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length) throw taskError(\`\${label} \u89C6\u9891\u5185\u5BB9\u4E3A\u7A7A\`);
  if (bytes.length > MAX_VIDEO_BYTES) throw taskError(\`\${label} \u89C6\u9891\u8D85\u8FC7 64MB\`);
  if (bytes.length < 12 || bytes.subarray(4, 8).toString("ascii") !== "ftyp") throw taskError(\`\${label} \u4E0D\u662F\u53D7\u652F\u6301\u7684 MP4 \u89C6\u9891\`);
  return { bytes, mime: match[1], ext: ".mp4" };
}
function detectAudioMime(bytes) {
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WAVE") return "audio/wav";
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString("ascii") === "fLaC") return "audio/flac";
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString("ascii") === "OggS") return "audio/ogg";
  if (bytes.length >= 3 && bytes.subarray(0, 3).toString("ascii") === "ID3") return "audio/mpeg";
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x06) !== 0) return "audio/mpeg";
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString("ascii") === "ftyp") return "audio/mp4";
  return null;
}
function decodeAudio(value, label) {
  if (typeof value !== "string") throw taskError(\`\${label} \u5FC5\u987B\u662F\u97F3\u9891 data URI\`);
  const match = /^data:(audio\\/(?:wav|mpeg|flac|ogg|mp4));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw taskError(\`\${label} \u5FC5\u987B\u662F WAV\u3001MP3\u3001FLAC\u3001OGG \u6216 M4A \u7684 base64 \u97F3\u9891 data URI\`);
  if (match[2].length % 4 !== 0) throw taskError(\`\${label} \u7684 base64 \u7F16\u7801\u957F\u5EA6\u65E0\u6548\`);
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length) throw taskError(\`\${label} \u97F3\u9891\u5185\u5BB9\u4E3A\u7A7A\`);
  if (bytes.length > MAX_AUDIO_BYTES) throw taskError(\`\${label} \u97F3\u9891\u8D85\u8FC7 32MB\`);
  const observed = detectAudioMime(bytes);
  if (!observed || observed !== match[1]) throw taskError(\`\${label} \u7684\u58F0\u660E\u7C7B\u578B\u4E0E\u5B9E\u9645\u97F3\u9891\u683C\u5F0F\u4E0D\u4E00\u81F4\`);
  const ext = observed === "audio/wav" ? ".wav" : observed === "audio/mpeg" ? ".mp3" : observed === "audio/flac" ? ".flac" : observed === "audio/ogg" ? ".ogg" : ".m4a";
  return { bytes, mime: observed, ext };
}
function alignedFrameCount(durationSeconds) {
  const rawFrames = Math.ceil(durationSeconds * FPS);
  const k = Math.max(0, Math.ceil((rawFrames - 5) / 17));
  return 17 * k + 5;
}

// Protocol v2 transports typed images, video and audio only when the selected recipe allows them.
function validateTaskRequest(request) {
  if (!request || typeof request !== "object" || Array.isArray(request)) throw taskError("\u4EFB\u52A1\u8BF7\u6C42\u5FC5\u987B\u662F JSON \u5BF9\u8C61");
  const unknown = Object.keys(request).filter(key => !TASK_KEYS.has(key));
  if (unknown.length) throw taskError("\u4EFB\u52A1\u8BF7\u6C42\u5305\u542B\u672A\u58F0\u660E\u5B57\u6BB5\uFF1A" + unknown.join("\u3001"));
  if (request.protocolVersion !== PROTOCOL_VERSION) throw taskError(\`\u4E0D\u652F\u6301\u7684\u534F\u8BAE\u7248\u672C\uFF1B\u5FC5\u987B\u4E3A protocolVersion:\${PROTOCOL_VERSION}\`);
  if (typeof request.recipeId !== "string" || !RECIPES.has(request.recipeId)) throw taskError("\u672A\u77E5\u914D\u65B9 recipeId\uFF1B\u8BF7\u91CD\u65B0\u542F\u52A8\u6216\u66F4\u65B0 telaForToonflow \u4EE5\u5BF9\u9F50\u6865\u4E0E\u4F9B\u5E94\u5546\u7684\u914D\u65B9\u6CE8\u518C\u8868");
  const recipe = RECIPES.get(request.recipeId);
  if (typeof request.prompt !== "string" || !request.prompt.trim()) throw taskError("prompt \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32");
  if (!Number.isSafeInteger(request.seed) || request.seed < 1 || request.seed > Number.MAX_SAFE_INTEGER) throw taskError("seed \u5FC5\u987B\u662F 1 \u5230 2^53-1 \u7684\u6574\u6570");
  if (!Number.isInteger(request.durationSeconds) || !recipe.durations.includes(request.durationSeconds)) throw taskError(\`durationSeconds \u4E0D\u53D7\u914D\u65B9 \${recipe.id} \u652F\u6301\`);
  if (typeof request.resolution !== "string" || !recipe.resolutions.includes(request.resolution)) throw taskError(\`resolution \u4E0D\u53D7\u914D\u65B9 \${recipe.id} \u652F\u6301\`);
  if (typeof request.aspectRatio !== "string" || !recipe.ratios.includes(request.aspectRatio)) throw taskError(\`aspectRatio \u4E0D\u53D7\u914D\u65B9 \${recipe.id} \u652F\u6301\`);
  if (request.generateAudio !== true || recipe.audio !== "generate") throw taskError(\`\u914D\u65B9 \${recipe.id} \u56FA\u5B9A\u751F\u6210\u539F\u751F\u97F3\u9891\uFF0CgenerateAudio \u5FC5\u987B\u4E3A true\`);
  const hasFirst = Object.prototype.hasOwnProperty.call(request, "firstFrame");
  const hasLast = Object.prototype.hasOwnProperty.call(request, "lastFrame");
  const hasRefs = Object.prototype.hasOwnProperty.call(request, "references");
  const hasVideos = Object.prototype.hasOwnProperty.call(request, "referenceVideos");
  const hasAudios = Object.prototype.hasOwnProperty.call(request, "referenceAudios");
  if (recipe.reference) {
    if (hasFirst || hasLast) throw taskError(\`\u914D\u65B9 \${recipe.id} \u4E0D\u63A5\u53D7\u9996\u5E27\u6216\u5C3E\u5E27\`);
    const images = hasRefs ? request.references : [];
    const videos = hasVideos ? request.referenceVideos : [];
    const audios = hasAudios ? request.referenceAudios : [];
    if (!Array.isArray(images)) throw taskError("references \u5FC5\u987B\u662F\u53C2\u8003\u56FE\u7247\u6570\u7EC4");
    if (!Array.isArray(videos)) throw taskError("referenceVideos \u5FC5\u987B\u662F\u53C2\u8003\u89C6\u9891\u6570\u7EC4");
    if (!Array.isArray(audios)) throw taskError("referenceAudios \u5FC5\u987B\u662F\u53C2\u8003\u97F3\u9891\u6570\u7EC4");
    if (!images.length && !videos.length && !audios.length) throw taskError(\`\u914D\u65B9 \${recipe.id} \u81F3\u5C11\u9700\u8981 1 \u4E2A\u53C2\u8003\u7D20\u6750\uFF1A\u56FE\u7247\u3001\u89C6\u9891\u6216\u97F3\u9891\`);
    if (images.length > recipe.maxReferenceImages) throw taskError(\`\u914D\u65B9 \${recipe.id} \u6700\u591A\u63A5\u53D7 \${recipe.maxReferenceImages} \u5F20\u53C2\u8003\u56FE\u7247\`);
    if (videos.length > (recipe.maxReferenceVideos || 0)) {
      throw taskError(recipe.maxReferenceVideos ? \`\u914D\u65B9 \${recipe.id} \u6700\u591A\u63A5\u53D7 \${recipe.maxReferenceVideos} \u4E2A\u53C2\u8003\u89C6\u9891\` : \`\u914D\u65B9 \${recipe.id} \u4E0D\u63A5\u53D7\u53C2\u8003\u89C6\u9891\`);
    }
    if (audios.length > (recipe.maxReferenceAudios || 0)) {
      throw taskError(recipe.maxReferenceAudios ? \`\u914D\u65B9 \${recipe.id} \u6700\u591A\u63A5\u53D7 \${recipe.maxReferenceAudios} \u6BB5\u53C2\u8003\u97F3\u9891\` : \`\u914D\u65B9 \${recipe.id} \u4E0D\u63A5\u53D7\u53C2\u8003\u97F3\u9891\`);
    }
    for (const [index, reference] of images.entries()) {
      if (!reference || typeof reference !== "object" || Array.isArray(reference)) throw taskError(\`\u53C2\u8003\u56FE\u7247 \${index + 1} \u5185\u5BB9\u65E0\u6548\`);
      const extra = Object.keys(reference).filter(key => key !== "data");
      if (extra.length) throw taskError(\`\u53C2\u8003\u56FE\u7247 \${index + 1} \u5305\u542B\u672A\u58F0\u660E\u5B57\u6BB5\uFF1A\${extra.join("\u3001")}\`);
      decodeImage(reference.data, \`\u53C2\u8003\u56FE\u7247 \${index + 1}\`);
    }
    for (const [index, reference] of videos.entries()) {
      if (!reference || typeof reference !== "object" || Array.isArray(reference)) throw taskError(\`\u53C2\u8003\u89C6\u9891 \${index + 1} \u5185\u5BB9\u65E0\u6548\`);
      const extra = Object.keys(reference).filter(key => key !== "data");
      if (extra.length) throw taskError(\`\u53C2\u8003\u89C6\u9891 \${index + 1} \u5305\u542B\u672A\u58F0\u660E\u5B57\u6BB5\uFF1A\${extra.join("\u3001")}\`);
      decodeVideo(reference.data, \`\u53C2\u8003\u89C6\u9891 \${index + 1}\`);
    }
    for (const [index, reference] of audios.entries()) {
      if (!reference || typeof reference !== "object" || Array.isArray(reference)) throw taskError(\`\u53C2\u8003\u97F3\u9891 \${index + 1} \u5185\u5BB9\u65E0\u6548\`);
      const extra = Object.keys(reference).filter(key => key !== "data");
      if (extra.length) throw taskError(\`\u53C2\u8003\u97F3\u9891 \${index + 1} \u5305\u542B\u672A\u58F0\u660E\u5B57\u6BB5\uFF1A\${extra.join("\u3001")}\`);
      decodeAudio(reference.data, \`\u53C2\u8003\u97F3\u9891 \${index + 1}\`);
    }
    return {
      recipe,
      prompt: request.prompt,
      seed: request.seed,
      durationSeconds: request.durationSeconds,
      resolution: request.resolution,
      aspectRatio: request.aspectRatio,
      generateAudio: true,
      audioMode: videos.length && !audios.length ? "forced" : "generate",
      firstFrame: undefined,
      lastFrame: undefined,
      references: images.map(item => item.data),
      referenceVideos: videos.map(item => item.data),
      referenceAudios: audios.map(item => item.data),
    };
  } else {
    if (hasRefs) throw taskError(\`\u914D\u65B9 \${recipe.id} \u4E0D\u63A5\u53D7\u53C2\u8003\u56FE\u7247\`);
    if (hasVideos) throw taskError(\`\u914D\u65B9 \${recipe.id} \u4E0D\u63A5\u53D7\u53C2\u8003\u89C6\u9891\`);
    if (hasAudios) throw taskError(\`\u914D\u65B9 \${recipe.id} \u4E0D\u63A5\u53D7\u53C2\u8003\u97F3\u9891\`);
    if (hasFirst) decodeImage(request.firstFrame, "\u9996\u5E27");
    if (hasLast) decodeImage(request.lastFrame, "\u5C3E\u5E27");
  }
  return {
    recipe,
    prompt: request.prompt,
    seed: request.seed,
    durationSeconds: request.durationSeconds,
    resolution: request.resolution,
    aspectRatio: request.aspectRatio,
    generateAudio: true,
    firstFrame: hasFirst ? request.firstFrame : undefined,
    lastFrame: hasLast ? request.lastFrame : undefined,
    audioMode: "generate",
    references: [],
    referenceVideos: [],
    referenceAudios: [],
  };
}
function resolveTask(validated) {
  const recipe = validated.recipe;
  const dimensions = DIMENSIONS[validated.resolution]?.[validated.aspectRatio];
  if (!Array.isArray(dimensions)) throw taskError("\u5F53\u524D\u6865\u7248\u672C\u7F3A\u5C11\u8BE5\u6E05\u6670\u5EA6\u4E0E\u753B\u5E45\u7684\u5C3A\u5BF8");
  const checkpoint = [path.join(modelsDir, "diffusion_models", recipe.checkpoint), path.join(modelsDir, recipe.checkpoint)].find(file => fs.existsSync(file));
  if (!checkpoint) throw taskError(\`\u914D\u65B9\u300C\${recipe.label}\u300D\u6240\u9700\u7684\u6A21\u578B\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A\${recipe.checkpoint}\u3002\u8BF7\u5148\u5728 Tela \u6A21\u578B\u4E2D\u5FC3\u4E0B\u8F7D\u5E76\u6821\u9A8C\u8BE5\u6A21\u578B\u3002\`);
  const [width, height] = dimensions;
  return {
    width, height, frames: alignedFrameCount(validated.durationSeconds), frameRate: FPS,
    model: recipe.checkpoint,
    quant: { dit: "int8", text: textQuant, videoDecoder: "int8" }, spark, vramBudget: "auto", preview: "off",
    loras: recipe.loras.map(lora => ({ file: lora.file, strength: lora.strength, apply: lora.apply })),
    sampler: recipe.sampler, steps: recipe.steps, cfg: recipe.cfg, shift: recipe.shift, knots: recipe.knots,
    audio: validated.audioMode, referenceSize: recipe.referenceSize ?? null,
  };
}
function decodeInputs(validated) {
  const inputs = [];
  if (validated.firstFrame !== undefined) inputs.push({ role: "firstFrame", index: 1, ...decodeImage(validated.firstFrame, "\u9996\u5E27") });
  if (validated.lastFrame !== undefined) inputs.push({ role: "lastFrame", index: 1, ...decodeImage(validated.lastFrame, "\u5C3E\u5E27") });
  for (let index = 0; index < (validated.references || []).length; index += 1) inputs.push({ role: "reference", mediaType: "image", index: index + 1, ...decodeImage(validated.references[index], \`\u53C2\u8003\u56FE\u7247 \${index + 1}\`) });
  for (let index = 0; index < (validated.referenceVideos || []).length; index += 1) inputs.push({ role: "reference", mediaType: "video", index: index + 1, ...decodeVideo(validated.referenceVideos[index], \`\u53C2\u8003\u89C6\u9891 \${index + 1}\`) });
  for (let index = 0; index < (validated.referenceAudios || []).length; index += 1) inputs.push({ role: "reference", mediaType: "audio", index: index + 1, ...decodeAudio(validated.referenceAudios[index], \`\u53C2\u8003\u97F3\u9891 \${index + 1}\`) });
  return inputs;
}

const jobs = new Map();
const queue = [];
let active = null;
let stopping = false;
const seamJobs = new Map();
let activeSeam = null;

function seamError(message, status = 400) { const error = new Error(message); error.status = status; return error; }
function seamOriginAllowed(origin) {
  if (!origin) return "*";
  if (origin === "null" || /^https?:\\/\\/(?:localhost|127\\.0\\.0\\.1)(?::\\d+)?$/i.test(origin)) return origin;
  return null;
}
function sendSeamJson(origin, res, status, body) {
  const data = Buffer.from(JSON.stringify(body));
  const headers = { "Content-Type": "application/json; charset=utf-8", "Content-Length": data.length, "Cache-Control": "no-store", Vary: "Origin" };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  res.writeHead(status, headers);
  res.end(data);
}
function seamInputFiles() {
  const checkpoint = [path.join(modelsDir, "diffusion_models", SEAM_RECIPE.checkpoint), path.join(modelsDir, SEAM_RECIPE.checkpoint)].find(file => fs.existsSync(file));
  const lora = path.join(modelsDir, "loras", SEAM_RECIPE.lora);
  const textName = textQuant === "int8" ? "qwen3vl_32b_minimax_h3_int8_convrot.safetensors" : "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors";
  const text = path.join(modelsDir, "text_encoders", textName);
  const videoVae = path.join(modelsDir, "vae", "minimax_h3_video_vae_int8_convrot.safetensors");
  const audioVae = path.join(modelsDir, "vae", "minimax_h3_audio_vae_fp32.safetensors");
  return { checkpoint, lora, text, videoVae, audioVae };
}
function seamReadiness() {
  const files = seamInputFiles();
  const blockers = [];
  if (!files.checkpoint) blockers.push(\`\u7F3A\u5C11 FL2VA INT8 \u5E95\u5EA7\uFF1A\${SEAM_RECIPE.checkpoint}\`);
  if (!fs.existsSync(files.lora)) blockers.push(\`\u7F3A\u5C11 Turbo8 LoRA\uFF1A\${SEAM_RECIPE.lora}\`);
  if (textQuant !== "auto" && !fs.existsSync(files.text)) blockers.push(\`\u7F3A\u5C11\u6587\u672C\u7F16\u7801\u5668\uFF1A\${path.basename(files.text)}\`);
  if (!fs.existsSync(files.videoVae)) blockers.push("\u7F3A\u5C11\u89C6\u9891 VAE\uFF1Aminimax_h3_video_vae_int8_convrot.safetensors");
  if (!fs.existsSync(files.audioVae)) blockers.push("\u7F3A\u5C11\u97F3\u9891 VAE\uFF1Aminimax_h3_audio_vae_fp32.safetensors");
  if (!fs.existsSync(exe)) blockers.push("\u627E\u4E0D\u5230 Tela \u6267\u884C\u6587\u4EF6");
  if (!ffmpegDir || !fs.existsSync(path.join(ffmpegDir, "ffmpeg.exe"))) blockers.push("\u627E\u4E0D\u5230 Toonflow \u914D\u7F6E\u7684 FFmpeg");
  return { ready: blockers.length === 0, blockers, textQuant };
}
function seamJobState(job) {
  const end = job.completedAt ?? Date.now();
  return {
    schemaVersion: 1, id: job.id, recipeId: job.recipeId, status: job.status, phase: job.phase, progress: job.progress,
    seedA: job.seedA, seedB: job.seedB, framesA: job.framesA, framesB: job.framesB, fps: job.fps,
    createdAt: iso(job.createdAt), startedAt: iso(job.startedAt), completedAt: iso(job.completedAt),
    elapsedMs: job.startedAt ? end - job.startedAt : null, error: job.error || null,
    promptSha256: { a: job.promptHashA, b: job.promptHashB }, output: job.output || null,
  };
}
function writeSeamState(job) {
  try {
    const target = path.join(job.dir, "job.json");
    const temporary = target + ".tmp";
    fs.writeFileSync(temporary, JSON.stringify(seamJobState(job), null, 2) + "\\n", "utf8");
    fs.renameSync(temporary, target);
  } catch (error) { log(\`seam state write failed job=\${job.id}: \${error?.message ?? error}\`); }
}
function seamManifest(job) {
  return {
    ...seamJobState(job), kind: "tela-seam-job", createdAtLocal: new Date(job.createdAt).toISOString(),
    recipe: { id: job.recipeId, checkpoint: SEAM_RECIPE.checkpoint, lora: SEAM_RECIPE.lora, strength: 1.0, apply: "fold", sampler: "euler", steps: 8, cfg: 1.0, shift: "6/3", knots: SEAM_RECIPE.knots, size: SEAM_RECIPE.size, quant: { dit: "int8", text: textQuant, videoDecoder: "int8" }, spark },
    prompts: { a: job.promptA, b: job.promptB },
    continuation: { fromLatent: "base.safetensors", overlapFrames: SEAM_RECIPE.framesA, continuedLatentFrames: SEAM_RECIPE.framesB, newFrames: SEAM_RECIPE.framesB - SEAM_RECIPE.framesA, finalVideoFrames: SEAM_RECIPE.framesB },
    outputs: { video: "final.mp4", baseLatent: "base.safetensors", continuedLatent: "continued.safetensors" },
  };
}
function validateSeamRequest(request) {
  if (!request || typeof request !== "object" || Array.isArray(request)) throw seamError("\u7EED\u62CD\u8BF7\u6C42\u5FC5\u987B\u662F JSON \u5BF9\u8C61");
  const unknown = Object.keys(request).filter(key => !SEAM_KEYS.has(key));
  if (unknown.length) throw seamError("\u7EED\u62CD\u8BF7\u6C42\u5305\u542B\u672A\u58F0\u660E\u5B57\u6BB5\uFF1A" + unknown.join("\u3001"));
  if (request.recipeId !== SEAM_RECIPE_ID) throw seamError("\u5F53\u524D\u8282\u70B9\u53EA\u652F\u6301\u914D\u65B9 " + SEAM_RECIPE_ID);
  for (const key of ["promptA", "promptB"]) {
    const value = request[key];
    if (typeof value !== "string" || !value.trim()) throw seamError(\`\${key} \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32\`);
    if (value.length > SEAM_RECIPE.maxPromptChars || value.includes("\\0")) throw seamError(\`\${key} \u4E0D\u80FD\u8D85\u8FC7 \${SEAM_RECIPE.maxPromptChars} \u4E2A\u5B57\u7B26\u6216\u5305\u542B\u7A7A\u5B57\u7B26\`);
  }
  for (const key of ["seedA", "seedB"]) {
    const value = request[key];
    if (!Number.isSafeInteger(value) || value < 1 || value > 9007199254740991) throw seamError(\`\${key} \u5FC5\u987B\u662F 1 \u5230 2^53-1 \u7684\u6574\u6570\`);
  }
  return { recipeId: request.recipeId, promptA: request.promptA.trim(), promptB: request.promptB.trim(), seedA: request.seedA, seedB: request.seedB };
}
function createSeamJob(validated) {
  const readiness = seamReadiness();
  if (!readiness.ready) throw seamError("\u7EED\u62CD\u6240\u9700\u6A21\u578B\u6216\u5DE5\u5177\u4E0D\u9F50\uFF1A" + readiness.blockers.join("\uFF1B"), 503);
  const id = "seam_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  const dir = path.join(workRoot, "seam", id);
  fs.mkdirSync(dir, { recursive: true });
  const promptAFile = path.join(dir, "prompt-a.txt");
  const promptBFile = path.join(dir, "prompt-b.txt");
  fs.writeFileSync(promptAFile, validated.promptA, "utf8");
  fs.writeFileSync(promptBFile, validated.promptB, "utf8");
  const createdAt = Date.now();
  const job = {
    ...validated, id, dir, promptAFile, promptBFile, promptHashA: sha256(validated.promptA), promptHashB: sha256(validated.promptB),
    framesA: SEAM_RECIPE.framesA, framesB: SEAM_RECIPE.framesB, fps: SEAM_RECIPE.fps, recipeId: SEAM_RECIPE_ID,
    baseFile: path.join(dir, "base.safetensors"), continuedFile: path.join(dir, "continued.safetensors"), outputFile: path.join(dir, "final.mp4"),
    jobLogFile: path.join(dir, "tela-cli.log"), status: "queued", phase: "queued", progress: 0,
    createdAt, startedAt: null, completedAt: null, child: null, killTimer: null, cancelRequested: false, error: null, output: null,
  };
  writeSeamState(job);
  return job;
}
function seamArgs(job, phase) {
  if (phase === "decode") {
    return ["decode", job.baseFile, job.continuedFile, "-o", job.outputFile, "--models", modelsDir, "--quant", "vae-video-dec=int8", "--vram-budget", "auto"];
  }
  const continuing = phase === "continue";
  const args = ["render", "--models", modelsDir, "--checkpoint", SEAM_RECIPE.checkpoint,
    "--quant", "dit=int8", "--quant", \`text=\${textQuant}\`, "--quant", "vae-video-dec=int8",
    "--spark", spark, "--spark-min-rows", "0", "--lora", \`\${SEAM_RECIPE.lora}:1.0:fold\`,
    "--sampler", "euler", "--steps", "8", "--cfg", "1.0", "--shift", "6/3", "--knots", SEAM_RECIPE.knots,
    "--size", SEAM_RECIPE.size, "--audio", "generate", "--preview", "off", "--vram-budget", "auto"];
  if (continuing) args.push("--extend", \`\${job.baseFile}:\${job.framesA}\`, "--frames", String(job.framesB), "--seed", String(job.seedB), "--prompt", "@" + job.promptBFile);
  else args.push("--frames", String(job.framesA), "--seed", String(job.seedA), "--prompt", "@" + job.promptAFile);
  args.push("--decode=off", "-o", continuing ? job.continuedFile : job.baseFile);
  return args;
}
function seamEnv(job) {
  const env = { ...process.env };
  const inheritedPath = Object.keys(env).filter(key => key.toLowerCase() === "path").map(key => env[key]).find(value => typeof value === "string") ?? "";
  for (const key of Object.keys(env)) if (key.toLowerCase() === "path") delete env[key];
  env.PATH = [ffmpegDir, path.dirname(exe), inheritedPath].filter(Boolean).join(path.delimiter);
  env.TELA_MODELS = modelsDir;
  env.TELA_CACHE = path.join(workRoot, "seam-cache");
  env.TELA_OUTPUT_DIR = job.dir;
  env.COMFYUI_MODELS = "off";
  env.HF_HUB_CACHE = "off";
  for (const [name, key] of [["ffmpeg.exe", "TELA_FFMPEG"], ["ffprobe.exe", "TELA_FFPROBE"]]) {
    const file = ffmpegDir ? path.join(ffmpegDir, name) : "";
    if (file && fs.existsSync(file)) env[key] = file;
  }
  return env;
}
function runSeamStage(job, phase, progressStart, progressEnd) {
  return new Promise((resolve, reject) => {
    if (job.cancelRequested) return reject(seamError("cancelled", 409));
    job.phase = phase;
    job.progress = Math.max(job.progress, progressStart);
    writeSeamState(job);
    const args = seamArgs(job, phase);
    log(\`seam \${job.id} launching phase=\${phase} frames=\${phase === "first" ? job.framesA : job.framesB}\`);
    let child;
    try {
      child = spawn(exe, args, { cwd: job.dir, env: seamEnv(job), windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } catch (error) { return reject(error); }
    job.child = child;
    let logFd = null;
    try { logFd = fs.openSync(job.jobLogFile, "a"); } catch {}
    try { if (logFd !== null) fs.writeSync(logFd, \`\\n[seam \${iso(Date.now())}] phase=\${phase}\\n\`); } catch {}
    let tail = "";
    const consume = chunk => {
      try { if (logFd !== null) fs.writeSync(logFd, chunk); } catch {}
      tail = (tail + chunk.toString("utf8")).slice(-6000);
      const matches = [...tail.matchAll(/step\\s+(\\d+)\\s*\\/\\s*(\\d+)/gi)];
      if (matches.length) {
        const match = matches[matches.length - 1];
        const step = Number(match[1]); const total = Math.max(1, Number(match[2]));
        job.progress = Math.max(job.progress, progressStart + Math.round(step / total * (progressEnd - progressStart)));
      }
    };
    child.stdout.on("data", consume);
    child.stderr.on("data", consume);
    child.on("error", error => { job.spawnError = String(error?.message ?? error); });
    child.on("close", (code, signal) => {
      try { if (logFd !== null) fs.closeSync(logFd); } catch {}
      job.child = null;
      if (job.killTimer) { clearTimeout(job.killTimer); job.killTimer = null; }
      if (job.cancelRequested) return reject(seamError("cancelled", 409));
      const target = phase === "first" ? job.baseFile : phase === "continue" ? job.continuedFile : job.outputFile;
      let bytes = 0;
      try { bytes = fs.statSync(target).size; } catch {}
      if (code === 0 && bytes > 0) return resolve();
      const useful = tail.split(/\\r?\\n/).map(s => s.trim()).filter(s => s && !s.startsWith("[") && !s.startsWith("clip ")).slice(-3).join(" | ");
      let message = job.spawnError || \`\${phase} \u9636\u6BB5\u9000\u51FA\uFF0C\u4EE3\u7801 \${code}\${signal ? "\uFF08" + signal + "\uFF09" : ""}\`;
      if (useful) message += "\uFF1A" + useful.slice(0, 1200);
      reject(seamError(message, 500));
    });
  });
}
function finishSeam(job, status, error) {
  job.status = status; job.completedAt = Date.now(); job.error = error || null;
  if (status === "completed") { job.phase = "done"; job.progress = 100; }
  if (status === "cancelled") job.phase = "cancelled";
  if (status === "failed" && job.phase !== "decode") job.phase = "failed";
  writeSeamState(job);
  log(\`seam \${job.id} \${status}\${error ? ": " + error : ""} elapsed_s=\${((job.completedAt - job.startedAt) / 1000).toFixed(1)}\`);
}
async function runSeam(job) {
  activeSeam = job;
  job.startedAt = Date.now(); job.status = "running"; job.phase = "first"; job.progress = 1;
  writeSeamState(job);
  try {
    await runSeamStage(job, "first", 2, 55);
    if (job.cancelRequested) throw seamError("cancelled", 409);
    await runSeamStage(job, "continue", 56, 94);
    if (job.cancelRequested) throw seamError("cancelled", 409);
    await runSeamStage(job, "decode", 95, 99);
    const base = fs.statSync(job.baseFile); const continued = fs.statSync(job.continuedFile); const video = fs.statSync(job.outputFile);
    if (!video.size) throw seamError("\u89E3\u7801\u9636\u6BB5\u7ED3\u675F\u4F46\u6210\u7247\u4E3A\u7A7A", 500);
    job.output = {
      video: { file: "final.mp4", mime: "video/mp4", bytes: video.size, sha256: sha256(fs.readFileSync(job.outputFile)), url: \`/api/seam/jobs/\${job.id}/video\` },
      baseLatent: { file: "base.safetensors", bytes: base.size, sha256: sha256(fs.readFileSync(job.baseFile)) },
      continuedLatent: { file: "continued.safetensors", bytes: continued.size, sha256: sha256(fs.readFileSync(job.continuedFile)) },
    };
    finishSeam(job, "completed", null);
  } catch (error) {
    if (job.cancelRequested || error?.message === "cancelled") finishSeam(job, "cancelled", null);
    else finishSeam(job, "failed", String(error?.message ?? error));
  } finally {
    job.child = null; activeSeam = null; runNext();
  }
}
function cancelSeamJob(job) {
  if (job.status === "queued") {
    job.cancelRequested = true; job.status = "cancelled"; job.phase = "cancelled"; job.completedAt = Date.now(); writeSeamState(job);
    return;
  }
  if (job.status !== "running") return;
  job.cancelRequested = true; job.status = "cancelling"; writeSeamState(job);
  const child = job.child;
  if (child) {
    try { child.kill("SIGTERM"); } catch {}
    job.killTimer = setTimeout(() => { try { child.kill("SIGKILL"); } catch {} }, 3000);
    job.killTimer.unref?.();
  }
}
function seamServiceStatus() {
  const readiness = seamReadiness();
  return { ok: true, version: SEAM_SERVICE_VERSION, implementation: "tela-seam-service", recipe: { ...SEAM_RECIPE, quantText: textQuant, spark }, ...readiness, busy: !!activeSeam || !!active || queue.length > 0, activePhase: activeSeam?.phase ?? null };
}

function publicJob(job) {
  const now = Date.now();
  const start = job.startedAt ?? job.createdAt;
  const end = job.completedAt ?? now;
  return {
    id: job.id, object: "video", model: job.recipe.checkpoint, status: job.status, progress: job.progress,
    recipe_id: job.recipe.id, seed: job.seed, frames: job.resolved.frames,
    created_at: Math.floor(job.createdAt / 1000), started_at: job.startedAt ? Math.floor(job.startedAt / 1000) : null,
    completed_at: job.completedAt ? Math.floor(job.completedAt / 1000) : null,
    elapsed_s: (end - start) / 1000,
    manifest_url: "/v1/tasks/" + encodeURIComponent(job.id) + "/manifest",
    error: job.error ? { code: "server_error", message: job.error } : null,
  };
}
function writeManifest(job) {
  if (!job.manifest) return;
  try {
    const m = job.manifest;
    m.updatedAt = iso(Date.now());
    m.status = job.status;
    m.error = job.error || null;
    m.exit = job.exit || { reason: job.status, code: null, signal: null };
    m.timings = {
      createdAt: iso(job.createdAt), startedAt: iso(job.startedAt), completedAt: iso(job.completedAt),
      createdAtMs: job.createdAt, startedAtMs: job.startedAt, completedAtMs: job.completedAt,
      queueWaitMs: job.startedAt ? job.startedAt - job.createdAt : null,
      processMs: job.startedAt && job.completedAt ? job.completedAt - job.startedAt : null,
      totalMs: job.completedAt ? job.completedAt - job.createdAt : null,
      firstStepOutputMs: job.firstStepAt ? job.firstStepAt - job.startedAt : null,
      afterFirstStepOutputMs: job.firstStepAt && job.completedAt ? job.completedAt - job.firstStepAt : null,
    };
    m.progress = { observations: job.progressObservations || 0, lastStep: job.lastStep ?? null, lastTotal: job.lastTotal ?? null, lastProgress: job.progress ?? 0 };
    m.vram = job.vram || { measurement: "not-started" };
    m.output = job.outputDigest || null;
    m.logs = { cli: job.jobLogFile || null };
    m.effectiveArgs = job.args || [];
    const target = path.join(job.dir, "manifest.json");
    const temporary = target + ".tmp";
    fs.writeFileSync(temporary, JSON.stringify(m, null, 2) + "\\n", "utf8");
    fs.renameSync(temporary, target);
  } catch (error) { log(\`manifest write failed job=\${job.id}: \${error?.message ?? error}\`); }
}
function finish(job, status, error, exit) {
  if (job.vramTimer) { clearInterval(job.vramTimer); job.vramTimer = null; }
  finishVram(job);
  job.status = status;
  job.completedAt = Date.now();
  job.error = error || null;
  if (status === "completed") job.progress = 100;
  job.exit = exit || { reason: status, code: null, signal: null };
  writeManifest(job);
  log(\`job \${job.id} \${status}\${error ? ": " + error : ""} elapsed_s=\${((job.completedAt - job.startedAt) / 1000).toFixed(1)}\`);
}

function readGpuMemory() {
  try {
    const result = spawnSync("nvidia-smi", ["--query-gpu=index,memory.used,memory.total", "--format=csv,noheader,nounits"], { encoding: "utf8", timeout: 1500, windowsHide: true });
    if (result.error || result.status !== 0) return null;
    const rows = String(result.stdout).trim().split(/\\r?\\n/).filter(Boolean).map(line => {
      const [index, used, total] = line.split(",").map(part => Number(part.trim()));
      return Number.isFinite(index) && Number.isFinite(used) && Number.isFinite(total) ? { index, usedMiB: used, totalMiB: total } : null;
    }).filter(Boolean);
    return rows.length ? rows : null;
  } catch { return null; }
}
function takeVramSample(job) {
  if (!job.vram || job.vram.measurement !== "gpu-total-sampled") return;
  const rows = readGpuMemory();
  if (!rows) return;
  for (const row of rows) {
    const gpu = job.vram.gpus.find(item => item.index === row.index);
    if (gpu && row.usedMiB > gpu.peakUsedMiB) gpu.peakUsedMiB = row.usedMiB;
  }
  job.vram.samples += 1;
}
function startVram(job) {
  const baseline = readGpuMemory();
  if (!baseline) { job.vram = { measurement: "unavailable", reason: "nvidia-smi did not report GPU memory", samples: 0 }; return; }
  job.vram = {
    measurement: "gpu-total-sampled", scope: "whole GPU memory including unrelated processes when present", intervalMs: VRAM_SAMPLE_INTERVAL_MS, samples: 0,
    gpus: baseline.map(row => ({ index: row.index, totalMiB: row.totalMiB, baselineUsedMiB: row.usedMiB, peakUsedMiB: row.usedMiB })),
  };
  takeVramSample(job);
  job.vramTimer = setInterval(() => takeVramSample(job), VRAM_SAMPLE_INTERVAL_MS);
  job.vramTimer.unref?.();
}
function finishVram(job) {
  if (!job.vram || job.vram.measurement !== "gpu-total-sampled") return;
  takeVramSample(job);
  for (const gpu of job.vram.gpus) gpu.deltaPeakMiB = Math.max(0, gpu.peakUsedMiB - gpu.baselineUsedMiB);
}

function buildArgs(job) {
  const r = job.resolved;
  const args = ["render", "--models", modelsDir, "--checkpoint", r.model,
    "--quant", \`dit=\${r.quant.dit}\`, "--quant", \`text=\${r.quant.text}\`, "--quant", \`vae-video-dec=\${r.quant.videoDecoder}\`,
    "--spark", r.spark, "--preview", r.preview, "--vram-budget", r.vramBudget];
  if (r.loras.length === 0) args.push("--lora", "none");
  else for (const lora of r.loras) args.push("--lora", \`\${lora.file}:\${formatDecimal(lora.strength)}:\${lora.apply}\`);
  args.push("--sampler", r.sampler, "--steps", String(r.steps), "--cfg", formatDecimal(r.cfg), "--shift", r.shift);
  if (r.knots) args.push("--knots", r.knots);
  for (const file of job.firstFrames) args.push("--first-frame", file);
  for (const file of job.lastFrames) args.push("--last-frame", file);
  for (const reference of job.refs) args.push("--ref", reference.size ? \`\${reference.file}:\${reference.size}\` : reference.file);
  args.push("--size", \`\${r.width}x\${r.height}\`, "--frames", String(r.frames), "--seed", String(job.seed), "--audio", r.audio,
    "--prompt", "@" + job.promptFile, "-o", job.outputFile);
  return args;
}
function createJob(validated) {
  const decoded = decodeInputs(validated);
  const id = "vid_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  const dir = path.join(workRoot, "jobs", id);
  fs.mkdirSync(dir, { recursive: true });
  const promptFile = path.join(dir, "prompt.txt");
  fs.writeFileSync(promptFile, validated.prompt, "utf8");
  const inputs = [];
  const refs = [];
  const firstFrames = [];
  const lastFrames = [];
  for (const input of decoded) {
    const name = input.role === "reference" ? \`ref-\${input.mediaType === "image" ? "" : input.mediaType + "-"}\${input.index}\${input.ext}\` : \`\${input.role === "firstFrame" ? "first" : "last"}-\${input.index}\${input.ext}\`;
    const file = path.join(dir, name);
    fs.writeFileSync(file, input.bytes);
    inputs.push({ role: input.role, ...(input.mediaType ? { mediaType: input.mediaType } : {}), index: input.index, file: name, mime: input.mime, bytes: input.bytes.length, sha256: sha256(input.bytes) });
    if (input.role === "reference") refs.push({ file, mediaType: input.mediaType, size: input.mediaType === "image" ? validated.recipe.referenceSize || "" : "" });
    else if (input.role === "firstFrame") firstFrames.push(file);
    else lastFrames.push(file);
  }
  const resolved = resolveTask(validated);
  const recipe = validated.recipe;
  const createdAt = Date.now();
  const job = {
    id, dir, recipe, seed: validated.seed, durationSeconds: validated.durationSeconds, resolution: validated.resolution, aspectRatio: validated.aspectRatio,
    resolved, promptFile, outputFile: path.join(dir, "output.mp4"), jobLogFile: path.join(dir, "tela-cli.log"), refs, firstFrames, lastFrames, inputs, args: null,
    status: "queued", progress: 0, createdAt, startedAt: null, completedAt: null, error: null, child: null, vramTimer: null, vram: { measurement: "not-started" },
    exit: { reason: "queued", code: null, signal: null }, progressObservations: 0, lastStep: null, lastTotal: null, firstStepAt: null,
  };
  job.args = buildArgs(job);
  job.manifest = {
    manifestVersion: 1, jobId: id, protocolVersion: PROTOCOL_VERSION, status: "queued", createdAt: iso(createdAt), updatedAt: iso(createdAt),
    bridge: { name: "tela-cli-bridge", version: BRIDGE_VERSION, protocolVersion: PROTOCOL_VERSION, telaVersion },
    recipe: { id: recipe.id, registrySchemaVersion: RECIPE_REGISTRY_DATA.schemaVersion, revision: recipeRevision(recipe), snapshot: recipe },
    request: { promptSha256: sha256(validated.prompt), seed: validated.seed, durationSeconds: validated.durationSeconds, resolution: validated.resolution, aspectRatio: validated.aspectRatio, generateAudio: true, audioMode: validated.audioMode, referenceCounts: { images: validated.references.length, videos: validated.referenceVideos.length, audios: validated.referenceAudios.length } },
    inputs, resolved, effectiveArgs: job.args,
    timings: { createdAt: iso(createdAt), startedAt: null, completedAt: null, createdAtMs: createdAt, startedAtMs: null, completedAtMs: null, queueWaitMs: null, processMs: null, totalMs: null, firstStepOutputMs: null, afterFirstStepOutputMs: null },
    vram: job.vram, exit: job.exit, logs: { cli: job.jobLogFile }, output: null, error: null,
  };
  writeManifest(job);
  return job;
}

function runNext() {
  if (active || activeSeam || stopping) return;
  const job = queue.shift();
  if (!job) return;
  active = job;
  job.startedAt = Date.now();
  job.status = "running";
  job.progress = 1;
  job.exit = null;
  const args = job.args || buildArgs(job);
  job.args = args;
  let tail = "";
  log(\`job \${job.id} launching CLI recipe=\${job.recipe.id} model=\${job.resolved.model} frames=\${job.resolved.frames} seed=\${job.seed}\`);
  const env = { ...process.env };
  const inheritedPath = Object.keys(env).filter(key => key.toLowerCase() === "path").map(key => env[key]).find(value => typeof value === "string") ?? "";
  for (const key of Object.keys(env)) if (key.toLowerCase() === "path") delete env[key];
  env.PATH = [ffmpegDir, path.dirname(exe), inheritedPath].filter(Boolean).join(path.delimiter);
  env.TELA_MODELS = modelsDir;
  startVram(job);
  let child;
  try {
    child = spawn(exe, args, { cwd: workRoot, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    active = null;
    finish(job, "failed", String(error?.message ?? error), { reason: "spawn-failed", code: null, signal: null });
    runNext();
    return;
  }
  job.child = child;
  writeManifest(job);
  let logFd = null;
  let jobFd = null;
  try { logFd = fs.openSync(logFile, "a"); } catch {}
  try { jobFd = fs.openSync(job.jobLogFile, "a"); } catch {}
  const consume = chunk => {
    try { if (logFd !== null) fs.writeSync(logFd, chunk); } catch {}
    try { if (jobFd !== null) fs.writeSync(jobFd, chunk); } catch {}
    tail = (tail + chunk.toString("utf8")).slice(-4000);
    const matches = [...tail.matchAll(/step\\s+(\\d+)\\s*\\/\\s*(\\d+)/gi)];
    if (matches.length) {
      const match = matches[matches.length - 1];
      const step = Number(match[1]); const total = Math.max(1, Number(match[2]));
      if (!job.firstStepAt) job.firstStepAt = Date.now();
      job.progressObservations += 1; job.lastStep = step; job.lastTotal = total;
      const value = Math.round(step / total * 95);
      if (value > job.progress) job.progress = Math.min(95, value);
    }
  };
  child.stdout.on("data", consume);
  child.stderr.on("data", consume);
  child.on("error", error => { job.spawnError = String(error?.message ?? error); });
  child.on("close", (code, signal) => {
    try { if (logFd !== null) fs.closeSync(logFd); } catch {}
    try { if (jobFd !== null) fs.closeSync(jobFd); } catch {}
    job.child = null;
    active = null;
    if (job.status === "cancelled") {
      job.completedAt = Date.now();
      log(\`job \${job.id} cancelled child_code=\${code} signal=\${signal}\`);
      finish(job, "cancelled", null, { reason: job.cancelReason || "cancel-requested", code: code ?? null, signal: signal ?? null });
      if (stopping) setTimeout(() => process.exit(0), 150).unref?.();
      runNext();
      return;
    }
    let outputBytes = 0;
    try { outputBytes = fs.statSync(job.outputFile).size; } catch {}
    if (code === 0 && outputBytes > 0) {
      try {
        job.outputDigest = { file: job.outputFile, mime: "video/mp4", bytes: outputBytes, sha256: sha256(fs.readFileSync(job.outputFile)) };
        finish(job, "completed", null, { reason: "completed", code: 0, signal: signal ?? null });
      } catch (error) {
        finish(job, "failed", \`\u8F93\u51FA\u6587\u4EF6\u5B58\u5728\u4F46\u65E0\u6CD5\u8BFB\u53D6\u6458\u8981\uFF1A\${error?.message ?? error}\`, { reason: "output-digest-failed", code: code ?? null, signal: signal ?? null });
      }
    } else {
      let message = job.spawnError || \`Tela CLI exited with code \${code}\${signal ? " (" + signal + ")" : ""}\`;
      const useful = tail.split(/\\r?\\n/).map(s => s.trim()).filter(s => s && !s.startsWith("[") && !s.startsWith("render \xB7") && !s.startsWith("clip ")).slice(-3).join(" | ");
      if (useful) message += ": " + useful.slice(0, 1200);
      finish(job, "failed", message, { reason: job.spawnError ? "spawn-error" : "tela-cli-exit", code: code ?? null, signal: signal ?? null });
    }
    runNext();
  });
}

function cancelQueued(job, reason) {
  job.status = "cancelled"; job.completedAt = Date.now(); job.exit = { reason, code: null, signal: null }; writeManifest(job);
}
function shutdown() {
  if (stopping) return;
  stopping = true;
  for (const job of queue.splice(0)) cancelQueued(job, "bridge-shutdown");
  if (activeSeam) {
    const job = activeSeam;
    job.cancelRequested = true; job.status = "cancelled"; job.phase = "cancelled"; job.completedAt = Date.now(); job.error = null;
    writeSeamState(job);
    try { job.child?.kill("SIGTERM"); } catch {}
    setTimeout(() => { try { job.child?.kill("SIGKILL"); } catch {} }, 3000).unref?.();
  }
  try { server.close(); } catch {}
  if (active?.child) {
    const child = active.child;
    active.status = "cancelled";
    active.cancelReason = "bridge-shutdown";
    active.exit = { reason: "bridge-shutdown", code: null, signal: "SIGTERM" };
    writeManifest(active);
    try { child.kill("SIGTERM"); } catch {}
    setTimeout(() => { try { child.kill("SIGKILL"); } catch {} }, 3000).unref?.();
    setTimeout(() => process.exit(0), 5500).unref?.();
  } else {
    setTimeout(() => process.exit(0), 300).unref?.();
  }
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
process.on("uncaughtException", error => { log(\`uncaughtException: \${error?.stack ?? error}\`); });
process.on("unhandledRejection", error => { log(\`unhandledRejection: \${error?.stack ?? error}\`); });

function detectTelaVersion() {
  try {
    const result = spawnSync(exe, ["--version"], { encoding: "utf8", timeout: 5000, windowsHide: true });
    if (!result.error && result.status === 0) return String(result.stdout || result.stderr || "").trim().split(/\\r?\\n/)[0].slice(0, 160) || null;
  } catch {}
  return null;
}
const telaVersion = detectTelaVersion();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;
    if (pathname.startsWith("/api/seam")) {
      const origin = seamOriginAllowed(req.headers.origin);
      if (origin === null) return sendJson(res, 403, { error: { message: "\u4E0D\u63A5\u53D7\u8BE5\u7F51\u9875\u6765\u6E90\u8BBF\u95EE\u672C\u5730\u7EED\u62CD\u670D\u52A1" } });
      if (req.method === "OPTIONS") {
        res.writeHead(204, { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "content-type,x-tela-seam-client", "Access-Control-Max-Age": "600", Vary: "Origin" });
        res.end(); return;
      }
      try {
        if (req.method === "GET" && pathname === "/api/seam/status") return sendSeamJson(origin, res, 200, seamServiceStatus());
        if (req.method === "POST" && pathname === "/api/seam/jobs") {
          const raw = await readBody(req, 64 * 1024);
          let request;
          try { request = JSON.parse(raw.toString("utf8")); } catch { throw seamError("\u7EED\u62CD\u8BF7\u6C42\u4E0D\u662F\u6709\u6548 JSON"); }
          const validated = validateSeamRequest(request);
          if (active || activeSeam || queue.length) throw seamError("\u5F53\u524D\u6709\u89C6\u9891\u4EFB\u52A1\u6B63\u5728\u8FD0\u884C\u6216\u6392\u961F\uFF0C\u8BF7\u7B49\u5F85\u7ED3\u675F\u540E\u518D\u63D0\u4EA4\u7EED\u62CD\u3002", 409);
          const job = createSeamJob(validated);
          seamJobs.set(job.id, job);
          log(\`seam \${job.id} accepted recipe=\${job.recipeId} seedA=\${job.seedA} seedB=\${job.seedB}\`);
          void runSeam(job);
          return sendSeamJson(origin, res, 202, seamJobState(job));
        }
        if (pathname.startsWith("/api/seam/jobs/")) {
          const parts = pathname.slice("/api/seam/jobs/".length).split("/");
          let id;
          try { id = decodeURIComponent(parts[0] || ""); } catch { throw seamError("\u7EED\u62CD\u4EFB\u52A1\u7F16\u53F7\u65E0\u6548"); }
          const job = seamJobs.get(id);
          if (!job) return sendSeamJson(origin, res, 404, { error: { message: "\u672A\u627E\u5230\u7EED\u62CD\u4EFB\u52A1\uFF1B\u670D\u52A1\u91CD\u542F\u540E\u9700\u8981\u91CD\u65B0\u63D0\u4EA4\u4EFB\u52A1" } });
          if (req.method === "GET" && parts.length === 1) return sendSeamJson(origin, res, 200, seamJobState(job));
          if (req.method === "POST" && parts.length === 2 && parts[1] === "cancel") {
            cancelSeamJob(job);
            return sendSeamJson(origin, res, 200, seamJobState(job));
          }
          if (req.method === "GET" && parts.length === 2 && parts[1] === "manifest") return sendSeamJson(origin, res, 200, seamManifest(job));
          if (req.method === "GET" && parts.length === 2 && parts[1] === "video") {
            if (job.status !== "completed") return sendSeamJson(origin, res, 409, { error: { message: "\u7EED\u62CD\u6210\u7247\u5C1A\u672A\u5B8C\u6210" } });
            let stat;
            try { stat = fs.statSync(job.outputFile); } catch { return sendSeamJson(origin, res, 404, { error: { message: "\u7EED\u62CD\u6210\u7247\u6587\u4EF6\u4E0D\u5B58\u5728" } }); }
            const commonHeaders = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "no-store", "Access-Control-Allow-Origin": origin, Vary: "Origin" };
            const range = req.headers.range;
            if (range) {
              const match = /^bytes=(\\d*)-(\\d*)$/.exec(range);
              if (match && match[1]) {
                const start = Number(match[1]);
                const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
                if (start <= end && start < stat.size) {
                  res.writeHead(206, { ...commonHeaders, "Content-Length": end - start + 1, "Content-Range": \`bytes \${start}-\${end}/\${stat.size}\` });
                  return fs.createReadStream(job.outputFile, { start, end }).pipe(res);
                }
              }
            }
            res.writeHead(200, { ...commonHeaders, "Content-Length": stat.size });
            return fs.createReadStream(job.outputFile).pipe(res);
          }
        }
        return sendSeamJson(origin, res, 404, { error: { message: "\u7EED\u62CD\u63A5\u53E3\u4E0D\u5B58\u5728" } });
      } catch (error) {
        log(\`seam request error: \${error?.stack ?? error}\`);
        return sendSeamJson(origin, res, error?.status || 500, { error: { message: String(error?.message ?? error) } });
      }
    }
    if (req.method === "GET" && pathname === "/health") {
      return sendJson(res, 200, { ok: true, ready: true, status: "ok", version: BRIDGE_VERSION, implementation: "tela-cli-bridge", protocolVersion: PROTOCOL_VERSION, telaVersion, jobs_in_progress: active ? 1 : 0, jobs_queued: queue.length, jobs_total: jobs.size, seamVersion: SEAM_SERVICE_VERSION, seam_in_progress: activeSeam ? 1 : 0, seam_jobs_total: seamJobs.size, vram_loaded: false });
    }
    if (req.method === "GET" && pathname === "/readyz") return sendJson(res, 200, { ready: true });
    if (req.method === "POST" && pathname === "/__bridge/shutdown") { sendJson(res, 200, { stopping: true }); setImmediate(shutdown); return; }
    if (req.method === "POST" && pathname === "/v1/videos") {
      return sendJson(res, 410, { error: { message: "legacy untyped POST /v1/videos is disabled; use POST /v1/tasks with protocolVersion " + PROTOCOL_VERSION } });
    }
    if (req.method === "POST" && pathname === "/v1/tasks") {
      const raw = await readBody(req);
      let request;
      try { request = JSON.parse(raw.toString("utf8")); } catch { return sendJson(res, 400, { error: { message: "\u4EFB\u52A1\u8BF7\u6C42\u4E0D\u662F\u6709\u6548 JSON" } }); }
      let validated;
      try { validated = validateTaskRequest(request); } catch (error) { return sendJson(res, error.status || 500, { error: { message: String(error?.message ?? error) } }); }
      let job;
      try { job = createJob(validated); } catch (error) { log(\`task preparation failed: \${error?.stack ?? error}\`); return sendJson(res, error.status || 500, { error: { message: String(error?.message ?? error) } }); }
      jobs.set(job.id, job);
      queue.push(job);
      log(\`job \${job.id} queued recipe=\${job.recipe.id} frames=\${job.resolved.frames} seed=\${job.seed} inputs=\${job.inputs.length}\`);
      runNext();
      return sendJson(res, 202, publicJob(job));
    }
    if (pathname.startsWith("/v1/tasks/") || pathname.startsWith("/v1/videos/")) {
      const prefix = pathname.startsWith("/v1/tasks/") ? "/v1/tasks/" : "/v1/videos/";
      const parts = pathname.slice(prefix.length).split("/");
      const id = decodeURIComponent(parts[0] || "");
      const job = jobs.get(id);
      if (!job) return sendJson(res, 404, { error: { message: "video job not found" } });
      if (req.method === "GET" && parts.length === 1) return sendJson(res, 200, publicJob(job));
      if (req.method === "GET" && parts.length === 2 && parts[1] === "manifest") return sendJson(res, 200, job.manifest);
      if (req.method === "GET" && parts.length === 2 && parts[1] === "content") {
        if (job.status !== "completed") return sendJson(res, 409, { error: { message: "video is not completed" } });
        let stat;
        try { stat = fs.statSync(job.outputFile); } catch { return sendJson(res, 404, { error: { message: "output file is missing" } }); }
        const range = req.headers.range;
        if (range) {
          const match = /^bytes=(\\d*)-(\\d*)$/.exec(range);
          if (match && match[1]) {
            const start = Number(match[1]);
            const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
            if (start <= end && start < stat.size) {
              res.writeHead(206, { "Content-Type": "video/mp4", "Content-Length": end - start + 1, "Content-Range": \`bytes \${start}-\${end}/\${stat.size}\`, "Accept-Ranges": "bytes" });
              return fs.createReadStream(job.outputFile, { start, end }).pipe(res);
            }
          }
        }
        res.writeHead(200, { "Content-Type": "video/mp4", "Content-Length": stat.size, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
        return fs.createReadStream(job.outputFile).pipe(res);
      }
      if (req.method === "DELETE" && parts.length === 1) {
        if (job.status === "queued") {
          const at = queue.indexOf(job); if (at >= 0) queue.splice(at, 1);
          cancelQueued(job, "cancel-requested-before-start");
          return sendJson(res, 200, publicJob(job));
        }
        if (job.status === "running") {
          job.status = "cancelled"; job.cancelReason = "cancel-requested"; job.exit = { reason: "cancel-requested", code: null, signal: null }; writeManifest(job);
          try { job.child?.kill("SIGTERM"); } catch {}
        }
        return sendJson(res, 200, publicJob(job));
      }
    }
    return sendJson(res, 404, { error: { message: "not found" } });
  } catch (error) {
    log(\`request error: \${error?.stack ?? error}\`);
    if (!res.headersSent) sendJson(res, 500, { error: { message: String(error?.message ?? error) } });
    else { try { res.end(); } catch {} }
  }
});
server.requestTimeout = 0;
server.headersTimeout = 0;
server.on("error", error => { log(\`server error: \${error?.stack ?? error}\`); process.exit(1); });
server.listen(port, "127.0.0.1", () => log(\`listening on 127.0.0.1:\${port}; version=\${BRIDGE_VERSION}; protocol=\${PROTOCOL_VERSION}; exe=\${exe}; models=\${modelsDir}; text=\${textQuant}; spark=\${spark}; recipes=\${RECIPES.size}\`));
`;var Z=`import http from "node:http";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { createHash } from "node:crypto";

const serviceVersion = "1.2.1";
const port = Number(process.env.TELA_MODEL_PORT || 18766);
const runtimeDir = path.resolve(process.env.TELA_FOR_TOONFLOW_HOME || path.join(os.homedir(), ".telaForToonflow"));
fs.mkdirSync(runtimeDir, { recursive: true });
const statePath = path.join(runtimeDir, "model-service-state.json");
let modelsDir = path.resolve(process.env.TELA_MODELS || path.join(os.homedir(), ".tela", "models"));
let textQuant = process.env.TELA_TEXT_QUANT || "nvfp4a8";
if (!["nvfp4a8", "int8", "auto"].includes(textQuant)) textQuant = "nvfp4a8";
const clientHeader = "x-tela-model-client";
const maxConnections = 2;
const RECIPE_REGISTRY_DATA = __RECIPE_REGISTRY__;
if (!RECIPE_REGISTRY_DATA || RECIPE_REGISTRY_DATA.schemaVersion !== 1 || !Array.isArray(RECIPE_REGISTRY_DATA.recipes)) {
  throw new Error("\u5185\u7F6E Tela \u914D\u65B9\u6CE8\u518C\u8868\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u5B89\u88C5 telaForToonflow \u5DE5\u5177\u63D2\u4EF6\u3002");
}
const RECIPE_REGISTRY = RECIPE_REGISTRY_DATA.recipes;
const sharedRecipeIds = ["videoVae", "audioVae"];

const catalog = [
  { id: "fl2vInt8", name: "FL2VA \u4E3B\u6A21\u578B \xB7 INT8", role: "\u89C6\u9891\u4E3B\u6A21\u578B", folder: "diffusion_models", filename: "minimax_h3_fl2va_pruned_int8_convrot.safetensors", bytes: 20970379616, sha256: "e889202c41dafb67b10d67b97f0d8541508036a6090af23425a5c2615d03c47a", groups: ["all", "fl2v"], description: "\u6587\u751F\u89C6\u9891 / \u9996\u5C3E\u5E27\u751F\u6210\u30028 \u6B65 Turbo\uFF0C\u9002\u5408 768p \u4E0E 480p\u3002", optional: false },
  { id: "ref2vInt8", name: "Ref2VA \u4E3B\u6A21\u578B \xB7 INT8", role: "\u53C2\u8003\u4E3B\u4F53\u6A21\u578B", folder: "diffusion_models", filename: "minimax_h3_ref2va_pruned_int8_convrot.safetensors", bytes: 20970379616, sha256: "9255f52b6677845ad238f20dfaafa94727053694127ab7f255c048f0f9365779", groups: ["all", "ref2va"], description: "\u6700\u591A 16 \u5F20\u53C2\u8003\u56FE\uFF1A\u9501\u5B9A\u89D2\u8272\u3001\u573A\u666F\u6216\u9053\u5177\u5916\u89C2\u3002\u53EF\u914D Pika6 \u6216 AnyFlow2 LoRA\u3002", optional: false },
  { id: "textNvfp4", name: "\u6587\u672C\u7F16\u7801\u5668 \xB7 NVFP4-AWQ", role: "\u6587\u672C\u7F16\u7801\u5668", folder: "text_encoders", filename: "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors", bytes: 15687142551, sha256: "35a88d51044231fe332301d7a62aa81e3f2cba62febeb446e2c1e3e0ef76f2c6", groups: ["all", "text"], description: "Blackwell \u7A00\u758F\u52A0\u901F\u7248\u672C\u3002\u5F53\u524D nvfp4a8 / auto \u914D\u7F6E\u4F7F\u7528\u5B83\u3002", optional: false },
  { id: "textInt8", name: "\u6587\u672C\u7F16\u7801\u5668 \xB7 INT8", role: "\u6587\u672C\u7F16\u7801\u5668", folder: "text_encoders", filename: "qwen3vl_32b_minimax_h3_int8_convrot.safetensors", bytes: 27141342152, sha256: "bc2ced0fbea64757fa9acddccfc0b3f4819d1dcf1da6c124d690d368be283923", groups: ["all", "text"], description: "\u53EF\u9009\u7684 INT8 \u6587\u672C\u7F16\u7801\u5668\u3002\u53EA\u6709\u628A\u63D2\u4EF6 textQuant \u6539\u4E3A int8 \u624D\u9700\u8981\u3002", optional: true, optionalHint: "\u5F53\u524D\u4F7F\u7528 NVFP4-AWQ\uFF0C\u53EF\u9009 INT8 \u4FBF\u4E8E\u6392\u67E5\u517C\u5BB9\u95EE\u9898" },
  { id: "videoVae", name: "\u89C6\u9891 VAE \xB7 INT8", role: "\u516C\u5171\u7EC4\u4EF6", folder: "vae", filename: "minimax_h3_video_vae_int8_convrot.safetensors", bytes: 2811065184, sha256: "52a2c8c73583c86e4f41cdcce3a6ad0ea562987bc0bf3d60a0cef5f5c8e60c0e", groups: ["all", "fl2v", "ref2va"], description: "\u628A\u89C6\u9891\u6F5C\u53D8\u91CF\u89E3\u7801\u6210\u753B\u9762\u3002FL2VA \u4E0E Ref2VA \u5171\u7528\u3002", optional: false },
  { id: "audioVae", name: "\u97F3\u9891 VAE \xB7 FP32", role: "\u516C\u5171\u7EC4\u4EF6", folder: "vae", filename: "minimax_h3_audio_vae_fp32.safetensors", bytes: 605254808, sha256: "8e505d95dd1561d47abd43d4238fd40d9bb1ae9e147ed0a4cba778d76ae4db48", groups: ["all", "fl2v", "ref2va"], description: "\u628A\u6A21\u578B\u751F\u6210\u7684\u539F\u751F\u8BED\u97F3\u3001\u73AF\u5883\u58F0\u89E3\u7801\u6210\u97F3\u8F68\u3002\u5171\u7528\u3002", optional: false },
  { id: "turbo8Fl2v", name: "FL2VA 8 \u6B65 Turbo LoRA", role: "FL2VA \u52A0\u901F", folder: "loras", filename: "minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors", bytes: 1956193000, sha256: "2339acdf19bfe123f46b971ea35d367a84adb85de43627e1eceafa5a5b2b111e", groups: ["all", "fl2v"], description: "FL2VA \u7684\u5B98\u65B9 8 \u6B65\u84B8\u998F LoRA\uFF0C\u63D2\u4EF6\u4F1A\u81EA\u52A8\u4EE5 fold \u65B9\u5F0F\u52A0\u8F7D\u3002", optional: false },
  { id: "pikaRef2v", name: "Pika6 Ref2VA LoRA", role: "Ref2VA \u52A0\u901F", folder: "loras", filename: "pika_h3_flex_ref2va_v1_bf16.safetensors", bytes: 1956172304, sha256: "de3745ceb7d8d5c20898dd8fa3a05f1c0b00089ccd55297b2a8bab95c766b0e0", groups: ["all", "ref2va"], description: "Ref2VA \u7684 6 \u6B65\u91C7\u6837 LoRA\u3002\u5DF2\u5B9E\u6D4B\u540C\u65F6\u53C2\u8003\u4E3B\u89D2\u4E0E\u9053\u5177\u3002", optional: false },
  { id: "anyflow2Ref2v", name: "AnyFlow2 Ref2VA 4\u6B65 LoRA", role: "Ref2VA \u52A0\u901F", folder: "loras", filename: "anyflow2_h3_ref2va_33b_4step_bf16.safetensors", bytes: 2781163424, sha256: "edd7064a18d9d491be483fae8474800cd3d9a60ef6295c9b2d46493448251262", groups: ["all", "ref2va"], description: "\u53EF\u9009 4 \u6B65\u52A0\u901F LoRA\u3002\u5F53\u524D\u4EC5\u9A8C\u8BC1 480p\u300116:9\u30014 \u79D2\u53C2\u8003\u56FE\u7247\u6210\u7247\uFF1B\u6A21\u578B\u4E2D\u5FC3\u53EF\u5355\u72EC\u4E0B\u8F7D\u548C\u6821\u9A8C\u3002", optional: true, optionalHint: "\u53EF\u9009 4 \u6B65\u5B9E\u9A8C\u914D\u65B9\uFF0C\u53E6\u9700\u7EA6 2.6 GiB\uFF1B\u5F53\u524D\u53EA\u5F00\u653E\u5DF2\u5B9E\u6D4B\u7684 480p\u300116:9\u30014 \u79D2\u56FE\u7247\u53C2\u8003\u3002", downloadUrls: { hfmirror: "https://hf-mirror.com/sfumato-ai/AnyFlow2-H3-safetensors/resolve/main/anyflow2_h3_ref2va_33b_4step_bf16.safetensors?download=true" } },
  { id: "singularityV3Int8", name: "Singularity V3 Ref2VA \u4E3B\u6A21\u578B \xB7 INT8", role: "V3 \u53C2\u8003\u4E3B\u4F53\u5E95\u5EA7", folder: "diffusion_models", filename: "Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors", bytes: 20967647456, sha256: "3aa181e678330a715906865a68e6189fcc1202498092e9b98fe2e7eec095230c", groups: ["all", "ref2va"], description: "\u72EC\u7ACB\u53EF\u9009\u7684\u539F\u751F\u5E95\u5EA7\uFF0C\u4E0D\u52A0\u8F7D LoRA\uFF1BEuler 25 \u6B65\uFF0C\u9501\u5B9A\u53C2\u8003\u4E3B\u4F53\u7684\u7EC6\u8282\u4E0E\u52A8\u4F5C\u3002\u9700 Tela 0.6.1\uFF0C\u751F\u6210\u6BD4 Pika6 \u6162\u3002", optional: true, optionalHint: "\u72EC\u7ACB\u53EF\u9009\u5E95\u5EA7\uFF0C\u9700\u53E6\u4E0B\u8F7D\u7EA6 19.5 GiB\uFF1B\u66F4\u91CD\u89C6\u4E3B\u4F53\u7EC6\u8282\u4E0E\u52A8\u4F5C\uFF0C\u751F\u6210\u66F4\u6162\u3002", downloadUrls: { hfmirror: "https://hf-mirror.com/DataifyResearch/Minimax-h3_Singularity_V3/resolve/main/Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors?download=true" } }
];
const categories = [
  { id: "all", label: "\u5168\u90E8" },
  { id: "fl2v", label: "FL2VA" },
  { id: "ref2va", label: "Ref2VA" },
  { id: "text", label: "\u6587\u672C\u7F16\u7801\u5668" }
];
const sources = {
  modelscope: { label: "ModelScope", url: (item) => "https://modelscope.cn/models/Comfy-Org/MiniMax-H3/resolve/master/" + item.folder + "/" + item.filename },
  hfmirror: { label: "HF-Mirror", url: (item) => "https://hf-mirror.com/Comfy-Org/MiniMax-H3/resolve/main/" + item.folder + "/" + item.filename + "?download=true" }
};
const tasks = [];
const verified = {};
const activeRuns = new Map();
let stopping = false;
let saveTimer = null;

function log(...args) { console.log(new Date().toISOString(), ...args); }
function itemById(id) { return catalog.find((item) => item.id === id); }
function itemSources(item) {
  return Object.entries(sources).filter(([id]) => !item.downloadUrls || item.downloadUrls[id]).map(([id, entry]) => ({ id, label: entry.label }));
}
function sourceUrl(item, source) {
  if (!sources[source]) return null;
  return item.downloadUrls ? item.downloadUrls[source] ?? null : sources[source].url(item);
}
function taskById(id) { return tasks.find((task) => task.id === id); }
function targetPath(item) { return path.join(modelsDir, item.folder, item.filename); }
function partPath(item) { return targetPath(item) + ".part"; }
function currentTextId() { return textQuant === "int8" ? "textInt8" : "textNvfp4"; }
function catalogByFilename(filename) { return catalog.find((item) => item.filename === filename) ?? null; }
function recipeDependencies(recipe) {
  const checkpoint = catalogByFilename(recipe.checkpoint);
  const dependencies = [{ role: "checkpoint", itemId: checkpoint?.id ?? null, filename: recipe.checkpoint }];
  for (const lora of recipe.loras) {
    const item = catalogByFilename(lora.file);
    dependencies.push({ role: "lora", itemId: item?.id ?? null, filename: lora.file, strength: lora.strength, apply: lora.apply });
  }
  for (const id of [currentTextId(), ...sharedRecipeIds]) {
    const item = itemById(id);
    dependencies.push({ role: id === currentTextId() ? "textEncoder" : "vae", itemId: item.id, filename: item.filename });
  }
  return dependencies;
}
function requiredIds() {
  const required = new Set();
  for (const recipe of RECIPE_REGISTRY) {
    if (recipe.verification !== "verified" || recipe.optional) continue;
    for (const dependency of recipeDependencies(recipe)) {
      if (dependency.itemId) required.add(dependency.itemId);
    }
  }
  return catalog.filter((item) => required.has(item.id)).map((item) => item.id);
}
function isActive(task) { return ["queued", "downloading", "verifying"].includes(task.status); }
function publicTask(task) {
  const copy = { ...task };
  if (copy.totalBytes > 0 && copy.downloadedBytes > 0) copy.progress = Math.max(0, Math.min(100, copy.downloadedBytes / copy.totalBytes * 100));
  else copy.progress = 0;
  if (copy.status === "downloading" && copy.speedBps > 0) copy.etaSeconds = Math.max(0, Math.round((copy.totalBytes - copy.downloadedBytes) / copy.speedBps));
  else copy.etaSeconds = null;
  return copy;
}
function persist() {
  try {
    const temporary = statePath + ".tmp";
    fs.writeFileSync(temporary, JSON.stringify({ version: 1, tasks, verified }, null, 2), "utf8");
    fs.renameSync(temporary, statePath);
  } catch (error) { log("\u72B6\u6001\u4FDD\u5B58\u5931\u8D25", error.message); }
}
function schedulePersist() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; persist(); }, 1500);
  if (saveTimer.unref) saveTimer.unref();
}
function loadState() {
  try {
    if (!fs.existsSync(statePath)) return;
    const saved = JSON.parse(fs.readFileSync(statePath, "utf8"));
    if (Array.isArray(saved.tasks)) {
      for (const task of saved.tasks) {
        if (!task || typeof task.id !== "string" || !itemById(task.itemId)) continue;
        if (["queued", "downloading"].includes(task.status)) { task.status = "paused"; task.resumeHint = "\u670D\u52A1\u91CD\u542F\u524D\u672A\u4E0B\u8F7D\u5B8C\uFF0C\u8FDB\u5EA6\u5DF2\u4FDD\u7559"; }
        if (task.status === "verifying") { task.status = "failed"; task.error = "\u670D\u52A1\u91CD\u542F\uFF0C\u6821\u9A8C\u672A\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5"; }
        task.speedBps = 0;
        task.etaSeconds = null;
        tasks.push(task);
      }
    }
    if (saved.verified && typeof saved.verified === "object") Object.assign(verified, saved.verified);
  } catch (error) { log("\u8BFB\u53D6\u5386\u53F2\u4EFB\u52A1\u5931\u8D25", error.message); }
}
function fileInfo(file) {
  try { const info = fs.statSync(file); return info.isFile() ? { exists: true, bytes: info.size } : { exists: true, bytes: 0 }; }
  catch { return { exists: false, bytes: 0 }; }
}
function latestDownloadTask(itemId) {
  let found = null;
  for (const task of tasks) {
    if (task.kind === "download" && task.itemId === itemId) { if (!found || String(task.updatedAt) > String(found.updatedAt)) found = task; }
  }
  return found;
}
function latestTask(itemId) {
  let found = null;
  for (const task of tasks) { if (task.itemId === itemId && (!found || String(task.updatedAt) > String(found.updatedAt))) found = task; }
  return found;
}
function mergedItem(item) {
  const target = targetPath(item);
  const part = partPath(item);
  const finalInfo = fileInfo(target);
  const partInfo = fileInfo(part);
  const task = latestDownloadTask(item.id);
  const activeTask = tasks.find((entry) => entry.itemId === item.id && isActive(entry));
  const installed = finalInfo.exists && finalInfo.bytes === item.bytes;
  let state = "missing";
  if (installed) state = verified[item.id] === item.sha256 ? "verified" : "installed";
  else if (finalInfo.exists) state = "invalid";
  else if (activeTask) state = activeTask.status === "queued" ? "queued" : activeTask.kind === "verify" ? "verifying" : activeTask.status;
  else if (task && ["paused", "failed"].includes(task.status) && partInfo.exists) state = task.status;
  else if (partInfo.exists) state = "partial";
  return { ...item, installed, verified: installed && verified[item.id] === item.sha256, state, required: requiredIds().includes(item.id), target, finalBytes: finalInfo.bytes, partialBytes: partInfo.bytes, task: activeTask ? publicTask(activeTask) : task ? publicTask(task) : null, sources: itemSources(item) };
}
function recipeReadiness(recipe, merged) {
  const byId = new Map(merged.map((item) => [item.id, item]));
  const dependencies = recipeDependencies(recipe).map((dependency) => {
    const item = dependency.itemId ? byId.get(dependency.itemId) : null;
    const state = item ? item.state : "unregistered";
    return {
      ...dependency,
      state,
      installed: item?.installed === true,
      verified: item?.verified === true,
      bytes: item?.bytes ?? null,
      finalBytes: item?.finalBytes ?? null,
      partialBytes: item?.partialBytes ?? null,
    };
  });
  const blockers = dependencies.filter((dependency) => !dependency.verified).map((dependency) => ({
    ...dependency,
    reason: {
      missing: "\u7F3A\u5C11\u6A21\u578B\u6587\u4EF6",
      unregistered: "\u914D\u65B9\u4F9D\u8D56\u672A\u767B\u8BB0\u5230\u6A21\u578B\u76EE\u5F55\uFF0C\u65E0\u6CD5\u4E0B\u8F7D\u6216\u6821\u9A8C",
      installed: "\u5DF2\u5B89\u88C5\uFF0C\u4F46\u5C1A\u672A\u901A\u8FC7 SHA-256 \u6821\u9A8C",
      queued: "\u6B63\u5728\u7B49\u5F85\u4E0B\u8F7D",
      downloading: "\u6B63\u5728\u4E0B\u8F7D",
      verifying: "\u6B63\u5728\u6821\u9A8C SHA-256",
      paused: "\u4E0B\u8F7D\u5DF2\u6682\u505C",
      failed: "\u4E0B\u8F7D\u6216\u6821\u9A8C\u5931\u8D25",
      invalid: "\u6587\u4EF6\u5927\u5C0F\u4E0E\u767B\u8BB0\u503C\u4E0D\u4E00\u81F4",
      partial: "\u53EA\u6709\u672A\u5B8C\u6210\u7684\u7F13\u5B58\uFF0C\u5C1A\u4E0D\u53EF\u7528",
    }[dependency.state] ?? "\u4F9D\u8D56\u672A\u5C31\u7EEA",
  }));
  let state = "ready";
  if (recipe.verification !== "verified") state = "candidate";
  else if (blockers.length) {
    const states = new Set(dependencies.map((dependency) => dependency.state));
    if (["downloading", "queued", "verifying"].some((value) => states.has(value))) state = "preparing";
    else if (states.has("missing") || states.has("unregistered")) state = "missing";
    else if (states.has("installed")) state = "unverified";
    else if (states.has("partial")) state = "partial";
    else if (states.has("invalid")) state = "invalid";
    else if (states.has("paused")) state = "paused";
    else state = "failed";
  }
  return {
    schemaVersion: 1,
    id: recipe.id,
    modelId: recipe.modelId,
    label: recipe.label,
    optional: recipe.optional === true,
    verification: recipe.verification,
    reference: recipe.reference,
    ready: state === "ready",
    state,
    dependencies,
    blockers,
  };
}
function diskInfo() {
  try {
    const info = fs.statfsSync(modelsDir);
    return { freeBytes: Number(info.bavail) * Number(info.bsize || info.bavsize), totalBytes: Number(info.blocks) * Number(info.bsize || info.bavsize) };
  } catch { return null; }
}
function statusPayload() {
  const merged = catalog.map(mergedItem);
  const recipes = RECIPE_REGISTRY.map((recipe) => recipeReadiness(recipe, merged));
  const required = requiredIds();
  const requiredItems = merged.filter((item) => required.includes(item.id));
  return {
    service: "telaModelCenter", version: serviceVersion, pid: process.pid, startedAt,
    modelsDir, textQuant, currentTextId: currentTextId(), requiredIds: required, categories, recipeRegistrySchemaVersion: RECIPE_REGISTRY_DATA.schemaVersion, recipes,
    items: merged, tasks: tasks.map(publicTask), disk: diskInfo(), updatedAt: Date.now(),
    counts: {
      total: merged.length, installed: merged.filter((item) => item.installed).length, verified: merged.filter((item) => item.verified).length,
      missing: merged.filter((item) => !item.installed && !["queued", "downloading", "verifying", "paused", "failed"].includes(item.state)).length,
      requiredMissing: requiredItems.filter((item) => !item.installed).length, requiredInstalled: requiredItems.filter((item) => item.installed).length,
      recipesReady: recipes.filter((recipe) => recipe.ready).length, recipesTotal: recipes.length
    }
  };
}
function createDownloadTask(item, source, resumed = false) {
  const now = Date.now();
  let task = tasks.find((entry) => entry.kind === "download" && entry.itemId === item.id);
  if (!task) {
    task = { id: "download-" + item.id, kind: "download", itemId: item.id, target: targetPath(item), source, status: "queued", totalBytes: item.bytes, downloadedBytes: fileInfo(partPath(item)).bytes, speedBps: 0, etaSeconds: null, createdAt: now, updatedAt: now, error: null };
    tasks.push(task);
  } else {
    task.source = source || task.source || "modelscope";
    task.target = targetPath(item);
    task.totalBytes = item.bytes;
    task.downloadedBytes = fileInfo(partPath(item)).bytes;
    task.status = "queued";
    task.error = null;
    task.resumeHint = resumed ? "\u5DF2\u7EE7\u7EED\u4E0B\u8F7D" : null;
    task.updatedAt = now;
    task.completedAt = null;
    task.sha256 = null;
  }
  if (!sources[task.source]) task.source = "modelscope";
  persist();
  return task;
}
function startDownload(itemId, source = "modelscope") {
  const item = itemById(itemId);
  if (!item) throw httpError(404, "\u6CA1\u6709\u8FD9\u4E2A\u6A21\u578B\uFF1A" + itemId);
  if (!sourceUrl(item, source)) throw httpError(400, "\u8FD9\u4E2A\u6A21\u578B\u4E0D\u652F\u6301\u8BE5\u4E0B\u8F7D\u6E90\uFF1A" + source);
  if (stopping) throw httpError(503, "\u6A21\u578B\u670D\u52A1\u6B63\u5728\u5173\u95ED");
  const finalInfo = fileInfo(targetPath(item));
  if (finalInfo.exists) {
    if (finalInfo.bytes === item.bytes) throw httpError(409, "\u6A21\u578B\u5DF2\u7ECF\u5B89\u88C5\uFF0C\u65E0\u9700\u91CD\u590D\u4E0B\u8F7D");
    throw httpError(409, "\u76EE\u6807\u4F4D\u7F6E\u5DF2\u6709\u5927\u5C0F\u5F02\u5E38\u7684\u6587\u4EF6\uFF0C\u8BF7\u5148\u624B\u52A8\u5904\u7406\uFF1A" + targetPath(item));
  }
  const existing = tasks.find((entry) => entry.itemId === itemId && isActive(entry));
  if (existing) return existing;
  const old = tasks.find((entry) => entry.kind === "download" && entry.itemId === itemId);
  const task = createDownloadTask(item, source, Boolean(old && ["paused", "failed"].includes(old.status)));
  pump();
  return task;
}
function startMissing(source = "modelscope") {
  if (!sources[source]) throw httpError(400, "\u672A\u77E5\u4E0B\u8F7D\u6E90\uFF1A" + source);
  const started = [];
  for (const id of requiredIds()) {
    const item = itemById(id);
    const info = fileInfo(targetPath(item));
    if (info.exists && info.bytes === item.bytes) continue;
    if (info.exists) continue;
    if (tasks.some((task) => task.itemId === id && isActive(task))) continue;
    const old = tasks.find((entry) => entry.kind === "download" && entry.itemId === id);
    if (old && old.status === "paused") continue;
    try { started.push(startDownload(id, source)); } catch (error) { log("\u521B\u5EFA\u4E0B\u8F7D\u5931\u8D25", id, error.message); }
  }
  return started;
}
function pump() {
  if (stopping) return;
  let running = 0;
  for (const task of tasks) if (task.kind === "download" && task.status === "downloading") running++;
  for (const task of tasks) {
    if (running >= maxConnections) break;
    if (task.kind !== "download" || task.status !== "queued") continue;
    const item = itemById(task.itemId);
    if (!item) continue;
    task.status = "downloading";
    task.updatedAt = Date.now();
    running++;
    runDownload(task, item).catch((error) => log("\u4E0B\u8F7D\u7EBF\u7A0B\u5F02\u5E38", task.id, error.stack || error.message));
  }
  persist();
}
function httpError(status, message) { const error = new Error(message); error.status = status; return error; }
function parseRange(header) { const match = /^bytes (\\d+)-(\\d+)\\/(\\d+|\\*)$/i.exec(String(header || "").trim()); return match ? { start: Number(match[1]), end: Number(match[2]), total: match[3] === "*" ? null : Number(match[3]) } : null; }
async function runDownload(task, item) {
  const controller = new AbortController();
  activeRuns.set(task.id, controller);
  const part = partPath(item);
  let handle = null;
  let lastAt = Date.now();
  let lastBytes = task.downloadedBytes;
  try {
    fs.mkdirSync(path.dirname(part), { recursive: true });
    const partInfo = fileInfo(part);
    if (partInfo.bytes > item.bytes) throw new Error("\u65AD\u70B9\u6587\u4EF6\u6BD4\u5B98\u65B9\u5927\u5C0F\u66F4\u5927\uFF0C\u5DF2\u505C\u6B62\uFF0C\u8BF7\u53D6\u6D88\u540E\u91CD\u8BD5");
    let offset = partInfo.bytes;
    task.downloadedBytes = offset;
    task.totalBytes = item.bytes;
    task.speedBps = 0;
    const url = sourceUrl(item, task.source);
    if (!url) throw new Error("\u8FD9\u4E2A\u6A21\u578B\u4E0D\u652F\u6301\u5F53\u524D\u4E0B\u8F7D\u6E90\uFF1A" + task.source);
    const headers = { "User-Agent": "tela-for-toonflow-model-center/1.0", "Accept-Encoding": "identity" };
    if (offset > 0) headers.Range = "bytes=" + offset + "-";
    const response = await fetch(url, { headers, redirect: "follow", signal: controller.signal });
    if (![200, 206].includes(response.status) || !response.body) throw new Error("\u4E0B\u8F7D\u6E90\u8FD4\u56DE HTTP " + response.status);
    let total;
    if (response.status === 206) {
      const range = parseRange(response.headers.get("content-range"));
      if (!range || range.start !== offset) throw new Error("\u4E0B\u8F7D\u6E90\u8FD4\u56DE\u7684\u65AD\u70B9\u8303\u56F4\u4E0D\u6B63\u786E\uFF1A" + response.headers.get("content-range"));
      total = range.total;
    } else {
      if (offset > 0) throw new Error("\u4E0B\u8F7D\u6E90\u672A\u6309\u65AD\u70B9\u7EED\u4F20\u8BF7\u6C42\u8FD4\u56DE\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u6216\u5207\u6362\u4E0B\u8F7D\u6E90");
      total = Number(response.headers.get("content-length"));
      if (response.headers.get("content-encoding") && response.headers.get("content-encoding") !== "identity") throw new Error("\u4E0B\u8F7D\u6E90\u542F\u7528\u4E86\u538B\u7F29\u4F20\u8F93\uFF0C\u65E0\u6CD5\u6821\u9A8C\u65AD\u70B9\uFF0C\u8BF7\u5207\u6362\u4E0B\u8F7D\u6E90");
    }
    if (!Number.isFinite(total) || total !== item.bytes) throw new Error("\u8FDC\u7A0B\u6587\u4EF6\u5927\u5C0F " + total + " \u4E0E\u5B98\u65B9\u76EE\u5F55 " + item.bytes + " \u4E0D\u7B26\uFF0C\u5DF2\u62D2\u7EDD\u5199\u5165");
    task.sourceTotalBytes = total;
    task.status = "downloading";
    task.updatedAt = Date.now();
    handle = await fs.promises.open(part, "a");
    let received = 0;
    const reader = response.body.getReader();
    while (true) {
      if (task.status !== "downloading" || stopping) break;
      const chunk = await reader.read();
      if (chunk.done) break;
      const bytes = Buffer.from(chunk.value);
      if (!bytes.length) continue;
      if (offset + received + bytes.length > total) { try { await reader.cancel(); } catch {} throw new Error("\u4E0B\u8F7D\u6E90\u8FD4\u56DE\u7684\u6570\u636E\u8D85\u8FC7\u58F0\u660E\u5927\u5C0F\uFF0C\u5DF2\u505C\u6B62"); }
      await handle.write(bytes, 0, bytes.length);
      received += bytes.length;
      task.downloadedBytes = offset + received;
      task.updatedAt = Date.now();
      const now = Date.now();
      if (now - lastAt >= 750) {
        const instant = (task.downloadedBytes - lastBytes) * 1000 / (now - lastAt);
        task.speedBps = task.speedBps > 0 ? task.speedBps * 0.65 + instant * 0.35 : instant;
        lastAt = now;
        lastBytes = task.downloadedBytes;
        schedulePersist();
      }
    }
    if (task.status !== "downloading") return;
    await handle.close(); handle = null;
    if (task.downloadedBytes !== total) throw new Error("\u8FDE\u63A5\u63D0\u524D\u7ED3\u675F\uFF0C\u5DF2\u4FDD\u5B58 " + task.downloadedBytes + " \u5B57\u8282\uFF0C\u53EF\u7EE7\u7EED\u7EED\u4F20");
    task.status = "verifying";
    task.phaseLabel = "\u4E0B\u8F7D\u5B8C\u6210\uFF0C\u6B63\u5728\u6821\u9A8C SHA-256";
    task.speedBps = 0;
    task.updatedAt = Date.now();
    const digest = await hashFile(part, () => {
      task.phaseLabel = "\u6B63\u5728\u6821\u9A8C SHA-256";
      task.updatedAt = Date.now();
    });
    if (digest !== item.sha256) {
      fs.rmSync(part, { force: true });
      throw new Error("SHA-256 \u4E0E\u5B98\u65B9\u6587\u4EF6\u4E0D\u4E00\u81F4\uFF0C\u635F\u574F\u7684\u7F13\u5B58\u5DF2\u6E05\u9664\uFF0C\u8BF7\u91CD\u65B0\u4E0B\u8F7D");
    }
    if (fileInfo(targetPath(item)).exists) throw new Error("\u76EE\u6807\u6587\u4EF6\u5728\u4E0B\u8F7D\u671F\u95F4\u51FA\u73B0\uFF0C\u5DF2\u4FDD\u7559\u6821\u9A8C\u901A\u8FC7\u7684\u7F13\u5B58\uFF0C\u8BF7\u624B\u5DE5\u6838\u5BF9\uFF1A" + part);
    fs.renameSync(part, targetPath(item));
    verified[item.id] = digest;
    task.status = "completed";
    task.downloadedBytes = total;
    task.sha256 = digest;
    task.completedAt = Date.now();
    task.updatedAt = Date.now();
    task.error = null;
    delete task.phaseLabel;
    log("\u4E0B\u8F7D\u5B8C\u6210\u5E76\u6821\u9A8C", item.id, digest);
  } catch (error) {
    if (handle) { try { await handle.close(); } catch {} }
    if (task.status === "paused" || task.status === "cancelled") { /* \u7528\u6237\u64CD\u4F5C\uFF0C\u4E0D\u8BB0\u5931\u8D25 */ }
    else {
      task.status = "failed";
      task.error = error.name === "AbortError" ? "\u4E0B\u8F7D\u8FDE\u63A5\u4E2D\u65AD\uFF0C\u53EF\u7EE7\u7EED\u7EED\u4F20" : (error.message || String(error));
      task.updatedAt = Date.now();
      task.speedBps = 0;
      log("\u4E0B\u8F7D\u5931\u8D25", item.id, task.error);
    }
  } finally {
    activeRuns.delete(task.id);
    persist();
    if (!stopping) pump();
  }
}
async function hashFile(file, onChunk) {
  const hash = createHash("sha256");
  const stream = fs.createReadStream(file, { highWaterMark: 4 * 1024 * 1024 });
  let bytes = 0;
  for await (const chunk of stream) { hash.update(chunk); bytes += chunk.length; if (onChunk) onChunk(bytes); }
  if (bytes !== fileInfo(file).bytes) throw new Error("\u6587\u4EF6\u8BFB\u53D6\u957F\u5EA6\u53D8\u5316\uFF0C\u8BF7\u91CD\u8BD5\u6821\u9A8C");
  return hash.digest("hex");
}
function pauseDownload(id) {
  const task = taskById(id);
  if (!task || task.kind !== "download") throw httpError(404, "\u6CA1\u6709\u8FD9\u4E2A\u4E0B\u8F7D\u4EFB\u52A1");
  if (!["queued", "downloading"].includes(task.status)) throw httpError(409, "\u5F53\u524D\u4EFB\u52A1\u4E0D\u80FD\u6682\u505C");
  task.status = "paused";
  task.resumeHint = "\u5DF2\u6682\u505C\uFF0C\u8FDB\u5EA6\u4FDD\u7559";
  task.updatedAt = Date.now();
  task.speedBps = 0;
  const controller = activeRuns.get(id);
  if (controller) controller.abort();
  persist();
  return task;
}
function resumeDownload(id) {
  const task = taskById(id);
  if (!task || task.kind !== "download") throw httpError(404, "\u6CA1\u6709\u8FD9\u4E2A\u4E0B\u8F7D\u4EFB\u52A1");
  if (!["paused", "failed"].includes(task.status)) throw httpError(409, "\u5F53\u524D\u4EFB\u52A1\u4E0D\u9700\u8981\u7EE7\u7EED");
  const item = itemById(task.itemId);
  if (fileInfo(targetPath(item)).exists) throw httpError(409, "\u76EE\u6807\u4F4D\u7F6E\u5DF2\u6709\u6587\u4EF6\uFF0C\u8BF7\u6838\u5BF9\u540E\u518D\u8BD5");
  task.status = "queued";
  task.error = null;
  task.resumeHint = "\u6B63\u5728\u7EE7\u7EED\u4E0B\u8F7D";
  task.updatedAt = Date.now();
  persist();
  pump();
  return task;
}
async function cancelDownload(id) {
  const task = taskById(id);
  if (!task || task.kind !== "download") throw httpError(404, "\u6CA1\u6709\u8FD9\u4E2A\u4E0B\u8F7D\u4EFB\u52A1");
  if (!["queued", "downloading", "paused", "failed"].includes(task.status)) throw httpError(409, "\u5F53\u524D\u4EFB\u52A1\u4E0D\u80FD\u53D6\u6D88");
  task.status = "cancelled";
  task.error = null;
  task.resumeHint = "\u5DF2\u53D6\u6D88\u5E76\u6E05\u9664\u672A\u5B8C\u6210\u7F13\u5B58";
  task.speedBps = 0;
  task.updatedAt = Date.now();
  const controller = activeRuns.get(id);
  if (controller) controller.abort();
  await new Promise((resolve) => setTimeout(resolve, 120));
  const item = itemById(task.itemId);
  try { fs.rmSync(partPath(item), { force: true }); } catch (error) { log("\u6E05\u7406\u7F13\u5B58\u5931\u8D25", error.message); }
  persist();
  return task;
}
function dismissTask(id) {
  const index = tasks.findIndex((task) => task.id === id);
  if (index < 0) throw httpError(404, "\u6CA1\u6709\u8FD9\u4E2A\u4EFB\u52A1");
  const task = tasks[index];
  if (isActive(task)) throw httpError(409, "\u4EFB\u52A1\u8FD8\u5728\u8FD0\u884C\uFF0C\u8BF7\u5148\u6682\u505C\u6216\u53D6\u6D88");
  if (task.kind === "download" && ["paused", "failed", "cancelled"].includes(task.status)) {
    const item = itemById(task.itemId);
    try { fs.rmSync(partPath(item), { force: true }); } catch {}
  }
  tasks.splice(index, 1);
  persist();
  return task;
}
async function startVerify(itemId) {
  const item = itemById(itemId);
  if (!item) throw httpError(404, "\u6CA1\u6709\u8FD9\u4E2A\u6A21\u578B\uFF1A" + itemId);
  const target = targetPath(item);
  const info = fileInfo(target);
  if (!info.exists || info.bytes !== item.bytes) throw httpError(409, "\u6587\u4EF6\u5C1A\u672A\u5B8C\u6574\u5B89\u88C5\uFF0C\u4E0D\u80FD\u6821\u9A8C");
  const existing = tasks.find((task) => task.kind === "verify" && task.itemId === itemId && isActive(task));
  if (existing) return existing;
  const now = Date.now();
  const task = { id: "verify-" + itemId + "-" + now.toString(36), kind: "verify", itemId, target, status: "verifying", totalBytes: item.bytes, downloadedBytes: 0, speedBps: 0, etaSeconds: null, createdAt: now, updatedAt: now, error: null };
  tasks.push(task);
  persist();
  void verifyExisting(task, item).catch((error) => log("\u6821\u9A8C\u5931\u8D25", itemId, error.stack || error.message));
  return task;
}
async function verifyExisting(task, item) {
  let lastAt = Date.now();
  let lastBytes = 0;
  let lastSave = 0;
  try {
    await new Promise((resolve, reject) => {
      const hash = createHash("sha256");
      const stream = fs.createReadStream(targetPath(item), { highWaterMark: 4 * 1024 * 1024 });
      stream.on("data", (chunk) => {
        hash.update(chunk);
        task.downloadedBytes += chunk.length;
        const now = Date.now();
        if (now - lastAt >= 750) { const instant = (task.downloadedBytes - lastBytes) * 1000 / (now - lastAt); task.speedBps = task.speedBps > 0 ? task.speedBps * 0.65 + instant * 0.35 : instant; lastAt = now; lastBytes = task.downloadedBytes; task.updatedAt = now; }
        if (now - lastSave > 5000) { lastSave = now; schedulePersist(); }
      });
      stream.on("error", reject);
      stream.on("end", () => { const digest = hash.digest("hex"); if (digest === item.sha256) resolve(digest); else reject(new Error("SHA-256 \u4E0D\u5339\u914D\uFF0C\u6587\u4EF6\u4E0E\u5B98\u65B9\u7248\u672C\u4E0D\u4E00\u81F4")); });
    });
    verified[item.id] = item.sha256;
    task.status = "completed";
    task.sha256 = item.sha256;
    task.downloadedBytes = item.bytes;
    task.completedAt = Date.now();
    task.updatedAt = Date.now();
    task.error = null;
    log("\u5DF2\u6821\u9A8C", item.id, item.sha256);
  } catch (error) {
    task.status = "failed";
    task.error = error.message || String(error);
    task.updatedAt = Date.now();
    task.speedBps = 0;
    delete verified[item.id];
  }
  persist();
}
async function updateConfig(body) {
  if (body.textQuant && ["nvfp4a8", "int8", "auto"].includes(body.textQuant)) textQuant = body.textQuant;
  if (body.modelsDir && typeof body.modelsDir === "string") {
    const next = path.resolve(body.modelsDir);
    if (next !== modelsDir) {
      if (tasks.some(isActive)) throw httpError(409, "\u6709\u4E0B\u8F7D\u4EFB\u52A1\u6B63\u5728\u8FD0\u884C\uFF0C\u6682\u65F6\u4E0D\u80FD\u5207\u6362\u6A21\u578B\u76EE\u5F55");
      modelsDir = next;
    }
  }
  fs.mkdirSync(modelsDir, { recursive: true });
  return statusPayload();
}
let startedAt = new Date().toISOString();
function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" });
  res.end(payload);
}
async function readBody(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) { length += chunk.length; if (length > 1024 * 1024) throw httpError(413, "\u8BF7\u6C42\u4F53\u8FC7\u5927"); chunks.push(chunk); }
  if (!chunks.length) return {};
  try { const value = JSON.parse(Buffer.concat(chunks).toString("utf8")); if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("not object"); return value; }
  catch { throw httpError(400, "\u8BF7\u6C42\u4F53\u5FC5\u987B\u662F JSON \u5BF9\u8C61"); }
}
async function handle(req, res) {
  if (req.method === "OPTIONS") { res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS", "Access-Control-Allow-Headers": "content-type,x-tela-model-client", "Access-Control-Max-Age": "600" }); res.end(); return; }
  if (req.headers[clientHeader] !== "v1") throw httpError(403, "\u7F3A\u5C11 Tela \u6A21\u578B\u4E2D\u5FC3\u5BA2\u6237\u7AEF\u6807\u8BC6");
  const url = new URL(req.url, "http://127.0.0.1");
  const route = url.pathname;
  if (req.method === "GET" && route === "/api/status") { json(res, 200, { ok: true, ...statusPayload() }); return; }
  if (req.method === "GET" && route === "/api/health") { json(res, 200, { ok: true, service: "telaModelCenter", version: serviceVersion, pid: process.pid }); return; }
  if (req.method === "PUT" && route === "/api/config") { const body = await readBody(req); json(res, 200, { ok: true, ...await updateConfig(body) }); return; }
  if (req.method === "POST" && route === "/api/downloads") {
    const body = await readBody(req);
    if (!body.itemId || typeof body.itemId !== "string") throw httpError(400, "\u7F3A\u5C11 itemId");
    const task = startDownload(body.itemId, body.source || "modelscope");
    json(res, 202, { ok: true, task: publicTask(task), ...statusPayload() }); return;
  }
  if (req.method === "POST" && route === "/api/downloads/missing") {
    const body = await readBody(req); const started = startMissing(body.source || "modelscope");
    json(res, 202, { ok: true, started: started.map(publicTask), ...statusPayload() }); return;
  }
  const taskMatch = /^\\/api\\/downloads\\/([^/]+)(?:\\/(pause|resume|cancel))?$/.exec(route);
  if (taskMatch) {
    const id = decodeURIComponent(taskMatch[1]); const action = taskMatch[2];
    if (req.method === "POST" && action === "pause") { const task = pauseDownload(id); json(res, 200, { ok: true, task: publicTask(task) }); return; }
    if (req.method === "POST" && action === "resume") { const task = resumeDownload(id); json(res, 200, { ok: true, task: publicTask(task) }); return; }
    if (req.method === "POST" && action === "cancel") { const task = await cancelDownload(id); json(res, 200, { ok: true, task: publicTask(task) }); return; }
    if (req.method === "DELETE" && !action) { const task = dismissTask(id); json(res, 200, { ok: true, task: publicTask(task) }); return; }
  }
  if (req.method === "POST" && route === "/api/verify") { const body = await readBody(req); if (!body.itemId) throw httpError(400, "\u7F3A\u5C11 itemId"); const task = await startVerify(body.itemId); json(res, 202, { ok: true, task: publicTask(task) }); return; }
  if (req.method === "POST" && route === "/api/shutdown") { json(res, 200, { ok: true, stopping: true }); setTimeout(() => { void stop(); }, 30); return; }
  throw httpError(404, "\u63A5\u53E3\u4E0D\u5B58\u5728");
}
async function stop() {
  if (stopping) return;
  stopping = true;
  for (const task of tasks) {
    if (task.kind === "download" && ["queued", "downloading"].includes(task.status)) { task.status = "paused"; task.resumeHint = "\u670D\u52A1\u5DF2\u505C\u6B62\uFF0C\u8FDB\u5EA6\u4FDD\u7559"; task.speedBps = 0; task.updatedAt = Date.now(); }
    if (task.kind === "verify" && task.status === "verifying") { task.status = "failed"; task.error = "\u670D\u52A1\u5DF2\u505C\u6B62\uFF0C\u6821\u9A8C\u672A\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5"; }
  }
  for (const controller of activeRuns.values()) { try { controller.abort(); } catch {} }
  await new Promise((resolve) => setTimeout(resolve, 250));
  persist();
  try { server.close(); } catch {}
  setTimeout(() => process.exit(0), 50);
}
const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    const status = Number(error.status) || 500;
    if (status >= 500) log("\u8BF7\u6C42\u5931\u8D25", req.method, req.url, error.stack || error.message);
    if (!res.headersSent) json(res, status, { ok: false, error: error.message || "\u6A21\u578B\u670D\u52A1\u5185\u90E8\u9519\u8BEF" });
    else { try { res.end(); } catch {} }
  });
});
loadState();
fs.mkdirSync(modelsDir, { recursive: true });
server.on("error", (error) => { log("\u6A21\u578B\u670D\u52A1\u542F\u52A8\u5931\u8D25", error.message); process.exit(1); });
server.listen(port, "127.0.0.1", () => { startedAt = new Date().toISOString(); log("Tela \u6A21\u578B\u4E2D\u5FC3\u540E\u53F0\u5DF2\u542F\u52A8", { port, pid: process.pid, modelsDir, textQuant, restoredTasks: tasks.length }); });
process.on("SIGTERM", () => { void stop(); });
process.on("SIGINT", () => { void stop(); });
process.on("uncaughtException", (error) => log("\u672A\u6355\u83B7\u5F02\u5E38", error.stack || error.message));
process.on("unhandledRejection", (error) => log("\u672A\u5904\u7406 Promise \u5F02\u5E38", error && (error.stack || error.message) || String(error)));
`;var ee=[4,5,6,7,8,9,10,11,12,13,14,15],te=["480p","768p"],ne=["16:9","9:16","1:1","4:3","3:4"],re=[{schemaVersion:1,id:"fl2va-turbo8",modelId:"h3Fl2vaTurbo8",label:"MiniMax H3 Turbo8\uFF08\u5E26\u539F\u751F\u97F3\u9891\uFF09",description:"FL2VA INT8 + 8 \u6B65 FL2V Turbo LoRA\uFF1B\u6587\u5B57\u3001\u9996\u5E27\u548C\u5C3E\u5E27\u6A21\u5F0F\u3002",verification:"verified",reference:!1,modes:["text","endFrameOptional","startFrameOptional"],checkpoint:"minimax_h3_fl2va_pruned_int8_convrot.safetensors",loras:[{file:"minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors",strength:1,apply:"fold"}],sampler:"euler",steps:8,cfg:1,shift:"6/3",knots:"1.0,0.976744,0.947368,0.909091,0.857143,0.782609,0.666667,0.461538,0.0",audio:"generate",durations:ee,resolutions:te,ratios:ne},{schemaVersion:1,id:"ref2va-pika6",modelId:"h3Ref2vaPika6",label:"MiniMax H3 Ref2VA Pika6\uFF08\u53C2\u8003\u4E3B\u4F53 \xB7 \u539F\u751F\u97F3\u9891\uFF09",description:"Ref2VA INT8 + Pika flex LoRA\uFF1BLCM 6 \u6B65\uFF0C\u63A5\u53D7\u53C2\u8003\u56FE\u7247\uFF0C\u4EE5\u53CA 1 \u4E2A\u53C2\u8003\u89C6\u9891\u6216 1 \u6BB5\u53C2\u8003\u97F3\u9891\u3002\u6709\u53C2\u8003\u89C6\u9891\u4E14\u6CA1\u6709\u72EC\u7ACB\u97F3\u9891\u65F6\u4FDD\u7559\u89C6\u9891\u539F\u58F0\u3002",verification:"verified",reference:!0,modes:[["imageReference:16"],["imageReference:16","videoReference:1","audioReference:1"]],checkpoint:"minimax_h3_ref2va_pruned_int8_convrot.safetensors",loras:[{file:"pika_h3_flex_ref2va_v1_bf16.safetensors",strength:1,apply:"fold"}],sampler:"lcm",steps:6,cfg:1,shift:"12/3",knots:"1.0,0.972973,0.923077,0.8,0.571429,0.333333,0.0",audio:"generate",durations:ee,resolutions:te,ratios:ne,maxReferenceImages:16,maxReferenceVideos:1,maxReferenceAudios:1,referenceSize:"0.92mp"},{schemaVersion:1,id:"ref2va-singularity-v3",modelId:"h3Ref2vaSingularityV3",label:"MiniMax H3 Ref2VA Singularity V3\uFF08\u53C2\u8003\u4E3B\u4F53 \xB7 \u539F\u751F\u97F3\u9891\uFF09",description:"\u72EC\u7ACB\u53EF\u9009\u7684\u539F\u751F\u5E95\u5EA7\uFF0C\u4E0D\u52A0\u8F7D LoRA\uFF1BEuler 25 \u6B65\uFF0C\u63A5\u53D7 1\u201316 \u5F20\u53C2\u8003\u56FE\u7247\u3002",verification:"verified",optional:!0,reference:!0,modes:[["imageReference:16"]],checkpoint:"Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors",loras:[],sampler:"euler",steps:25,cfg:1,shift:"6/3",audio:"generate",durations:ee,resolutions:te,ratios:ne,maxReferenceImages:16,referenceSize:"0.92mp"},{schemaVersion:1,id:"ref2va-anyflow2-4step",modelId:"h3Ref2vaAnyFlow2Step4",label:"MiniMax H3 Ref2VA AnyFlow2 4\u6B65\uFF08\u53C2\u8003\u4E3B\u4F53 \xB7 \u539F\u751F\u97F3\u9891\uFF09",description:"Ref2VA INT8 + AnyFlow2 4\u6B65 LoRA\uFF1B\u4EC5\u5F00\u653E\u5DF2\u5B9E\u6D4B\u7684 480p\u300116:9\u30014 \u79D2\u4E0E\u53C2\u8003\u56FE\u7247\u8F93\u5165\u3002Euler 4 \u6B65\uFF0CCFG 1\u3002",verification:"verified",optional:!0,reference:!0,modes:[["imageReference:16"]],checkpoint:"minimax_h3_ref2va_pruned_int8_convrot.safetensors",loras:[{file:"anyflow2_h3_ref2va_33b_4step_bf16.safetensors",strength:1,apply:"fold"}],sampler:"euler",steps:4,cfg:1,shift:"12/3",audio:"generate",durations:[4],resolutions:["480p"],ratios:["16:9"],maxReferenceImages:16,referenceSize:"0.92mp"}],V=["minimax_h3_fl2v_turbo_8step_v1.0_768p_comfyui_bf16.safetensors","minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors"];function Le(e){let r=new Set,n=new Set;for(let t of e){if(t.schemaVersion!==1)throw Error(`\u914D\u65B9 ${t.id} \u7684 schemaVersion \u5FC5\u987B\u4E3A 1\u3002`);if(r.has(t.id))throw Error(`\u914D\u65B9 id \u91CD\u590D\uFF1A${t.id}`);if(n.has(t.modelId))throw Error(`\u914D\u65B9 modelId \u91CD\u590D\uFF1A${t.modelId}`);if(r.add(t.id),n.add(t.modelId),!t.label.trim()||!t.checkpoint.trim())throw Error(`\u914D\u65B9 ${t.id} \u7F3A\u5C11\u540D\u79F0\u6216\u6A21\u578B\u6587\u4EF6\u3002`);if(!Array.isArray(t.loras))throw Error(`\u914D\u65B9 ${t.id} \u7684 LoRA \u5217\u8868\u65E0\u6548\u3002`);for(let o of t.loras){if(!o.file.trim()||!Number.isFinite(o.strength)||o.strength<=0)throw Error(`\u914D\u65B9 ${t.id} \u7684 LoRA \u58F0\u660E\u65E0\u6548\u3002`);if(!["fold","branch","ref"].includes(o.apply))throw Error(`\u914D\u65B9 ${t.id} \u7684 LoRA \u6302\u8F7D\u65B9\u5F0F\u65E0\u6548\u3002`)}if(!Number.isInteger(t.steps)||t.steps<1||!Number.isFinite(t.cfg))throw Error(`\u914D\u65B9 ${t.id} \u7684\u91C7\u6837\u6B65\u6570\u6216 CFG \u65E0\u6548\u3002`);if(!t.durations.length||!t.resolutions.length||!t.ratios.length)throw Error(`\u914D\u65B9 ${t.id} \u7F3A\u5C11\u65F6\u957F\u3001\u6E05\u6670\u5EA6\u6216\u753B\u5E45\u8303\u56F4\u3002`);if(t.reference&&(!t.maxReferenceImages||!t.referenceSize))throw Error(`\u53C2\u8003\u6A21\u5F0F\u914D\u65B9 ${t.id} \u5FC5\u987B\u58F0\u660E\u6700\u5927\u53C2\u8003\u6570\u4E0E\u53C2\u8003\u5C3A\u5BF8\u3002`);for(let[o,i]of[["\u53C2\u8003\u56FE\u7247\u6570",t.maxReferenceImages],["\u53C2\u8003\u89C6\u9891\u6570",t.maxReferenceVideos],["\u53C2\u8003\u97F3\u9891\u6570",t.maxReferenceAudios]])if(i!==void 0&&(!Number.isInteger(i)||i<1))throw Error(`\u914D\u65B9 ${t.id} \u7684${o}\u5FC5\u987B\u4E3A\u6B63\u6574\u6570\u3002`)}}Le(re);var De="telaLocalH3.ts",F="telaLocalH3",Q=re.filter((e)=>e.verification==="verified"),be=Q.map((e)=>e.modelId),Ve=18765,Be=18766,je="x-tela-model-client",w=process.platform==="win32",ye={nvfp4a8:"qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors",int8:"qwen3vl_32b_minimax_h3_int8_convrot.safetensors"},Ce=(e)=>JSON.stringify(e),q=(e)=>new Promise((r)=>setTimeout(r,e));function we(e){let r=e&&typeof e==="object"&&!Array.isArray(e)?e:{},n=(g)=>{let p=r[g];if(p===void 0||p===null)return"";if(typeof p!=="string")throw Error(`\u914D\u7F6E\u9879 ${g} \u5FC5\u987B\u662F\u5B57\u7B26\u4E32`);return p.trim()},t=n("telaExe"),o=n("modelsDir"),i=n("ffmpegDir"),s=r.port===void 0||r.port===null||r.port===""?Ve:r.port,a=typeof s==="string"?Number(s.trim()):s;if(typeof a!=="number"||!Number.isInteger(a)||a<1024||a>65535)throw Error("Tela \u670D\u52A1\u7AEF\u53E3\u5FC5\u987B\u662F 1024\u201365535 \u7684\u6574\u6570\u3002");let l=r.modelPort===void 0||r.modelPort===null||r.modelPort===""?Be:r.modelPort,c=typeof l==="string"?Number(l.trim()):l;if(typeof c!=="number"||!Number.isInteger(c)||c<1024||c>65535)throw Error("\u6A21\u578B\u4E2D\u5FC3\u7AEF\u53E3\u5FC5\u987B\u662F 1024\u201365535 \u7684\u6574\u6570\u3002");if(c===a)throw Error("\u6A21\u578B\u4E2D\u5FC3\u7AEF\u53E3\u4E0D\u80FD\u4E0E Tela \u89C6\u9891\u670D\u52A1\u7AEF\u53E3\u76F8\u540C\u3002");let u=r.textQuant===void 0||r.textQuant===null||r.textQuant===""?"nvfp4a8":r.textQuant;if(u!=="nvfp4a8"&&u!=="int8"&&u!=="auto")throw Error("\u6587\u672C\u7F16\u7801\u5668\u91CF\u5316\u53EA\u652F\u6301 nvfp4a8\u3001int8 \u6216 auto\u3002");let d=r.sparkEnabled===void 0||r.sparkEnabled===null?!0:r.sparkEnabled;if(typeof d!=="boolean")throw Error("sparkEnabled \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002");return{telaExe:t,modelsDir:o,ffmpegDir:i,port:a,modelPort:c,textQuant:u,sparkEnabled:d}}function k(){let e=process.env.TELA_FOR_TOONFLOW_HOME?.trim();return e?f.resolve(e):f.join(G.homedir(),".telaForToonflow")}function M(e){return f.join(e,"server.json")}function ue(e){return f.join(e,"tela-server.log")}function L(e,r){return f.resolve(e,r)}function xe(e){let r=ce(w?"where.exe":"which",[e],{encoding:"utf8",windowsHide:!0,timeout:5000});if(r.status!==0)return null;return String(r.stdout??"").replace(/^\uFEFF/,"").split(/\r?\n/).map((t)=>t.trim()).filter(Boolean).find((t)=>E(t))??null}function _e(e,r){if(e.telaExe){let s=L(r,e.telaExe);if(!E(s)||!H(s).isFile())throw Error(`\u627E\u4E0D\u5230\u914D\u7F6E\u7684 Tela \u53EF\u6267\u884C\u6587\u4EF6\uFF1A${s}\u3002\u8BF7\u68C0\u67E5\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u7684\u300CTela \u53EF\u6267\u884C\u6587\u4EF6\u300D\u8DEF\u5F84\u3002`);return s}let n=[],t=process.env.TELA_EXE?.trim();if(t)n.push(L(r,t));let o=xe(w?"tela.exe":"tela");if(o)n.push(o);if(w){let s=process.env.LOCALAPPDATA,a=process.env.ProgramFiles;if(s)n.push(f.join(s,"tela","app","bin","tela.exe")),n.push(f.join(s,"tela","bin","tela.exe"));if(a)n.push(f.join(a,"tela","app","bin","tela.exe"));n.push(f.join(G.homedir(),".tela","app","bin","tela.exe"))}else n.push("/usr/local/bin/tela","/usr/bin/tela",f.join(G.homedir(),".tela","bin","tela"));let i=n.find((s)=>E(s)&&H(s).isFile());if(i)return i;throw Error("\u627E\u4E0D\u5230 Tela \u53EF\u6267\u884C\u6587\u4EF6\u3002\u8BF7\u5B89\u88C5 Tela\uFF0C\u6216\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199 tela.exe \u7684\u5B8C\u6574\u8DEF\u5F84\u3002")}function Y(e,r){if(e.modelsDir){let s=L(r,e.modelsDir);if(!E(s)||!H(s).isDirectory())throw Error(`\u627E\u4E0D\u5230\u914D\u7F6E\u7684 Tela \u6A21\u578B\u76EE\u5F55\uFF1A${s}\u3002\u8BF7\u68C0\u67E5\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u7684\u300C\u6A21\u578B\u76EE\u5F55\u300D\u3002`);return s}let n=[],t=process.env.TELA_MODELS?.trim();if(t)n.push(L(r,t));n.push(f.join(G.homedir(),".tela","models"));let o=process.env.LOCALAPPDATA;if(o)n.push(f.join(o,"tela","models"));let i=n.find((s)=>E(s)&&H(s).isDirectory());if(i)return i;throw Error("\u627E\u4E0D\u5230 Tela \u6A21\u578B\u76EE\u5F55\u3002\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u5305\u542B diffusion_models\u3001text_encoders\u3001vae\u3001loras \u7684\u6A21\u578B\u6839\u76EE\u5F55\u3002")}function Ie(e,r){let n=[];if(e.ffmpegDir){let a=L(r,e.ffmpegDir),l=/\.(exe|cmd|bat)$/i.test(a);if(n.push(l?f.dirname(a):a),!l)n.push(f.join(a,"bin"))}let t=xe(w?"ffmpeg.exe":"ffmpeg");if(t)n.push(f.dirname(t));if(E(process.execPath)){let a=f.resolve(f.dirname(process.execPath),"..","..","data","ffmpeg");n.push(f.join(a,"bin"),a)}if(w){let a=process.env.LOCALAPPDATA;if(a)n.push(f.join(a,"toonflow","data","ffmpeg","bin"))}let o=w?"ffmpeg.exe":"ffmpeg",i=w?"ffprobe.exe":"ffprobe",s=n.find((a)=>E(f.join(a,o))&&E(f.join(a,i)));if(s)return s;throw Error("\u627E\u4E0D\u5230 FFmpeg / FFprobe\u3002\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u586B\u5199\u540C\u65F6\u5305\u542B ffmpeg \u548C ffprobe \u7684\u76EE\u5F55\uFF08Tela \u9700\u8981\u5B83\u4EEC\uFF09\uFF1BToonflow \u81EA\u5E26\u7684\u90A3\u4EFD\u4F4D\u4E8E\u5176 data/ffmpeg/bin\u3002")}function R(e,r,n){return[e,...n.map((o)=>f.join(e,o))].map((o)=>f.join(o,r)).find((o)=>E(o)&&H(o).isFile())??null}function fe(e,r){let n=[],t=[],o=Q.map((m)=>{let h=R(e,m.checkpoint,["diffusion_models"]),U=(b)=>{if(m.optional)t.push(b);else n.push(b)};if(!h)U(`${m.checkpoint}\uFF08diffusion_models\uFF0C${m.label} \u7684\u6A21\u578B\u5E95\u5EA7\uFF09`);let j=m.loras.map((b)=>{let x=V.includes(b.file)?V:[b.file],y=x.map((O)=>R(e,O,["loras"])).find(Boolean)??null;if(!y)U(`${x[0]}\uFF08loras\uFF0C${m.label} \u6240\u9700 LoRA\uFF09`);return{file:b.file,path:y,name:y?x.find((O)=>O===f.basename(y))??b.file:b.file}});return{recipe:m,checkpoint:h,loras:j,optional:m.optional===!0,available:Boolean(h&&j.every((b)=>b.path))}}),i=o.find((m)=>!m.recipe.reference),s=o.find((m)=>m.recipe.reference),a=i?.checkpoint??null,l=s?.checkpoint??null,c=i?.loras[0]?.name??null,u=s?.loras[0]?.name??null,d=R(e,"minimax_h3_video_vae_int8_convrot.safetensors",["vae"]);if(!d)n.push("minimax_h3_video_vae_int8_convrot.safetensors\uFF08vae\uFF09");let g=R(e,"minimax_h3_audio_vae_fp32.safetensors",["vae"]);if(!g)n.push("minimax_h3_audio_vae_fp32.safetensors\uFF08vae\uFF09");let p=null;if(r==="auto"){for(let m of Object.values(ye)){let h=R(e,m,["text_encoders"]);if(h){p=h;break}}if(!p)n.push("qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors \u6216 qwen3vl_32b_minimax_h3_int8_convrot.safetensors\uFF08text_encoders\uFF09")}else{let m=ye[r];if(p=R(e,m,["text_encoders"]),!p)n.push(`${m}\uFF08text_encoders\uFF0C\u5F53\u524D\u9009\u62E9 text=${r}\uFF09`)}return{ok:n.length===0,dir:e,missing:n,optionalMissing:t,files:{dit:a,ref2vDit:l,videoVae:d,audioVae:g,textEncoder:p,lora:c,pikaLora:u},recipes:o.map((m)=>({id:m.recipe.id,modelId:m.recipe.modelId,checkpoint:m.checkpoint,optional:m.optional,available:m.available,loRAs:m.loras.map((h)=>({...h,path:h.path?f.relative(e,h.path):null}))}))}}function Re(e){try{return process.kill(e,0),!0}catch{return!1}}function Pe(e){if(!w)return null;let r=ce("tasklist.exe",["/FI",`PID eq ${e}`,"/FO","CSV","/NH"],{encoding:"utf8",windowsHide:!0,timeout:5000});if(r.status!==0)return null;for(let n of String(r.stdout??"").split(/\r?\n/)){if(!n.startsWith('"'))continue;let t=/^"((?:[^"]|"")*)","(\d+)"/.exec(n);if(t&&Number(t[2])===e)return t[1].replace(/""/g,'"')}return null}function S(e){if(!e||e<=0)return!1;if(w){let r=Pe(e),n=r?f.basename(r).toLowerCase():"";return n==="tela.exe"||n==="bun.exe"}return Re(e)}async function W(e){try{let r=JSON.parse(await z(M(e),"utf8"));if(r&&Number.isInteger(r.pid)&&r.pid>0&&Number.isInteger(r.port)&&r.port>0)return r}catch{}return null}async function oe(e,r=1200){let n=`http://127.0.0.1:${e}`,t={baseUrl:n,reachable:!1,healthStatus:0,health:null,ready:!1,readyStatus:0};try{let o=await fetch(`${n}/health`,{signal:AbortSignal.timeout(r),headers:{Accept:"application/json"}});t.reachable=!0,t.healthStatus=o.status;let i=await o.text();if(o.ok)try{t.health=JSON.parse(i)}catch{t.health=null}}catch{return t}try{let o=await fetch(`${n}/readyz`,{signal:AbortSignal.timeout(r),headers:{Accept:"application/json"}});t.readyStatus=o.status,t.ready=o.ok,await o.body?.cancel()}catch{}return t}function C(e){return!!e&&typeof e==="object"&&e.status==="ok"&&e.implementation==="tela-cli-bridge"}async function ae(e,r=60){try{return(await z(ue(e),"utf8")).split(/\r?\n/).slice(-Math.max(1,r)).join(`
`)}catch{return""}}function I(e){return f.join(e,"model-service.json")}function Me(e){return f.join(e,"model-service.log")}function Ne(e,r){if(e.modelsDir)return L(r,e.modelsDir);try{return Y(e,r)}catch{return f.join(G.homedir(),".tela","models")}}async function pe(e){try{let r=JSON.parse(await z(I(e),"utf8"));if(r&&Number.isInteger(r.pid)&&r.pid>0&&Number.isInteger(r.port)&&r.port>0)return r}catch{}return null}function P(e){if(!e||e<=0)return!1;if(!Re(e))return!1;if(!w)return!0;let r=Pe(e);return!r||["bun.exe","node.exe"].includes(f.basename(r).toLowerCase())}function He(e){return!!e&&e.service==="telaModelCenter"&&e.ok===!0}async function ie(e,r=1500){let n=`http://127.0.0.1:${e}`;try{let t=await fetch(`${n}/api/health`,{headers:{Accept:"application/json",[je]:"v1"},signal:AbortSignal.timeout(r)}),o=await t.json().catch(()=>null);return{reachable:!0,url:n,health:t.ok&&He(o)?o:null}}catch{return{reachable:!1,url:n,health:null}}}async function v(e,r,n,t,o=30000){let i;try{i=await fetch(`http://127.0.0.1:${e}${n}`,{method:r,headers:{Accept:"application/json","Content-Type":"application/json",[je]:"v1"},body:t===void 0?void 0:JSON.stringify(t),signal:AbortSignal.timeout(o)})}catch(l){throw Error(`\u65E0\u6CD5\u8FDE\u63A5 Tela \u6A21\u578B\u4E2D\u5FC3\uFF08127.0.0.1:${e}\uFF09\uFF1A${l?.message??l}`)}let s=await i.text(),a=null;try{a=JSON.parse(s)}catch{}if(!i.ok||a?.ok===!1)throw Error(a?.error||s.slice(0,500)||`Tela \u6A21\u578B\u4E2D\u5FC3\u8FD4\u56DE HTTP ${i.status}`);return a}function le(e){if(!e)return null;return{ok:!0,version:e.version,pid:e.pid,startedAt:e.startedAt,modelsDir:e.modelsDir,textQuant:e.textQuant,counts:e.counts,disk:e.disk,activeTasks:(e.tasks??[]).filter((r)=>["queued","downloading","verifying","paused","failed"].includes(r.status)),items:(e.items??[]).map((r)=>({id:r.id,name:r.name,installed:r.installed,verified:r.verified,required:r.required,state:r.state,bytes:r.bytes,finalBytes:r.finalBytes,partialBytes:r.partialBytes,optional:r.optional,optionalHint:r.optionalHint??null,sources:r.sources})),recipes:(e.recipes??[]).map((r)=>({id:r.id,modelId:r.modelId,label:r.label,optional:r.optional===!0,verification:r.verification,ready:r.ready,state:r.state,blockers:(r.blockers??[]).map((n)=>({itemId:n.itemId,role:n.role,filename:n.filename,state:n.state,reason:n.reason}))}))}}async function de(e,r){let n=k(),t=await pe(n),o=await ie(e.modelPort),i=o.reachable&&!!o.health,s=null,a=null;if(i)try{s=await v(e.modelPort,"GET","/api/status")}catch(l){a=l?.message??String(l)}return{running:i,url:o.url,owned:i&&!!t&&t.pid===o.health?.pid,pid:i?o.health?.pid??null:null,portOccupied:o.reachable&&!i,logFile:Me(n),error:a,status:le(s)}}async function ve(e,r){let n=k();await se(n,{recursive:!0});let t=Me(n),o=f.join(n,"tela-model-service.mjs"),i=Ne(e,r),s=await pe(n);if(s&&!P(s.pid))await T(I(n)).catch(()=>{}),s=null;if(s&&s.port!==e.modelPort)throw Error(`\u672C\u63D2\u4EF6\u7684\u6A21\u578B\u4E2D\u5FC3\u4ECD\u5728\u7AEF\u53E3 ${s.port} \u8FD0\u884C\uFF08PID ${s.pid}\uFF09\u3002\u8BF7\u5148\u8C03\u7528 telaModels action=stop\uFF0C\u518D\u6539\u4E3A\u7AEF\u53E3 ${e.modelPort}\u3002`);let a=await ie(e.modelPort);if(a.reachable&&!a.health)throw Error(`\u7AEF\u53E3 ${e.modelPort} \u5DF2\u88AB\u53E6\u4E00\u4E2A\u4E0D\u54CD\u5E94 Tela \u6A21\u578B\u4E2D\u5FC3\u5065\u5EB7\u68C0\u67E5\u7684\u670D\u52A1\u5360\u7528\uFF1B\u8BF7\u4FEE\u6539\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u7684\u300C\u6A21\u578B\u4E2D\u5FC3\u7AEF\u53E3\u300D\u3002`);if(a.health){let c=await v(e.modelPort,"PUT","/api/config",{modelsDir:i,textQuant:e.textQuant});if(!s)s={pid:c.pid,port:e.modelPort,startedAt:c.startedAt,modelsDir:i},await B(I(n),JSON.stringify(s,null,2),"utf8");return{started:!1,alreadyRunning:!0,pid:c.pid,port:e.modelPort,logFile:t,...c}}if(!s){await B(o,ze(),"utf8");let c={...process.env,TELA_MODELS:i,TELA_TEXT_QUANT:e.textQuant,TELA_MODEL_PORT:String(e.modelPort),TELA_FOR_TOONFLOW_HOME:n};await Te(t,`
[${new Date().toISOString()}] starting Tela model center: ${process.execPath} ${o}
`,"utf8");let u=Se(t,"a"),d;try{d=Ee(process.execPath,[o],{cwd:n,env:c,detached:!0,windowsHide:!0,stdio:["ignore",u,u]})}finally{Ae(u)}if(!d.pid)throw Error(`\u65E0\u6CD5\u542F\u52A8 Tela \u6A21\u578B\u4E2D\u5FC3\u540E\u53F0\uFF0C\u8BF7\u67E5\u770B\u65E5\u5FD7\uFF1A${t}`);d.once("error",()=>{}),d.unref(),s={pid:d.pid,port:e.modelPort,startedAt:new Date().toISOString(),modelsDir:i},await B(I(n),JSON.stringify(s,null,2),"utf8")}let l=Date.now();while(Date.now()-l<15000){if(await q(300),!P(s.pid)){await T(I(n)).catch(()=>{});let c="";try{c=(await z(t,"utf8")).split(/\r?\n/).slice(-30).join(`
`)}catch{}throw Error(`Tela \u6A21\u578B\u4E2D\u5FC3\u540E\u53F0\u542F\u52A8\u540E\u9000\u51FA\uFF08PID ${s.pid}\uFF09\u3002\u8BF7\u67E5\u770B\u65E5\u5FD7\uFF1A${t}
${c}`)}if(a=await ie(e.modelPort),a.health){let c=await v(e.modelPort,"GET","/api/status");return{started:!0,alreadyRunning:!1,pid:s.pid,port:e.modelPort,logFile:t,...c}}}throw Error(`Tela \u6A21\u578B\u4E2D\u5FC3\u5728 15 \u79D2\u5185\u6CA1\u6709\u5C31\u7EEA\uFF08PID ${s.pid}\uFF09\u3002\u5B83\u53EF\u80FD\u4ECD\u5728\u542F\u52A8\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u6216\u67E5\u770B ${t}`)}async function Ge(e){let r=k(),n=await pe(r);if(!n)return{stopped:!1,message:"\u6CA1\u6709\u7531\u672C\u63D2\u4EF6\u542F\u52A8\u7684\u6A21\u578B\u4E2D\u5FC3\u670D\u52A1\u8BB0\u5F55\u3002"};if(!P(n.pid))return await T(I(r)).catch(()=>{}),{stopped:!1,alreadyExited:!0,pid:n.pid,message:"\u6A21\u578B\u4E2D\u5FC3\u8FDB\u7A0B\u5DF2\u4E0D\u5728\u8FD0\u884C\uFF0C\u5DF2\u6E05\u7406\u65E7\u72B6\u6001\u3002\u6B63\u5728\u4E0B\u8F7D\u7684\u4EFB\u52A1\u4F1A\u4FDD\u7559\u65AD\u70B9\u3002"};let t=!1;try{await v(n.port,"POST","/api/shutdown",{},5000),t=!0}catch{try{process.kill(n.pid,"SIGTERM")}catch{}}for(let o=0;o<36;o+=1)if(await q(250),!P(n.pid))break;if(P(n.pid)){try{process.kill(n.pid,"SIGKILL")}catch{}await q(500)}if(P(n.pid))throw Error(`Tela \u6A21\u578B\u4E2D\u5FC3 PID ${n.pid} \u5728\u505C\u6B62\u8BF7\u6C42\u540E\u4ECD\u5728\u8FD0\u884C\uFF0C\u8BF7\u624B\u52A8\u68C0\u67E5\u3002`);return await T(I(r)).catch(()=>{}),{stopped:!0,graceful:t,pid:n.pid,port:n.port,message:"\u5DF2\u505C\u6B62\u6A21\u578B\u4E2D\u5FC3\u540E\u53F0\u3002\u8FDB\u884C\u4E2D\u7684\u4E0B\u8F7D\u5DF2\u6682\u505C\u5E76\u4FDD\u7559\u65AD\u70B9\uFF0C\u4E0B\u6B21\u542F\u52A8\u540E\u53EF\u7EE7\u7EED\uFF1B\u5DF2\u5B89\u88C5\u7684\u6A21\u578B\u6587\u4EF6\u4E0D\u53D7\u5F71\u54CD\u3002"}}async function me(){if(!w)return null;let e=ce("netstat.exe",["-ano","-p","tcp"],{encoding:"utf8",windowsHide:!0,timeout:8000});if(e.status!==0)return null;let r=new Map;for(let i of String(e.stdout??"").split(/\r?\n/)){let s=/^\s*TCP\s+(\S+):(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$/i.exec(i);if(!s)continue;let a=s[1],l=Number(s[2]),c=Number(s[3]);if(!l||!c)continue;if(a!=="127.0.0.1"&&a!=="0.0.0.0"&&a!=="[::]"&&a!=="[::1]")continue;let u=r.get(c)??[];u.push(l),r.set(c,u)}let n=[...new Set([...r.values()].flat())].sort((i,s)=>s-i),t=async(i)=>{try{let s=await fetch(`http://127.0.0.1:${i}/api/providers/media/list`,{signal:AbortSignal.timeout(800),headers:{Accept:"application/json"}});if(s.status!==200)return await s.body?.cancel(),null;let a=await s.json();if(a?.code===200&&Array.isArray(a.data))return{apiPort:i,providers:a.data}}catch{}return null};return(await Promise.all(n.map((i)=>t(i)))).find((i)=>i!==null)??null}async function N(e,r,n,t){let o=`http://127.0.0.1:${e}/api/providers/media/${n}`,i={Accept:"application/json",Origin:`http://127.0.0.1:${e}`,Referer:`http://127.0.0.1:${e}/`,"x-toonflow-workspace":"1"};if(t!==void 0)i["Content-Type"]="application/json";let s;try{s=await fetch(o,{method:r,headers:i,body:t===void 0?void 0:JSON.stringify(t),signal:AbortSignal.timeout(30000)})}catch(c){throw Error(`\u65E0\u6CD5\u8FDE\u63A5 Toonflow \u7684\u5A92\u4F53\u4F9B\u5E94\u5546\u63A5\u53E3\uFF08127.0.0.1:${e}\uFF09\uFF1A${c?.message??c}`)}let a=await s.text(),l=null;try{l=JSON.parse(a)}catch{}if(!s.ok||l?.code!==200){let c=l?.message??l?.error?.message??l?.error??a.slice(0,500)??"";throw Error(`Toonflow \u5A92\u4F53\u4F9B\u5E94\u5546\u63A5\u53E3 ${n} \u8FD4\u56DE HTTP ${s.status}\uFF1A${c||"\u6CA1\u6709\u9519\u8BEF\u8BE6\u60C5"}`)}return l}function he(e){return{schemaVersion:1,recipes:Q.map((n)=>({...n,loras:n.loras.map((t)=>V.includes(t.file)?{...t,file:e}:t)}))}}function Je(e,r){if(!D.includes("__TELA_BASE_URL__"))throw Error("\u5185\u7F6E\u7684 Tela \u4F9B\u5E94\u5546\u6A21\u677F\u7F3A\u5C11\u670D\u52A1\u5730\u5740\u5360\u4F4D\u7B26\u3002");if(!D.includes("__RECIPE_REGISTRY__"))throw Error("\u5185\u7F6E\u7684 Tela \u4F9B\u5E94\u5546\u6A21\u677F\u7F3A\u5C11\u914D\u65B9\u6CE8\u518C\u8868\u5360\u4F4D\u7B26\u3002");if(!D.includes("__PROVIDER_MODELS__"))throw Error("\u5185\u7F6E\u7684 Tela \u4F9B\u5E94\u5546\u6A21\u677F\u7F3A\u5C11\u6A21\u578B\u5217\u8868\u5360\u4F4D\u7B26\u3002");let n=Q.map((t)=>({id:t.modelId,label:t.label,type:"video",mode:t.modes,audio:t.audio==="generate",durationResolutionMap:[{duration:t.durations,resolution:t.resolutions,ratio:t.ratios}]}));return D.replaceAll("__TELA_BASE_URL__",()=>e).replace("__RECIPE_REGISTRY__",()=>JSON.stringify(he(r))).replace("__PROVIDER_MODELS__",()=>JSON.stringify(n))}function Ue(e){if(!X.includes("__RECIPE_REGISTRY__"))throw Error("\u5185\u7F6E\u7684 Tela \u6279\u5904\u7406\u6865\u6A21\u677F\u7F3A\u5C11\u914D\u65B9\u6CE8\u518C\u8868\u5360\u4F4D\u7B26\u3002");return X.replace("__RECIPE_REGISTRY__",()=>JSON.stringify(he(e)))}function ze(){if(!Z.includes("__RECIPE_REGISTRY__"))throw Error("\u5185\u7F6E\u7684 Tela \u6A21\u578B\u4E2D\u5FC3\u6A21\u677F\u7F3A\u5C11\u914D\u65B9\u6CE8\u518C\u8868\u5360\u4F4D\u7B26\u3002");return Z.replace("__RECIPE_REGISTRY__",()=>JSON.stringify(he(V[1])))}function Qe(e){return Oe("sha256").update(e).digest("hex")}async function J(e){let r=await N(e,"GET","list");return{meta:r.data.find((t)=>t?.fileName===De||t?.id===F)??null,providers:r.data}}async function Ye(e,r){let n=await me();if(!n)throw Error("\u6CA1\u6709\u627E\u5230\u8FD0\u884C\u4E2D\u7684 Toonflow \u5A92\u4F53\u4F9B\u5E94\u5546\u63A5\u53E3\u3002\u8BF7\u786E\u8BA4 Toonflow \u684C\u9762\u5E94\u7528\u6B63\u5728\u8FD0\u884C\u3002");let t=`http://127.0.0.1:${e.port}`,o=Y(e,r),i=fe(o,e.textQuant);if(!i.ok)throw Error(`Tela \u6240\u9700\u6A21\u578B\u4E0D\u9F50\uFF0C\u7F3A\u5C11\uFF1A${i.missing.join("\uFF1B")}\u3002\u6A21\u578B\u6839\u76EE\u5F55\uFF1A${o}\u3002`);let s=Je(t,f.basename(i.files.lora)),l=(await J(n.apiPort)).meta;if(l&&l.id!==F)throw Error(`Toonflow \u91CC\u5DF2\u6709\u540C\u540D\u6587\u4EF6 ${l.fileName}\uFF0C\u4F46\u5B83\u4E0D\u662F Tela \u4F9B\u5E94\u5546\uFF08id=${l.id}\uFF09\u3002\u4E3A\u907F\u514D\u8986\u76D6\u5176\u4ED6\u4F9B\u5E94\u5546\uFF0C\u5DF2\u505C\u6B62\u3002`);let u=(await N(n.apiPort,"POST","validate",{source:s})).data;if(u?.id&&u.id!==F)throw Error(`\u4F9B\u5E94\u5546\u6821\u9A8C\u8FD4\u56DE\u4E86\u610F\u5916\u7684 id\uFF1A${u.id}`);if(l&&l.revision===Qe(s))return{installed:!0,updated:!1,unchanged:!0,apiPort:n.apiPort,fileName:l.fileName,id:l.id,label:l.label,version:l.version,revision:l.revision,loadError:l.loadError??"",baseUrl:t,modelIds:be,message:"Tela \u4F9B\u5E94\u5546\u5DF2\u662F\u6700\u65B0\u7248\u672C\uFF0C\u65E0\u9700\u66F4\u65B0\u3002"};if(l){if(typeof l.revision!=="string"||!l.revision)throw Error("\u73B0\u6709 Tela \u4F9B\u5E94\u5546\u5143\u6570\u636E\u7F3A\u5C11 revision\uFF0C\u65E0\u6CD5\u5B89\u5168\u66F4\u65B0\u3002");await N(n.apiPort,"PUT","save",{fileName:l.fileName,revision:l.revision,source:s})}else await N(n.apiPort,"POST","add",{source:s});let d=await J(n.apiPort);if(!d.meta)throw Error("Toonflow \u6CA1\u6709\u8FD4\u56DE\u5DF2\u5B89\u88C5\u7684 Tela \u4F9B\u5E94\u5546\u5143\u6570\u636E\uFF0C\u8BF7\u5237\u65B0 Toonflow \u540E\u91CD\u8BD5\u3002");if(d.meta.loadError)throw Error(`Tela \u4F9B\u5E94\u5546\u5DF2\u5199\u5165\uFF0C\u4F46 Toonflow \u52A0\u8F7D\u65F6\u62A5\u9519\uFF1A${d.meta.loadError}`);let g=!1,p="";if(l){let m=await W(k());if(m&&S(m.pid))try{await qe(),await Fe(e,r),g=!0}catch(h){p=`\u4F9B\u5E94\u5546\u5DF2\u66F4\u65B0\uFF0C\u4F46\u672A\u80FD\u81EA\u52A8\u91CD\u542F\u6B63\u5728\u8FD0\u884C\u7684\u672C\u5730\u670D\u52A1\u6865\uFF1A${h?.message??h}\u3002\u8BF7\u5148\u8C03\u7528 telaStop\uFF0C\u518D\u8C03\u7528 telaStart\u3002`}}return{installed:!0,updated:!!l,unchanged:!1,bridgeRestarted:g,...p?{bridgeRestartWarning:p}:{},apiPort:n.apiPort,fileName:d.meta.fileName,id:d.meta.id,label:d.meta.label,version:d.meta.version,revision:d.meta.revision,loadError:d.meta.loadError??"",baseUrl:t,modelIds:be,message:`Tela \u4F9B\u5E94\u5546\u5DF2\u5B89\u88C5\u5230 Toonflow\u3002\u89C6\u9891\u8282\u70B9\u53EF\u9009\u62E9\u300CMiniMax H3 Turbo8\uFF08\u5E26\u539F\u751F\u97F3\u9891\uFF09\u300D\u300CMiniMax H3 Ref2VA Pika6\u300D\uFF0C\u4E5F\u53EF\u9009\u72EC\u7ACB\u5E95\u5EA7 Singularity V3 \u6216\u72EC\u7ACB 4 \u6B65\u5B9E\u9A8C\u914D\u65B9 AnyFlow2\uFF1B\u9996\u6B21\u4F7F\u7528\u524D\u5148\u542F\u52A8 Tela \u670D\u52A1\u3002${g?" \u5DF2\u81EA\u52A8\u91CD\u542F\u6B63\u5728\u8FD0\u884C\u7684\u672C\u5730\u670D\u52A1\u6865\u4EE5\u52A0\u8F7D\u65B0\u914D\u65B9\u3002":""}${p?` \u6CE8\u610F\uFF1A${p}`:""}`}}async function We(){let e=await me();if(!e)throw Error("\u6CA1\u6709\u627E\u5230\u8FD0\u884C\u4E2D\u7684 Toonflow \u5A92\u4F53\u4F9B\u5E94\u5546\u63A5\u53E3\u3002\u8BF7\u786E\u8BA4 Toonflow \u684C\u9762\u5E94\u7528\u6B63\u5728\u8FD0\u884C\u3002");let n=(await J(e.apiPort)).meta;if(!n)return{removed:!1,alreadyAbsent:!0,message:"Toonflow \u91CC\u6CA1\u6709 Tela \u4F9B\u5E94\u5546\uFF0C\u65E0\u9700\u5378\u8F7D\u3002"};if(n.id!==F)throw Error(`\u540C\u540D\u6587\u4EF6 ${n.fileName} \u7684 id \u4E0D\u662F telaLocalH3\uFF08\u800C\u662F ${n.id}\uFF09\uFF0C\u4E3A\u907F\u514D\u5220\u9664\u5176\u4ED6\u4F9B\u5E94\u5546\u5DF2\u505C\u6B62\u3002`);if(typeof n.revision!=="string"||!n.revision)throw Error("Tela \u4F9B\u5E94\u5546\u5143\u6570\u636E\u7F3A\u5C11 revision\uFF0C\u65E0\u6CD5\u5B89\u5168\u5220\u9664\u3002");await N(e.apiPort,"DELETE","delete",{fileName:n.fileName,revision:n.revision});let t=await J(e.apiPort);return{removed:!t.meta,alreadyAbsent:!1,fileName:n.fileName,message:t.meta?"\u5220\u9664\u8BF7\u6C42\u5DF2\u53D1\u9001\uFF0C\u4F46\u5217\u8868\u4E2D\u4ECD\u770B\u5230 Tela \u4F9B\u5E94\u5546\uFF0C\u8BF7\u5237\u65B0 Toonflow \u91CD\u8BD5\u3002":"\u5DF2\u5378\u8F7D Tela \u4F9B\u5E94\u5546\uFF1B\u539F\u59CB ComfyUI \u4F9B\u5E94\u5546\u6CA1\u6709\u6539\u52A8\u3002"}}function Ke(e,r,n,t,o,i,s){return[i,"--port",String(e.port),"--exe",n,"--models",r,"--ffmpeg",o,"--text-quant",e.textQuant,"--spark",e.sparkEnabled?"on":"off","--log",s,"--work",t]}async function Fe(e,r){let n=_e(e,r),t=Y(e,r),o=fe(t,e.textQuant);if(!o.ok)throw Error(`Tela \u6240\u9700\u6A21\u578B\u4E0D\u9F50\uFF0C\u7F3A\u5C11\uFF1A${o.missing.join("\uFF1B")}\u3002\u6A21\u578B\u6839\u76EE\u5F55\uFF1A${t}\u3002`);let i=Ie(e,r),s=k();await se(s,{recursive:!0});let a=ue(s),l=f.join(s,"work"),c=f.join(s,"tela-cli-bridge.mjs");await se(l,{recursive:!0});let u=await W(s),d=!!u&&S(u.pid);if(d&&u.port!==e.port)throw Error(`\u672C\u63D2\u4EF6\u542F\u52A8\u7684 Tela \u670D\u52A1\u4ECD\u5728\u7AEF\u53E3 ${u.port} \u8FD0\u884C\uFF08PID ${u.pid}\uFF09\u3002\u8BF7\u5148\u8C03\u7528 telaStop\uFF0C\u518D\u4EE5\u65B0\u7AEF\u53E3 ${e.port} \u542F\u52A8\u3002`);let g=await oe(e.port);if(g.reachable&&C(g.health)){if(g.ready)return{started:!1,alreadyRunning:!0,owned:d,pid:d?u.pid:null,port:e.port,baseUrl:g.baseUrl,health:g.health,logFile:a,message:d?"Tela \u670D\u52A1\u5DF2\u5728\u8FD0\u884C\u4E14\u5C31\u7EEA\u3002":"\u7AEF\u53E3\u4E0A\u5DF2\u6709\u53E6\u4E00\u4E2A Tela \u670D\u52A1\u5C31\u7EEA\u4F46\u5728\u672C\u63D2\u4EF6\u5916\u542F\u52A8\uFF1B\u76F4\u63A5\u4F7F\u7528\u5B83\uFF0CtelaStop \u4E0D\u4F1A\u7ED3\u675F\u5B83\u3002"}}else if(g.reachable)throw Error(`\u7AEF\u53E3 ${e.port} \u88AB\u53E6\u4E00\u4E2A\u4E0D\u54CD\u5E94 Tela \u5065\u5EB7\u68C0\u67E5\u7684\u670D\u52A1\u5360\u7528\u3002\u8BF7\u4FEE\u6539\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u7684\u7AEF\u53E3\uFF0C\u6216\u5148\u505C\u6B62\u5360\u7528\u5B83\u7684\u7A0B\u5E8F\u3002`);if(!d){if(u)await T(M(s)).catch(()=>{});await B(c,Ue(f.basename(o.files.lora)),"utf8");let j=Ke(e,t,n,l,i,c,a),b={...process.env};b.TELA_MODELS=t,await Te(a,`
[${new Date().toISOString()}] starting Tela CLI compatibility bridge: ${process.execPath} ${j.join(" ")}
`,"utf8");let x=Se(a,"a"),y;try{y=Ee(process.execPath,j,{cwd:s,env:b,detached:!0,windowsHide:!0,stdio:["ignore",x,x]})}finally{Ae(x)}if(!y.pid)throw Error(`\u65E0\u6CD5\u542F\u52A8 Tela \u672C\u5730\u670D\u52A1\u6865\u3002\u8BF7\u67E5\u770B\u65E5\u5FD7\uFF1A${a}`);let O,$e=null;y.once("error",(K)=>{$e=K}),y.once("exit",(K)=>{O=K}),y.unref();let ge={pid:y.pid,port:e.port,startedAt:new Date().toISOString(),exe:n,implementation:"tela-cli-bridge"};await B(M(s),JSON.stringify(ge,null,2),"utf8"),u=ge}let p=Date.now(),m=180000,h=g;while(Date.now()-p<m){if(await q(800),!S(u.pid)){await T(M(s)).catch(()=>{});let j=await ae(s,40);throw Error(`Tela \u672C\u5730\u670D\u52A1\u6865\u542F\u52A8\u540E\u9000\u51FA\uFF08PID ${u.pid}\uFF09\u3002\u8BF7\u68C0\u67E5\u63D2\u4EF6\u8BBE\u7F6E\u548C\u65E5\u5FD7\uFF1A${a}
${j}`)}if(h=await oe(e.port),h.reachable&&C(h.health)&&h.ready)return{started:!0,alreadyRunning:!1,owned:!0,pid:u.pid,port:e.port,baseUrl:h.baseUrl,health:h.health,elapsedMs:Date.now()-p,models:{dit:f.basename(o.files.dit),ref2vDit:f.basename(o.files.ref2vDit),text:f.basename(o.files.textEncoder),lora:o.files.lora,pikaLora:o.files.pikaLora},implementation:"tela-cli-bridge",logFile:a,message:"Tela \u672C\u5730\u670D\u52A1\u6865\u5DF2\u542F\u52A8\u3002\u6BCF\u4E2A\u89C6\u9891\u4EFB\u52A1\u4F1A\u7528\u5B98\u65B9 Tela CLI \u6309\u9700\u52A0\u8F7D\u5BF9\u5E94\u6A21\u578B\u5E76\u4E32\u884C\u6267\u884C\uFF0C\u9996\u4E2A\u4EFB\u52A1\u9700\u8981\u989D\u5916\u7684\u51B7\u52A0\u8F7D\u65F6\u95F4\uFF1B\u53EF\u5728 Toonflow \u89C6\u9891\u8282\u70B9\u91CC\u9009\u62E9 Tela \u4F9B\u5E94\u5546\uFF0CFL2VA \u4E0E Ref2VA \u7684 LoRA\u3001\u91C7\u6837\u5668\u4E0E\u65F6\u95F4\u6B65\u6309\u6BCF\u6B21\u8BF7\u6C42\u5206\u522B\u8BBE\u7F6E\u3002"}}let U=await ae(s,30);throw Error(`Tela \u670D\u52A1\u5728 ${Math.round(m/1000)} \u79D2\u5185\u672A\u5B8C\u6210\u52A0\u8F7D\uFF0C\u8FDB\u7A0B\u4ECD\u5728\u8FD0\u884C\uFF08PID ${u.pid}\uFF09\u3002\u7A0D\u540E\u53EF\u7528 telaStatus \u67E5\u770B\uFF0C\u6216\u67E5\u770B\u65E5\u5FD7\uFF1A${a}
${U}`)}async function qe(){let e=k(),r=await W(e);if(!r)return{stopped:!1,message:"\u6CA1\u6709\u7531\u672C\u63D2\u4EF6\u542F\u52A8\u7684 Tela \u670D\u52A1\u8BB0\u5F55\u3002"};if(!S(r.pid))return await T(M(e)).catch(()=>{}),{stopped:!1,alreadyExited:!0,pid:r.pid,message:"\u672C\u63D2\u4EF6\u542F\u52A8\u7684 Tela \u8FDB\u7A0B\u5DF2\u4E0D\u5728\u8FD0\u884C\uFF0C\u5DF2\u6E05\u7406\u65E7\u72B6\u6001\u3002"};let n=!1;try{let o=await fetch(`http://127.0.0.1:${r.port}/__bridge/shutdown`,{method:"POST",signal:AbortSignal.timeout(3000)});n=o.ok,await o.body?.cancel()}catch{}if(!n)try{process.kill(r.pid,"SIGTERM")}catch(o){throw Error(`\u65E0\u6CD5\u505C\u6B62 Tela \u672C\u5730\u670D\u52A1\u6865 PID ${r.pid}\uFF1A${o?.message??o}`)}for(let o=0;o<32;o+=1)if(await q(250),!S(r.pid))break;if(S(r.pid)){try{process.kill(r.pid,"SIGKILL")}catch{}await q(500)}if(S(r.pid))throw Error(`Tela \u672C\u5730\u670D\u52A1\u6865 PID ${r.pid} \u5728 SIGKILL \u540E\u4ECD\u5728\u8FD0\u884C\uFF1B\u8BF7\u624B\u52A8\u68C0\u67E5\u3002`);return await T(M(e)).catch(()=>{}),{stopped:!0,pid:r.pid,port:r.port,graceful:n,message:"\u5DF2\u505C\u6B62\u672C\u63D2\u4EF6\u542F\u52A8\u7684 Tela \u672C\u5730\u670D\u52A1\u6865\u53CA\u5176\u5F53\u524D\u751F\u6210\u8FDB\u7A0B\u3002Toonflow \u4E2D\u7684 Tela \u4F9B\u5E94\u5546\u4ECD\u7136\u4FDD\u7559\uFF0C\u91CD\u65B0\u751F\u6210\u524D\u9700\u8981\u518D\u6B21 telaStart\u3002"}}function ke(e){return A.toJSONSchema(e,{io:"input",target:"draft-07"})}function _(e,r,n,t,o){return{name:e,label:r,description:n,parameters:t,executionMode:"sequential",async execute(i,s,a){let l=await o(s??{},a);return{content:[{type:"text",text:Ce(l)}],details:l}}}}async function Xe(e,r){let n=[],t={ok:!1,config:{port:e.port,textQuant:e.textQuant,sparkEnabled:e.sparkEnabled},tela:{found:!1,exe:null,error:null},models:null,ffmpeg:{found:!1,dir:null,error:null},server:null,provider:null,runtimeDir:k(),nextActions:n},o=null;try{o=_e(e,r),t.tela={found:!0,exe:o,error:null}}catch(d){t.tela={found:!1,exe:null,error:d?.message??String(d)},n.push("\u5B89\u88C5 Tela\uFF0C\u6216\u5728 Toonflow \u7684\u5DE5\u5177\u8BBE\u7F6E\u91CC\u586B\u5199\u300CTela \u53EF\u6267\u884C\u6587\u4EF6\u300D\u8DEF\u5F84\u3002")}let i=null;try{i=Y(e,r)}catch(d){t.models={ok:!1,dir:null,missing:[],error:d?.message??String(d)},n.push("\u5728 Toonflow \u7684\u5DE5\u5177\u8BBE\u7F6E\u91CC\u586B\u5199\u300C\u6A21\u578B\u76EE\u5F55\u300D\uFF0C\u6216\u628A\u6A21\u578B\u653E\u5230\u9ED8\u8BA4\u76EE\u5F55\u3002")}if(i){let d=fe(i,e.textQuant);if(t.models={...d,error:null},!d.ok)n.push(`\u8865\u9F50\u7F3A\u5C11\u7684\u6A21\u578B\u6587\u4EF6\uFF08\u5F53\u524D text=${e.textQuant}\uFF09\u3002\u5982\u5DF2\u4E0B\u8F7D\u4E86\u53E6\u4E00\u79CD\u6587\u672C\u7F16\u7801\u5668\uFF0C\u53EF\u5728\u5DE5\u5177\u8BBE\u7F6E\u91CC\u5207\u6362\u6587\u672C\u7F16\u7801\u5668\u91CF\u5316\u3002`)}try{t.ffmpeg={found:!0,dir:Ie(e,r),error:null}}catch(d){t.ffmpeg={found:!1,dir:null,error:d?.message??String(d)},n.push("\u5728 Toonflow \u7684\u5DE5\u5177\u8BBE\u7F6E\u91CC\u586B\u5199\u300CFFmpeg \u6240\u5728\u76EE\u5F55\u300D\u3002")}let s=k(),a=await W(s),l=a?S(a.pid):!1,c=await oe(e.port),u={port:e.port,baseUrl:c.baseUrl,running:c.reachable&&C(c.health),ready:c.reachable&&C(c.health)&&c.ready,owned:l&&a?.port===e.port,pid:l&&a?.port===e.port?a?.pid:null,portOccupied:c.reachable&&!C(c.health),health:c.health??null,healthStatus:c.healthStatus,readyStatus:c.readyStatus};if(l&&a.port!==e.port)u.ownedProcessOnOtherPort={pid:a.pid,port:a.port},n.push(`\u672C\u63D2\u4EF6\u542F\u52A8\u7684 Tela \u4ECD\u5728\u65E7\u7AEF\u53E3 ${a.port} \u8FD0\u884C\u3002\u5148\u8C03\u7528 telaStop\uFF0C\u518D\u6309\u914D\u7F6E\u7AEF\u53E3 ${e.port} \u542F\u52A8\u3002`);if(t.server=u,!u.ready)if(u.portOccupied)n.push(`\u7AEF\u53E3 ${e.port} \u88AB\u522B\u7684\u670D\u52A1\u5360\u7528\uFF0C\u8BF7\u66F4\u6362\u7AEF\u53E3\u6216\u505C\u6B62\u5360\u7528\u8005\u3002`);else if(!u.running)n.push("\u8C03\u7528 telaStart \u542F\u52A8\u672C\u5730 Tela \u670D\u52A1\u5E76\u52A0\u8F7D\u6A21\u578B\u3002");else n.push("Tela \u8FDB\u7A0B\u5DF2\u542F\u52A8\u4F46\u4ECD\u5728\u52A0\u8F7D\u6A21\u578B\uFF1B\u7A0D\u7B49\u7247\u523B\u540E\u518D\u6B21 telaStatus\u3002");try{let d=await me();if(!d)t.provider={installed:!1,apiPort:null,error:"\u6CA1\u6709\u627E\u5230 Toonflow \u7684\u5A92\u4F53\u4F9B\u5E94\u5546\u63A5\u53E3\uFF1B\u8BF7\u786E\u8BA4 Toonflow \u684C\u9762\u5E94\u7528\u5728\u8FD0\u884C\u3002"},n.push("\u6253\u5F00 Toonflow \u684C\u9762\u7AEF\u540E\u91CD\u8BD5\u3002");else{let p=(await J(d.apiPort)).meta;if(t.provider=p?{installed:!0,apiPort:d.apiPort,fileName:p.fileName,id:p.id,label:p.label,version:p.version,revision:p.revision,loadError:p.loadError??""}:{installed:!1,apiPort:d.apiPort,error:null},!p)n.push("\u8C03\u7528 telaInstall \u628A\u5185\u7F6E\u7684 Tela \u5A92\u4F53\u4F9B\u5E94\u5546\u5B89\u88C5\u5230 Toonflow\u3002");else if(p.loadError)n.push(`Tela \u4F9B\u5E94\u5546\u52A0\u8F7D\u62A5\u9519\uFF1A${p.loadError}`);else if(p.id!==F)n.push(`telaLocalH3.ts \u5DF2\u88AB\u53E6\u4E00\u4E2A\u4F9B\u5E94\u5546\u4F7F\u7528\uFF08id=${p.id}\uFF09\uFF0C\u8BF7\u5148\u5904\u7406\u6587\u4EF6\u540D\u51B2\u7A81\u3002`)}}catch(d){t.provider={installed:!1,apiPort:null,error:d?.message??String(d)},n.push("\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6 Toonflow \u5A92\u4F53\u4F9B\u5E94\u5546\u5217\u8868\uFF0C\u7A0D\u540E\u91CD\u8BD5\u3002")}if(t.ok=t.tela.found&&!!t.models?.ok&&t.ffmpeg.found&&u.ready&&!!t.provider?.installed&&!t.provider?.loadError&&t.provider?.id===F,t.modelCenter=await de(e,r),t.ok)n.length=0,t.message="Tela \u670D\u52A1\u5DF2\u5C31\u7EEA\uFF0CToonflow \u7684 Tela \u4F9B\u5E94\u5546\u4E5F\u5DF2\u5B89\u88C5\u3002\u53EF\u4EE5\u5728\u89C6\u9891\u8282\u70B9\u9009\u62E9 Turbo8\u3001Ref2VA Pika6\uFF0C\u6216\u72EC\u7ACB\u53EF\u9009\u7684 Singularity V3\u3001AnyFlow2 4\u6B65\u5E76\u751F\u6210\u89C6\u9891\u3002";return t}async function Ze(e,r,n){let t=String(n?.action??"status");if(t==="status")return de(e,r);if(t==="stop")return Ge(e);if(!["start","download","missing","pause","resume","cancel","verify"].includes(t))throw Error(`\u4E0D\u652F\u6301\u6A21\u578B\u4E2D\u5FC3\u64CD\u4F5C\uFF1A${t}`);if((t==="download"||t==="verify")&&!n?.itemId)throw Error(t==="download"?"action=download \u9700\u8981 itemId\uFF1B\u53EF\u5148\u7528 action=status \u67E5\u770B\u76EE\u5F55\u548C\u7F3A\u5931\u9879\u3002":"action=verify \u9700\u8981 itemId\u3002");if(["pause","resume","cancel"].includes(t)&&!n?.taskId)throw Error(`action=${t} \u9700\u8981 taskId\uFF1B\u53EF\u5148\u7528 action=status \u67E5\u770B\u4EFB\u52A1\u3002`);let o=n?.source==="hfmirror"||n?.source==="modelscope"?n.source:null,i=o??"modelscope",s=!1,a;if(t==="start")return a=await ve(e,r),le(a);if((await de(e,r)).running)a=await v(e.modelPort,"GET","/api/status");else a=await ve(e,r),s=!0;let c=e.modelPort,u=null,d="";if(t==="download"){let p=a.items?.find((h)=>h.id===n.itemId);if(!p)throw Error(`\u6A21\u578B\u4E2D\u5FC3\u6CA1\u6709\u8FD9\u4E2A\u6A21\u578B\uFF1A${n.itemId}`);let m=(p.sources??[]).map((h)=>h.id);if(i=o??m[0]??i,!m.includes(i))throw Error(`\u6A21\u578B ${n.itemId} \u4E0D\u652F\u6301\u4E0B\u8F7D\u6E90 ${i}\uFF1B\u53EF\u7528\uFF1A${m.join("\u3001")||"\u65E0"}`);u=await v(c,"POST","/api/downloads",{itemId:n.itemId,source:i}),d=`\u5DF2\u521B\u5EFA\u4E0B\u8F7D\u4EFB\u52A1 ${u.task.id}\uFF0C\u540E\u53F0\u4F1A\u65AD\u70B9\u7EED\u4F20\u5E76\u6821\u9A8C SHA-256\u3002`}else if(t==="missing")u=await v(c,"POST","/api/downloads/missing",{source:i}),d=u.started?.length?`\u5DF2\u4E3A ${u.started.length} \u4E2A\u7F3A\u5931\u7684\u5FC5\u9700\u6A21\u578B\u521B\u5EFA\u4E0B\u8F7D\u4EFB\u52A1\u3002`:"\u5F53\u524D\u914D\u7F6E\u6240\u9700\u7684\u6A21\u578B\u5DF2\u7ECF\u9F50\u5168\uFF0C\u6CA1\u6709\u65B0\u4E0B\u8F7D\u3002\u53EF\u9009\u6587\u672C\u7F16\u7801\u5668 INT8\u3001Singularity V3 \u4E0E AnyFlow2 LoRA \u4E0D\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u3002";else if(t==="pause"||t==="resume"||t==="cancel")u=await v(c,"POST",`/api/downloads/${encodeURIComponent(n.taskId)}/${t}`,{}),d=t==="pause"?"\u5DF2\u6682\u505C\uFF0C\u65AD\u70B9\u4FDD\u7559\u3002":t==="resume"?"\u5DF2\u7EE7\u7EED\u4E0B\u8F7D\u3002":"\u5DF2\u53D6\u6D88\uFF0C\u672A\u5B8C\u6210\u7F13\u5B58\u5DF2\u6E05\u9664\u3002";else if(t==="verify")u=await v(c,"POST","/api/verify",{itemId:n.itemId}),d=`\u5DF2\u5F00\u59CB\u6821\u9A8C ${n.itemId}\uFF0C\u5B8C\u6210\u540E\u4F1A\u66F4\u65B0\u72B6\u6001\u3002`;let g=await v(c,"GET","/api/status");return{...le(g),serviceStarted:s,changedTask:u?.task?{id:u.task.id,itemId:u.task.itemId,status:u.task.status}:void 0,message:d}}function et(e,r){let n={type:"object",properties:{},additionalProperties:!1};return[_("telaStatus","\u68C0\u67E5 Tela \u4E0E Toonflow \u4F9B\u5E94\u5546","\u68C0\u67E5\u672C\u673A Tela \u53EF\u6267\u884C\u6587\u4EF6\u3001\u6A21\u578B\u6587\u4EF6\u3001FFmpeg\u3001Tela \u670D\u52A1\u7AEF\u53E3\u548C Toonflow \u91CC Tela \u5A92\u4F53\u4F9B\u5E94\u5546\u7684\u5B89\u88C5/\u52A0\u8F7D\u72B6\u6001\u3002\u53EA\u8BFB\uFF0C\u4E0D\u542F\u52A8\u670D\u52A1\u4E5F\u4E0D\u6539\u8BBE\u7F6E\u3002\u5148\u8C03\u7528\u5B83\u51B3\u5B9A\u4E0B\u4E00\u6B65\uFF1Bok=true \u8868\u793A\u53EF\u4EE5\u5728 Toonflow \u89C6\u9891\u8282\u70B9\u4E2D\u7528 Tela \u751F\u6210\u3002",n,async()=>Xe(e,r)),_("telaInstall","\u5B89\u88C5/\u66F4\u65B0 Tela \u4F9B\u5E94\u5546","\u628A\u5185\u7F6E\u7684 Toonflow \u5A92\u4F53\u4F9B\u5E94\u5546\uFF08\u6807\u7B7E\u300C\u672C\u5730 Tela \xB7 MiniMax H3\uFF08Turbo8 / Ref2VA / V3\uFF09\u300D\uFF0C\u6A21\u578B Turbo8\u3001Ref2VA Pika6 \u4E0E\u72EC\u7ACB\u53EF\u9009\u7684 Singularity V3\u3001AnyFlow2 4\u6B65\uFF09\u6821\u9A8C\u540E\u5B89\u88C5\u5230 Toonflow\u3002\u5FC5\u9700\u6A21\u578B\u5305\u62EC FL2VA\u3001Ref2VA Pika6 \u5E95\u5EA7\u4E0E Pika LoRA \u7B49\uFF1B\u53EF\u9009\u5E95\u5EA7 Singularity V3 \u548C\u53EF\u9009 AnyFlow2 LoRA \u672A\u4E0B\u8F7D\u65F6\u4E0D\u963B\u585E\u65E7\u6A21\u578B\u5B89\u88C5\u3002\u5DF2\u5B89\u88C5\u65F6\u4EC5\u5728\u6E90\u7801\u53D8\u5316\u65F6\u7528 revision \u5B89\u5168\u66F4\u65B0\uFF1B\u4E0D\u4F1A\u4FEE\u6539\u539F\u6709 ComfyUI \u4F9B\u5E94\u5546\u3002\u65E0\u9700\u4E5F\u4E0D\u4EE3\u8868\u670D\u52A1\u5DF2\u542F\u52A8\u3002",n,async()=>Ye(e,r)),_("telaStart","\u542F\u52A8 Tela \u670D\u52A1","\u542F\u52A8\u672C\u63D2\u4EF6\u81EA\u5E26\u7684\u672C\u5730\u517C\u5BB9\u670D\u52A1\u6865\uFF0C\u4EC5\u76D1\u542C 127.0.0.1 \u7684\u914D\u7F6E\u7AEF\u53E3\uFF0C\u9ED8\u8BA4 18765\u3002Tela v0.6.1 \u7684 HTTP serve \u5728\u53C2\u8003\u56FE\u8BF7\u6C42\u4E0A\u6709\u5185\u90E8\u9501\u9519\u8BEF\uFF0C\u56E0\u6B64\u670D\u52A1\u6865\u628A\u6BCF\u4E2A\u89C6\u9891\u4EFB\u52A1\u4EA4\u7ED9\u5B98\u65B9 Tela CLI render \u4E32\u884C\u6267\u884C\uFF0C\u4E0D\u4FEE\u6539 Tela \u5B89\u88C5\u3002\u751F\u6210\u8BF7\u6C42\u7684 model \u53EF\u5728 FL2VA\u3001Ref2VA Pika6 \u4E0E\u72EC\u7ACB\u53EF\u9009\u7684 Ref2VA Singularity V3\u3001AnyFlow2 4\u6B65\u95F4\u5207\u6362\uFF1B\u6BCF\u4E2A\u6A21\u578B\u6309\u914D\u65B9\u8BBE\u7F6E LoRA\u3001\u91C7\u6837\u5668\u4E0E\u65F6\u95F4\u6B65\u3002\u53EF\u9009\u6A21\u578B\u7F3A\u6587\u4EF6\u65F6\u53EA\u62D2\u7EDD\u8BE5\u8BF7\u6C42\uFF0C\u4E0D\u5F71\u54CD\u65E7\u6A21\u578B\u542F\u52A8\uFF1B\u6BCF\u4E2A\u4EFB\u52A1\u6309\u9700\u52A0\u8F7D\u6A21\u578B\uFF0C\u9996\u4E2A\u4EFB\u52A1\u53EF\u80FD\u591A\u7B49\u6570\u5341\u79D2\u3002Ref2VA Pika6 \u53EF\u5728\u53C2\u8003\u56FE\u7247\u4E4B\u5916\u63A5\u53D7 1 \u4E2A MP4 \u53C2\u8003\u89C6\u9891\u548C/\u6216 1 \u6BB5\u53C2\u8003\u97F3\u9891\uFF08\u534F\u8BAE v2\uFF09\uFF1B\u53EA\u63D0\u4F9B\u53C2\u8003\u89C6\u9891\u65F6\u4FDD\u7559\u539F\u58F0\uFF0C\u63D0\u4F9B\u72EC\u7ACB\u97F3\u9891\u65F6\u751F\u6210\u65B0\u97F3\u8F68\u3002V3 \u4E0E AnyFlow2 4\u6B65\u5F53\u524D\u53EA\u63A5\u53D7\u53C2\u8003\u56FE\u7247\uFF1BAnyFlow2 \u5B9E\u9A8C\u914D\u65B9\u4EC5\u5F00\u653E\u5DF2\u5B9E\u6D4B\u7684 480p\u300116:9\u30014 \u79D2\uFF0C\u5176\u4ED6\u53C2\u6570\u4F1A\u88AB\u62D2\u7EDD\u3002\u670D\u52A1\u5728\u5DE5\u5177\u8C03\u7528\u7ED3\u675F\u540E\u7EE7\u7EED\u8FD0\u884C\uFF1B\u5DF2\u5728\u8FD0\u884C\u65F6\u76F4\u63A5\u8FD4\u56DE\u73B0\u6709\u72B6\u6001\u3002",n,async()=>Fe(e,r)),_("telaStop","\u505C\u6B62\u672C\u63D2\u4EF6\u542F\u52A8\u7684 Tela \u670D\u52A1","\u53EA\u505C\u6B62\u7531\u672C\u63D2\u4EF6\u901A\u8FC7 telaStart \u542F\u52A8\u5E76\u8BB0\u5F55\u5728 ~/.telaForToonflow/server.json \u91CC\u7684\u672C\u5730\u670D\u52A1\u6865\u53CA\u5176\u5F53\u524D Tela CLI \u4EFB\u52A1\uFF1B\u4E0D\u4F1A\u7ED3\u675F\u5176\u4ED6\u7A0B\u5E8F\u6216\u5176\u4ED6 Tela \u5B9E\u4F8B\u3002\u505C\u6B62\u670D\u52A1\u4E0D\u4F1A\u5378\u8F7D Toonflow \u91CC\u7684 Tela \u4F9B\u5E94\u5546\u3002",n,async()=>qe()),_("telaUninstall","\u5378\u8F7D Tela \u4F9B\u5E94\u5546","\u53EA\u4ECE Toonflow \u5220\u9664\u672C\u63D2\u4EF6\u5B89\u88C5\u7684 telaLocalH3.ts \u4F9B\u5E94\u5546\u6587\u4EF6\uFF08\u6309 revision \u5B89\u5168\u5220\u9664\uFF09\uFF1B\u4E0D\u4F1A\u5220\u9664\u5176\u4ED6\u4F9B\u5E94\u5546\uFF0C\u4E5F\u4E0D\u4F1A\u5220\u9664 Tela \u7A0B\u5E8F\u3001\u6A21\u578B\u6216\u670D\u52A1\u3002\u5378\u8F7D\u540E\u82E5\u8FD8\u8981\u4F7F\u7528\uFF0C\u9700\u518D\u6B21 telaInstall\u3002",n,async()=>We()),_("telaLogs","\u67E5\u770B Tela \u670D\u52A1\u65E5\u5FD7","\u8BFB\u53D6\u672C\u63D2\u4EF6\u542F\u52A8 Tela \u670D\u52A1\u65F6\u5199\u5165\u7684\u65E5\u5FD7\u672B\u5C3E\uFF08~/.telaForToonflow/tela-server.log\uFF09\uFF0C\u7528\u4E8E\u6392\u67E5\u542F\u52A8\u5931\u8D25\u3001\u6A21\u578B\u52A0\u8F7D\u6216\u751F\u6210\u62A5\u9519\u3002\u4E0D\u4FEE\u6539\u4EFB\u4F55\u5185\u5BB9\u3002",ke(A.object({lines:A.number().int().min(1).max(400).default(80).describe("\u8981\u8BFB\u53D6\u7684\u65E5\u5FD7\u672B\u5C3E\u884C\u6570\uFF0C\u9ED8\u8BA4 80\uFF0C\u6700\u591A 400")})),async(t)=>{let o=Math.max(1,Math.min(400,Number(t?.lines??80)||80)),i=await ae(k(),o);return{lines:o,logFile:ue(k()),text:i||"\u6682\u65E0\u65E5\u5FD7\u6587\u4EF6\u6216\u65E5\u5FD7\u4E3A\u7A7A\u3002"}}),_("telaModels","Tela \u6A21\u578B\u4E2D\u5FC3\uFF1A\u8865\u6A21\u578B\u4E0E\u770B\u4E0B\u8F7D","\u7BA1\u7406\u72EC\u7ACB\u7684 Tela \u6A21\u578B\u4E2D\u5FC3\u540E\u53F0\uFF08\u9ED8\u8BA4 http://127.0.0.1:18766\uFF0C\u4EC5\u672C\u673A\u76D1\u542C\uFF09\u3002\u753B\u5E03\u4E2D\u7684\u300CTela \u6A21\u578B\u4E2D\u5FC3\u300D\u8282\u70B9\u662F\u5B83\u7684\u56FE\u5F62\u754C\u9762\uFF0C\u53EF\u67E5\u770B\u5168\u90E8\u6A21\u578B\u3001\u8FDB\u5EA6\u3001\u7528\u6309\u94AE\u4E0B\u8F7D\u3001\u6682\u505C\u3001\u7EED\u4F20\u548C\u6821\u9A8C\u6587\u4EF6\uFF1B\u5DE5\u5177\u4FA7 action=status \u53EA\u8BFB\u67E5\u770B\uFF0Caction=start \u542F\u52A8\uFF08\u8282\u70B9\u754C\u9762\u4E5F\u9700\u8981\u540E\u53F0\u8FD0\u884C\uFF09\uFF0Caction=stop \u505C\u6B62\u5E76\u4FDD\u7559\u4E0B\u8F7D\u65AD\u70B9\uFF0Caction=missing \u6309\u5F53\u524D\u63D2\u4EF6\u914D\u7F6E\u4E00\u952E\u8865\u9F50\u5168\u90E8\u7F3A\u5931\u5FC5\u9700\u6A21\u578B\uFF0Caction=download \u9700 itemId \u5E76\u53EF\u9009 source=modelscope|hfmirror\uFF0Caction=pause/resume/cancel \u9700 taskId\uFF0Caction=verify \u9700 itemId \u6821\u9A8C\u5DF2\u5B89\u88C5\u6587\u4EF6\u7684 SHA-256\u3002\u4E0B\u8F7D\u540E\u53F0\u4E0D\u56E0\u5BF9\u8BDD\u7ED3\u675F\u800C\u505C\u6B62\uFF1B\u53EF\u9009\u62E9 ModelScope \u6216 HF-Mirror\uFF0C\u6587\u4EF6\u5199\u5165 .part\uFF0C\u5B8C\u6210\u540E\u6821\u9A8C SHA-256 \u518D\u8F6C\u6B63\u3002\u4E0B\u8F7D\u4F1A\u5360\u6EE1\u78C1\u76D8\u548C\u7F51\u7EDC\uFF0C\u5F00\u59CB\u524D\u786E\u8BA4\u6A21\u578B\u6839\u76EE\u5F55\u53CA\u5269\u4F59\u7A7A\u95F4\uFF1B\u4E0D\u8981\u81EA\u52A8\u91CD\u4E0B\u5DF2\u7ECF\u5B8C\u6574\u7684\u6A21\u578B\u3002",ke(A.object({action:A.enum(["status","start","stop","missing","download","pause","resume","cancel","verify"]).default("status").describe("\u64CD\u4F5C\uFF1Astatus/start/stop \u7BA1\u7406\u670D\u52A1\uFF1Bmissing/download/pause/resume/cancel/verify \u7BA1\u7406\u6A21\u578B\u548C\u4E0B\u8F7D\u4EFB\u52A1\u3002"),itemId:A.string().max(100).optional().describe("\u6A21\u578B id\uFF1Afl2vInt8\u3001ref2vInt8\u3001singularityV3Int8\u3001textNvfp4\u3001textInt8\u3001videoVae\u3001audioVae\u3001turbo8Fl2v\u3001pikaRef2v\u3001anyflow2Ref2v\u3002download/verify \u65F6\u5FC5\u586B\u3002"),taskId:A.string().max(160).optional().describe("\u4E0B\u8F7D\u4EFB\u52A1 id\uFF0C\u4F8B\u5982 download-ref2vInt8\uFF1Bpause/resume/cancel \u65F6\u5FC5\u586B\u3002"),source:A.enum(["modelscope","hfmirror"]).optional().describe("\u4E0B\u8F7D\u6E90\uFF1B\u4E0D\u586B\u65F6\u4F7F\u7528\u8BE5\u6A21\u578B\u652F\u6301\u7684\u9996\u4E2A\u6765\u6E90\u3002Singularity V3 \u4E0E AnyFlow2 \u5F53\u524D\u53EA\u652F\u6301 hfmirror\uFF08hf-mirror.com\uFF09\u3002")})),async(t)=>Ze(e,r,t))]}var tt={validateConfig:we,createTools(e){let r=we(e?.config??{}),n=typeof e?.cwd==="string"&&e.cwd?e.cwd:process.cwd();return et(r,n)}},yt=tt;export{yt as default};
