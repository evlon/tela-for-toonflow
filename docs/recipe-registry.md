# Tela 配方注册表 v1

`src/recipes.ts` 是插件内视频配方的单一来源。它声明一条配方需要哪个底座、LoRA 与挂载方式、采样调度、输入模式和输出范围；工具插件把已验证的配方嵌入生成的 Tela 供应商，供应商不再维护另一套模型常量。

## 当前已验证配方

| ID | 输入 | 底座 | LoRA | 调度 |
| --- | --- | --- | --- | --- |
| `fl2va-turbo8` | 文字、首帧、尾帧 | `minimax_h3_fl2va_pruned_int8_convrot.safetensors` | FL2V Turbo 8-step，权重强度 1.0，`fold` | Euler，8 步，CFG 1.0，shift 6/3 |
| `ref2va-pika6` | 1–16 张参考图片 | `minimax_h3_ref2va_pruned_int8_convrot.safetensors` | Pika flex Ref2VA，权重强度 1.0，`fold` | LCM，6 步，CFG 1.0，shift 12/3 |

两条配方固定生成原生音频。时长、清晰度和画幅范围沿用 1.4.2：4–15 秒、480p/768p、五种画幅。参考图片的尺寸档与最大张数也由配方声明。

## 边界

- `verification` 只有 `verified` 的配方会进入供应商。候选配方可以留在源码与审计记录中，但不会因为写进注册表就自动出现在 Toonflow 模型下拉框。
- 注册表校验拒绝重复的配方 ID、重复的模型 ID、空 LoRA 栈、无效强度或挂载方式、无效步数以及缺少参考参数的参考配方。
- 这仍是经过策划的有限组合，不是任意 LoRA、任意调度器或任意参数的开放表单。参考视频、参考音频、高端采样选项和自定义采样轨迹留给后续类型化协议与 Tela Studio。
- 1.5.0-dev.1 的离线契约检查只证明两件事：供应商元数据与 1.4.2 相同；固定请求在离线假传输层生成的模型、帧数、LoRA、采样器、步数、CFG、shift、knots、参考尺寸与返回结构相同。它不证明 v1.5 工具产物已在本机实际生成。
