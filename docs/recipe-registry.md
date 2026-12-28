# Tela 配方注册表 v1

`src/recipes.ts` 是插件内视频配方的单一来源。它声明一条配方需要哪个底座、LoRA 与挂载方式、采样调度、输入模式和输出范围；工具插件把已验证的配方嵌入生成的 Tela 供应商，供应商不再维护另一套模型常量。

## 当前已验证配方

| ID | 输入 | 底座 | LoRA | 调度 |
| --- | --- | --- | --- | --- |
| `fl2va-turbo8` | 文字、首帧、尾帧 | `minimax_h3_fl2va_pruned_int8_convrot.safetensors` | FL2V Turbo 8-step，权重强度 1.0，`fold` | Euler，8 步，CFG 1.0，shift 6/3 |
| `ref2va-pika6` | 1–16 张参考图片；可选各最多 1 个 MP4 参考视频与 1 段独立参考音频 | `minimax_h3_ref2va_pruned_int8_convrot.safetensors` | Pika flex Ref2VA，权重强度 1.0，`fold` | LCM，6 步，CFG 1.0，shift 12/3 |
| `ref2va-singularity-v3` | 1–16 张参考图片 | `Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors` | 无，原生底座不加载 LoRA | Euler，25 步，CFG 1.0，shift 6/3；使用 Tela 默认时间步，不传 knots |
| `ref2va-anyflow2-4step` | 1–16 张参考图片；当前只开放 480p、16:9、4 秒 | Ref2VA INT8 `minimax_h3_ref2va_pruned_int8_convrot.safetensors` | AnyFlow2 Ref2VA 33B 4-step LoRA，权重强度 1.0，`fold` | Euler，4 步，CFG 1.0，shift 12/3 |

四条配方固定生成原生音频。Turbo8、Pika6 与 V3 的时长、清晰度和画幅范围沿用 1.4.2：4–15 秒、480p/768p、五种画幅；AnyFlow2 是实验性可选配方，仅声明已经真机验收的 4 秒、480p、16:9 和参考图片，其他时长、分辨率、画幅或媒体类别会被桥拒绝。参考图片的尺寸档与最大张数也由配方声明。`ref2va-singularity-v3` 与 `ref2va-anyflow2-4step` 标记为 `optional: true`，不计入必需模型：各自依赖未安装时可选条目显示未就绪，不阻塞旧配方。供应商中 V3 的模型 ID 是 `h3Ref2vaSingularityV3`，AnyFlow2 是 `h3Ref2vaAnyFlow2Step4`，Pika6 是 `h3Ref2vaPika6`。

AnyFlow2 以 Ref2VA INT8 为底座，通过 `fold` 加载 `anyflow2_h3_ref2va_33b_4step_bf16.safetensors`，不替换默认 Pika6，也不改变 Pika6 的 LCM 六步或 V3 的 Euler 25 步调度。配方文件、来源与 SHA-256 见工具内模型目录；1.5.0-dev.7 实测下载、整文件校验和一条 Toonflow 端到端样片，未宣称与 Pika6 同种子的速度或质量对比。

### Pika6 的参考媒体

Pika6 声明 `maxReferenceVideos: 1` 与 `maxReferenceAudios: 1`，用于 Toonflow 的视频与音频参考类别。图片、视频、音频都是显式类型化输入；声明不把它变成任意音视频工作流。供应商面向上游的参考模式是图片模式及视频/音频可组合的类别模式；参考视频保留原声仅在“有视频、没有独立音频”时成立，独立音频存在时由桥使用 `--audio generate`。桥的通用参考配方校验允许至少一种参考素材；当前 Toonflow 公开的 Pika 菜单仍以图片参考为基础，V3 则通过 `recipe.maxReferenceVideos`/`maxReferenceAudios` 的零容量拒绝媒体。

Pika6 的编解码、采样器、LoRA 与参考尺寸未因新输入改变。动作参考与独立音频仅作为 Pika6 的附加输入，原生 V3 与 FL2VA 的声明范围不变。

## 边界

- `verification` 只有 `verified` 的配方会进入供应商。候选配方可以留在源码与审计记录中，但不会因为写进注册表就自动出现在 Toonflow 模型下拉框。
- 注册表校验拒绝重复的配方 ID、重复的模型 ID、无效 LoRA 强度或挂载方式、无效步数以及缺少参考参数的参考配方。LoRA 栈可以为空；V3 不传任何 LoRA 参数，也不声明 knots，桥据此省略 `--knots`。有 LoRA 时仍逐项校验。
- 这仍是经过策划的有限组合，不是任意 LoRA、任意调度器或开放参数表单。参考视频与独立音频当前只在 Pika6 上开放且各限 1 项；批量多模态导演、自定义采样轨迹等仍不在本版范围。
- 1.5.0-dev.1 的离线检查确认供应商元数据与 1.4.2 相同；1.5.0-dev.2 改用类型化任务请求后，旧的载荷等价检查不再适用于默认生产路径。v1.5 的真实成片回归见 [验证记录](verification.md)。协议 v2 的相关解析与桥回归只验证其覆盖的输入组合，不等同于每一种组合都经 Toonflow 真机出片。
- 1.5.0-dev.6 的参考视频和独立音频各有一条经由实际 Toonflow 节点和 `tela.exe render` 的成功样片；它们验证当前 Pika6 配方与桥能消费对应输入。没有验证所有素材的跟随程度、语音识别的逐字内容或任意参考视频长度。Toonflow 入口的协议与旧限制见 [参考媒体实现记录](wave3-input-contract.md)。
- 2026-12-29 的 Pika6 attention FP4 只是旁路性能实验。它没有成为 `verified` 配方，没有加入模型中心，也不由插件请求开放。实测显示约 8.7% 总耗时收益，同时有可见的画格差异和音轨电平/内容变化；记录见 [验证记录](verification.md)。默认 Pika6 仍为这里列出的 INT8、LCM 六步配置。

## 依赖就绪视图

1.5.0-dev.3 让模型中心后台直接从注册表推导已验证配方需要的底座、LoRA、当前配置的文本编码器与两项共享 VAE。工具 `telaModels` 与画布节点 v1.0.4 显示每个配方的 `ready` / `state`、各项依赖状态和阻塞原因。单个文件的“已安装”只说明最终文件大小匹配；“已校验”还要求记录的 SHA-256 与目录一致。配方只有在本版本被标记为 `verified` 且所有依赖都已校验时才显示就绪。

当前依赖只覆盖已登记的模型文件。例如 Ref2VA 配方的文本编码器跟随当前 `textQuant`，两项 VAE 由三条配方共享，V3 没有 LoRA 依赖。模型服务 1.2.0 起把 `optional: true` 配方标记为 `optional: true`，其缺失状态不计入必需模型计数。模型服务同时记录每个目录条目的真实来源 `source` 与可用镜像 `sources`，默认仍为 HF-Mirror，可回退到官方 Hugging Face。若某个依赖没有登记到下载目录，会报告为无法下载或校验的阻塞项，而不是静默跳过。节点 v1.0.5 仍必须先由新版工具启动模型后台才能读取配方字段。

1.5.0-dev.5 完成后，本机 MCP 实测模型服务 1.2.0 返回三条配方和逐项状态。九项模型中八项已安装并通过本轮校验，只剩可选的 INT8 文本编码器未安装；三条配方均为就绪。V3 可选且不会阻塞旧配方；参考视频/音频输入不增加模型文件依赖。先前的 dev.3 只检查了注册表与空/实目录的未校验状态，不能把那时模拟的 ready 状态当作真机结果。
