# 接缝阶段 0：公开版 Tela 真机验收

日期：2026-12-30。范围是公开版 Tela 0.6.1 的一段 FL2VA 前向潜空间续拍，以及一次连续解码。没有修改 Toonflow 插件，也没有把帧数或“上次看起来连贯”当作唯一证据。

## 环境与产物

显卡为 RTX 5060 Ti 16GB。使用 `D:\Tela\app\bin\tela.exe` 0.6.1，模型根为 `D:\AI-Models\.tela-bench\models-tela`。两段使用同一 FL2VA 模型族、864×480、24 fps、视频解码 INT8，第一段 39 帧，第二段 56 帧并前接第一段。

| 产物 | 大小 | SHA-256 |
| --- | ---: | --- |
| `pilot-seg1.safetensors` | 1,883,952 字节 | `d0082615ee43c6f448e5312fcad68f1ce9cc8aced61751d99212eaab3e9e226b` |
| `pilot-seg2.safetensors` | 2,668,832 字节 | `2e42a7bcc2bc299142c75f8bbb09da0c0aae0e6ea7940359dd1e7e7d1968933d` |
| `pilot-continuous.mp4` | 705,980 字节 | `5607d6936a609657cdb620d83012e1c7005776f8d472b1cfa0d5208cba511a5b` |

连续成片是 56 帧的 H.264 视频，显示尺寸 864×480、帧率 24 fps、时长 2.333333 秒。音频是 AAC、时长 2.325 秒、可读音频帧 73；抽出 PCM 后为 2.336 秒。这些是音视频容器不同的取整结果，不当作逐采样点等长。

## 实际使用的命令

模型、ffmpeg 和缓存路径通过环境变量固定；`TELA_CACHE`、`TELA_SPILL_DIR` 指向私有试点目录，`TELA_OUTPUT_DIR` 指向产物目录。下面用 `tela` 代指完整可执行文件 `D:\Tela\app\bin\tela.exe`。提示词原文如下，两段种子为 424242 和 424243；参数原文保存在私有试点目录的 `seg1.command.txt`、`seg2.command.txt`、`decode.command.txt`。

```powershell
tela render `
  --checkpoint minimax_h3_fl2va_pruned_int8_convrot.safetensors `
  --quant dit=int8 --quant text=nvfp4a8 --quant vae-video-dec=int8 `
  --spark on --spark-min-rows 0 `
  --lora minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors:1.0:fold `
  --sampler euler --steps 8 --cfg 1.0 --shift 6/3 `
  --knots 1.0,0.976744,0.947368,0.909091,0.857143,0.782609,0.666667,0.461538,0.0 `
  --size 0.4mp --audio generate --preview off --vram-budget auto `
  --frames 39 --seed 424242 `
  --prompt "A young woman stands beside a rain-streaked window in a quiet room, watching the rain ease. Soft overcast daylight, deep handheld focus, slow gentle camera push-in. Steady rain on glass and quiet room tone, ambient only." `
  --decode=off -o pilot-seg1.safetensors

tela render `
  --checkpoint minimax_h3_fl2va_pruned_int8_convrot.safetensors `
  --quant dit=int8 --quant text=nvfp4a8 --quant vae-video-dec=int8 `
  --spark on --spark-min-rows 0 `
  --lora minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors:1.0:fold `
  --sampler euler --steps 8 --cfg 1.0 --shift 6/3 `
  --knots 1.0,0.976744,0.947368,0.909091,0.857143,0.782609,0.666667,0.461538,0.0 `
  --size 0.4mp --audio generate --preview off --vram-budget auto `
  --extend pilot-seg1.safetensors:39 `
  --frames 56 --seed 424243 `
  --prompt "She turns toward the window as the rain clears; reflections fade and footsteps quiet down the corridor. Same room, same soft overcast daylight and quiet handheld camera, ambient only." `
  --decode=off -o pilot-seg2.safetensors

tela decode pilot-seg1.safetensors pilot-seg2.safetensors `
  -o pilot-continuous.mp4 `
  --models D:\AI-Models\.tela-bench\models-tela `
  --quant vae-video-dec=int8 --vram-budget auto
```

`--knots` 是八步 FL2VA turbo 的调度曲线。这里的提示词和参数用于结构试点，不作为模型卡或宣传成片质量基准。

## 结果

| 阶段 | 外部耗时 | 引擎总时 | 提示词编码 | 采样 | 峰值显存 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 第一段 | 62.450 秒 | 61.270 秒 | 26.933 秒 | 13.201 秒 | 13.57 GiB |
| 第二段 | 43.921 秒 | 42.792 秒 | 5.729 秒 | 17.983 秒 | 13.75 GiB |
| 两段一次解码 | 5.835 秒 | 5.688 秒记录值 | 不适用 | 不适用 | 未记录 |

第二段日志记录了 `extend latent=pilot-seg1.safetensors anchor=tail frames=39 at=0 audio_t=65` 与 `extend count=1`。引擎报告连续成片 `frames=56 segments=2 audio=yes decode_ms=5466.2`。运行时有 CUDA Graph 被流式块执行关闭的提示；这不是无缝性失败证据。

### 硬锁核对

