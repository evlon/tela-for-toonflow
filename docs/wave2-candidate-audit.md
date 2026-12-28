# Wave 2 候选审计 v1

审计日期：2026-12-28。依据本机 Tela 0.6.1 附带文档与 Hugging Face 元数据；尚未把候选写入配方注册表、模型中心下载目录或供应商模型列表。

## 决策摘要

| 候选 | 许可与底座 | 采样课程 | 预期收益 / 成本 | 当前决定 |
| --- | --- | --- | --- | --- |
| AnyFlow2 H3 T2VA，4-step | Apache-2.0 转换权重，底座 H3-T2VA-33B | `anyflow2-t2va` 自动 `euler`、`cfg=1.0`、`shift=12/3`，4 步，支持 6/8 步 | 2,781,163,424 B；官方文档在 RTX 4090 INT8 上给出 4 步相对 6 步 Pika 的 DiT 约 1.63–1.67× 加速 | 首选速度候选，先下载、验哈希与本机实测 |
| AnyFlow2 H3 Ref2VA，4-step | Apache-2.0 转换权重，底座 H3-Ref2VA-33B | `anyflow2-ref2va` 自动 `euler`、`cfg=1.0`、`shift=12/3`，4 步，支持 6/8 步 | 2,781,163,424 B；与现有 Pika6 6 步同条件对照，重点看人物身份、表情、连续动作与音轨 | 首选速度候选，先下载、验哈希与本机实测 |
| fal MiniMax H3 Realism People LoRA | `minimax-h3-community-license`；文件元数据底座 `minimax-h3-fl2va`，卡面声明覆盖 T2V/I2V/R2V | 作为附加样式适配器，触发词 `r34l1sm`，目标强度 1.0，轻量 0.6–0.8；叠在已验证底座与调度上，不单独控制采样课程 | 131,229,656 B；卡面为本机提供的示例而非本机实测 | 唯一保留的样式候选；先确认 Tela 可加载、真实出片有正收益再决定是否发布固定配方 |
| Kendrick222/RealismSliderH3 | 许可未声明，无法确认再分发条件 | 未评估；仅头部显示 rank-1 MLP 适配器 | 2,700,080 B；Tela 文档提到 Kohya RealismSlider，但不能代替许可证明 | 不进入公开目录，不自动下载或分发 |
| LightX2V Turbo 4-step | MiniMax H3 社区许可；现有 8-step Turbo 的同族 | 多版本与 768p 专用变体；本轮尚未审计逐版本课程 | 1.4–2.0 GB 量级多个候选 | 不加入首批；与现有 Turbo8 区分度较小，AnyFlow2 的四步支持更明确 |

## 首选：AnyFlow2 的 T2VA 与 Ref2VA 两个适配器

来源：`https://hf-mirror.com/sfumato-ai/AnyFlow2-H3-safetensors`。该仓库只再分发 NVIDIA 训练的适配器，权重按 Apache-2.0 提供；MiniMax H3 底座仍受自己的许可约束。仓库说明这两个文件由上游 `.pt` 的 EMA 权重无损转换，628 个 BF16 张量保持逐字节相等并补充连续采样所需元数据。

| 用途 | 文件 | 大小 B | SHA-256 |
| --- | --- | ---: | --- |
| FL2VA 家族的文字/快速生成分支 | `anyflow2_h3_t2va_33b_4step_bf16.safetensors` | 2,781,163,424 | `22234786c8abab54e06c4dabfc848ab0815b4b06f298be05184a053f563d5f9e` |
| Ref2VA 多参考图片分支 | `anyflow2_h3_ref2va_33b_4step_bf16.safetensors` | 2,781,163,424 | `edd7064a18d9d491be483fae8474800cd3d9a60ef6295c9b2d46493448251262` |

Tela 的 MiniMax H3 文档明确写明 AnyFlow2 在当前 0.6.1 中原生支持，INT8 底座使用 `:fold`，由加载器自动设置 4 步 `euler`、`cfg=1.0` 和 `shift=12/3`；6/8 步会重算课程。T2VA 适配器需显式配 FL2VA 底座；Ref2VA 适配器配 Ref2VA 底座。现有稳定 25 步非蒸馏底座只作为质量/速度对照，不进入产品目录。

官方给出的预期收益仅作假设：RTX 4090、`dit=int8`、`text=int8`、`spark on` 的六条 Ref2VA 4-step 成片总墙钟 19.7–45.4 秒、DiT 11.5–33.4 秒，DiT 比 6 步 Pika INT8 快约 1.63–1.67×。它不是 RTX 5060 Ti 16 GB 的实测数字；本机需分别测冷加载、文本编码、DiT、VAE、总时间与峰值显存。两个文件共 5,562,326,848 B；W1.3 之前不抢 V3 下载带宽。

## 样式适配器：fal Realism People

来源：`https://hf-mirror.com/fal/MiniMax-H3-Realism-People-LoRA`，文件 `h3-realism-people-t2v-i2v-r2v.safetensors`，131,229,656 B，SHA-256 `acc529601d2da117fb81179e76c56e488a3beab1171659d305f04fa3655b787e`。许可为 `minimax-h3-community-license`，链接到 MiniMax H3 的 LICENSE；它不是 Apache-2.0 转换权重。

模型的 README 写明是标准 H3 融合 QKV 布局，面向 T2V/I2V/R2V，只改共享 attention 投影；建议用触发词 `r34l1sm`，强度 1.0，轻量 0.6–0.8。只读取 safetensors 头部得到：BF16、208 个张量；`lora_rank=32`；键分布在 `diffusion_model.blocks.N.attn.{qkv_proj,out_proj}` 及 token refiner 的 attention；文件元数据标注训练底座 `minimax-h3-fl2va`、`first_frame_conditioning_p=0.0`。因此 T2VA/FL2VA 的兼容性最直接；Ref2VA/首尾帧属于卡面声明，必须等 W2.2 实际加载并对同一素材做有/无适配器的固定种子 A/B。

成本与边界：磁盘只有约 125 MiB；INT8 上先测试 `fold`。不将它直接加进默认 Pika/V3 配方，也不开放自由选择器。若叠到 V3，先让 V3 自身调度通过 W1.3；比较身份保留、眼部/手部、皮肤纹理、音频与峰值显存，同时检查 `r34l1sm` 是否影响角色保持。没有正收益就不发布。

## 排除与暂缓

- Kendrick222/RealismSliderH3：下载前查看模型元数据即发现 `license: unknown`，不能因为 Tela 示例里出现过某第三方滑块就推定授权。仅保留本地调研记录，不进入目录。
- LightX2V Turbo 4-step：权重和社区许可确实存在，但已有同族 8-step Turbo 集成；本轮优先用 AnyFlow2 四步补齐最短生成，避免同时扩张多个蒸馏家族。需要更大对照时再单列。
- pi-H3 1.5、H3-Image、Viggle/编辑/配音/超分、V3 专属 4-bit 量化：属于计划候选池，不改变本轮 W2.1 的选择。

## 后续实测的进入条件

1. V3 完成真实出片与判定后再下载 AnyFlow2；逐文件核对大小、完整 SHA-256，再进入隔离模型根。
2. 先直跑 Tela 0.6.1 的 INT8 `fold` 路径，确认 4 步课程、输出帧数、音轨与显存；随后才改桥和供应商的稳定模型 ID。
3. W2.2 只测经验证底座加一个固定强度的样式 LoRA；未产生正收益、许可不明确或没有本机成片的候选不写进目录。