用 bundled Python 的 numpy 读取两份 safetensors，没有加载模型或重新推理。

| 内容 | 第一段形状 | 第二段形状 | 重叠区比较 |
| --- | --- | --- | --- |
| 视频潜空间 | `[24,12,30,54]` | `[24,17,30,54]` | 第二段前 12 个时间槽与第一段 12 槽完全相等；最大绝对差 0 |
| 音频潜空间 | `[32,2,65]` | `[32,2,93]` | 第二段前 65 个时间槽与第一段 65 槽完全相等；最大绝对差 0 |

两份文件的元数据均报告 `format=tela_av_latent_v1`、`family=h3`、`tela_version=0.6.1`；第一份 39 帧，第二份 56 帧，第二份选项记录了 `extend ...:39`。第二段新增视频后缀 5 个时间槽有限且非零，标准差约 1.117825；新增音频后缀 28 槽有限且非零，标准差约 0.337917。这排除了“把第一段原样复制到最后”或只改了文件名的可能。

### 画面与声音

从连续成片解出全部 56 张原始帧，实际打开了首帧、中段、接缝前 n38 与 n39、接缝后及尾帧，并打开脸、窗、人物边缘的原生 1:1 裁片。画面是雨天窗边的年轻女子在阴天慢推镜头中逐渐转头。接缝处窗框和雨滴没有可见闪回，轮廓与发丝过渡自然，未见明确新增的炸高光、双影或顿帧。0.4MP 小图仅用于验接缝，不能据此评价细节画质；本轮未通过播放器连续播放，声音只做了波形、接缝和频谱检查，未用真实听力做听感验收。

相邻帧全 RGB 平均绝对差：接缝前均值 1.4491、最大 2.0344；接缝 n38→n39 为 1.8897；接缝后均值 1.8129、最大 2.8326。没有孤立的量化尖峰，后段运动稍大，符合“转头、雨势变”的提示方向，但不足以证明动作语义或最终质量。

连续解码前 39 帧与单独解码第一段并非逐像素相同：最大帧平均绝对差 1.782，最大像素绝对差 32，相同帧为零。这与独立编码、解码上下文等因素有关，本轮没有隔离根因。真正确定的是两份潜空间在锚区逐元素相等；不能把连续成片宣称为逐帧复制了单段成片。

生成音频为 74,752 个 32 kHz 双声道采样，整体峰值 −27.003847 dBFS、RMS −41.987865 dBFS，无 NaN 或削波。50 ms RMS 在接缝约 1.625 秒附近从 −47 dBFS 左右平滑过渡，接缝两侧 0.1 秒内最大相邻采样跳变 0.005798，小于全片最大值 0.012222。频谱却在约 1.625 秒后从较均匀的纹理变为带条带的纹理，提示音色随生成段改变。这不支持“听感无缝”的结论。

还有一个直接影响默认设置的引擎警告：本轮使用了只针对视频训练的 turbo LoRA，同时设置 `--audio generate` 和 `--cfg 1.0`；日志警告音频未受引导，可能退化。因此阶段 0 证明音轨能随成片输出，不证明它适合作为最终音效默认值。产品上应优先保留已经验收的原声，或给续段音量/生成策略单独验收，不把这段声音当成音乐、拟音或对白的质量证据。

## 取消与失败边界

- 启动第二段的独立进程，进入扩展流程约 21 秒后发送中断。结果文件记录 `waited_exit130`、未强杀、等待后进程退出，约 21.797 秒；目标潜空间没有产生，第一段前后哈希相同，之后没有残留 Tela 进程，显存回到启动前基线附近。这只覆盖中断时不发布半成品、不损坏已成功前缀、系统回收资源。没有覆盖 GUI 取消、取消后自动恢复、磁盘写入中断或采样完成后的清理。
- 首次使用显式 INT8 文本编码器时，模型目录没有该文件，立即报找不到。改用可用的 NVFP4A8 文本编码器后成功；这是试点环境映射，不是引擎不支持该路径的结论。
- 首次连续解码命令多传了不适用的选项，解码器立即报未知选项。按解码子命令的独立参数重试得到上述成片；这不是潜空间或拼接失败。
- 单段试点中的视频模型是 INT8，文本是 NVFP4A8；不改写为全是 INT8。GPU 在测试后处于空闲状态。

私有证据在 `.scratch/tela-seam/stage0/`。入口是 `run-pilot.ps1`，逐条原始输出在 `seg1.stderr.log`、`seg2.stderr.log`、`decode.stderr.log`，结构化哈希、帧与采样检查在 `pilot-evidence.json`，实际帧在 `allframes/`，取消记录在 `cancel-result.json`。`pilot-result.json` 是脚本第一次运行的原样流水，里面旧的 decode 失败条目已被后来成功的手工重试覆盖；不要拿旧条目计算最终状态。

## 阶段结论

公开版 Tela 0.6.1 足以作为 Toonflow 接缝制片引擎。后续已有的内嵌桥固定配方和原生节点实机验收见[接缝续拍实测](seam-runtime.md)；更一般的恢复、分支、音频引导表演、中途切模型、所有音频听感或最终画质仍未解决。本文保留直接 CLI 试点的原始结果，不用节点集成结果改写阶段 0 的测量。
