// Tela 视频配方注册表 v1。插件工具、画布模型中心和供应商运行时共享这一份声明。
// 配方只描述经过验证或明确标记为未验证的组合，不是任意参数生成器。

export type LoraApplyMode = "fold" | "branch" | "ref";

export type TelaLora = {
  file: string;
  strength: number;
  apply: LoraApplyMode;
};

export type TelaVideoMode =
  | "text"
  | "endFrameOptional"
  | "startFrameOptional"
  | "imageReference:16"
  | "videoReference:1"
  | "audioReference:1";

export type TelaRecipe = {
  schemaVersion: 1;
  id: string;
  modelId: string;
  label: string;
  description: string;
  verification: "verified" | "candidate";
  optional?: boolean;
  reference: boolean;
  modes: Array<TelaVideoMode | TelaVideoMode[]>;
  checkpoint: string;
  loras: TelaLora[];
  sampler: "euler" | "lcm";
  steps: number;
  cfg: number;
  shift: string;
  knots?: string;
  audio: "generate";
  durations: number[];
  resolutions: string[];
  ratios: string[];
  maxReferenceImages?: number;
  maxReferenceVideos?: number;
  maxReferenceAudios?: number;
  referenceSize?: string;
};

const durations = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const resolutions = ["480p", "768p"];
const ratios = ["16:9", "9:16", "1:1", "4:3", "3:4"];

export const TELA_RECIPES: readonly TelaRecipe[] = [
  {
    schemaVersion: 1,
    id: "fl2va-turbo8",
    modelId: "h3Fl2vaTurbo8",
    label: "MiniMax H3 Turbo8（带原生音频）",
    description: "FL2VA INT8 + 8 步 FL2V Turbo LoRA；文字、首帧和尾帧模式。",
    verification: "verified",
    reference: false,
    modes: ["text", "endFrameOptional", "startFrameOptional"],
    checkpoint: "minimax_h3_fl2va_pruned_int8_convrot.safetensors",
    loras: [{
      file: "minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors",
      strength: 1,
      apply: "fold",
    }],
    sampler: "euler",
    steps: 8,
    cfg: 1,
    shift: "6/3",
    knots: "1.0,0.976744,0.947368,0.909091,0.857143,0.782609,0.666667,0.461538,0.0",
    audio: "generate",
    durations,
    resolutions,
    ratios,
  },
  {
    schemaVersion: 1,
    id: "ref2va-pika6",
    modelId: "h3Ref2vaPika6",
    label: "MiniMax H3 Ref2VA Pika6（参考主体 · 原生音频）",
    description: "Ref2VA INT8 + Pika flex LoRA；LCM 6 步，接受参考图片，以及 1 个参考视频或 1 段参考音频。有参考视频且没有独立音频时保留视频原声。",
    verification: "verified",
    reference: true,
    modes: [
      ["imageReference:16"],
      ["imageReference:16", "videoReference:1", "audioReference:1"],
    ],
    checkpoint: "minimax_h3_ref2va_pruned_int8_convrot.safetensors",
    loras: [{
      file: "pika_h3_flex_ref2va_v1_bf16.safetensors",
      strength: 1,
      apply: "fold",
    }],
    sampler: "lcm",
    steps: 6,
    cfg: 1,
    shift: "12/3",
    knots: "1.0,0.972973,0.923077,0.8,0.571429,0.333333,0.0",
    audio: "generate",
    durations,
    resolutions,
    ratios,
    maxReferenceImages: 16,
    maxReferenceVideos: 1,
    maxReferenceAudios: 1,
    referenceSize: "0.92mp",
  },
  {
    schemaVersion: 1,
    id: "ref2va-singularity-v3",
    modelId: "h3Ref2vaSingularityV3",
    label: "MiniMax H3 Ref2VA Singularity V3（参考主体 · 原生音频）",
    description: "独立可选的原生底座，不加载 LoRA；Euler 25 步，接受 1–16 张参考图片。",
    verification: "verified",
    optional: true,
    reference: true,
    modes: [["imageReference:16"]],
    checkpoint: "Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors",
    loras: [],
    sampler: "euler",
    steps: 25,
    cfg: 1,
    shift: "6/3",
    audio: "generate",
    durations,
    resolutions,
    ratios,
    maxReferenceImages: 16,
    referenceSize: "0.92mp",
  },
  {
    schemaVersion: 1,
    id: "ref2va-anyflow2-4step",
    modelId: "h3Ref2vaAnyFlow2Step4",
    label: "MiniMax H3 Ref2VA AnyFlow2 4步（参考主体 · 原生音频）",
    description: "Ref2VA INT8 + AnyFlow2 4步 LoRA；仅开放已实测的 480p、16:9、4 秒与参考图片输入。Euler 4 步，CFG 1。",
    verification: "verified",
    optional: true,
    reference: true,
    modes: [["imageReference:16"]],
    checkpoint: "minimax_h3_ref2va_pruned_int8_convrot.safetensors",
    loras: [{
      file: "anyflow2_h3_ref2va_33b_4step_bf16.safetensors",
      strength: 1,
      apply: "fold",
    }],
    sampler: "euler",
    steps: 4,
    cfg: 1,
    shift: "12/3",
    audio: "generate",
    durations: [4],
    resolutions: ["480p"],
    ratios: ["16:9"],
    maxReferenceImages: 16,
    referenceSize: "0.92mp",
  },
];

export const FL2V_TURBO_LORA_FILES = [
  "minimax_h3_fl2v_turbo_8step_v1.0_768p_comfyui_bf16.safetensors",
  "minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors",
] as const;

export function validateRecipeRegistry(recipes: readonly TelaRecipe[]) {
  const ids = new Set<string>();
  const modelIds = new Set<string>();
  for (const recipe of recipes) {
    if (recipe.schemaVersion !== 1) throw new Error(`配方 ${recipe.id} 的 schemaVersion 必须为 1。`);
    if (ids.has(recipe.id)) throw new Error(`配方 id 重复：${recipe.id}`);
    if (modelIds.has(recipe.modelId)) throw new Error(`配方 modelId 重复：${recipe.modelId}`);
    ids.add(recipe.id);
    modelIds.add(recipe.modelId);
    if (!recipe.label.trim() || !recipe.checkpoint.trim()) throw new Error(`配方 ${recipe.id} 缺少名称或模型文件。`);
    if (!Array.isArray(recipe.loras)) throw new Error(`配方 ${recipe.id} 的 LoRA 列表无效。`);
    for (const lora of recipe.loras) {
      if (!lora.file.trim() || !Number.isFinite(lora.strength) || lora.strength <= 0) {
        throw new Error(`配方 ${recipe.id} 的 LoRA 声明无效。`);
      }
      if (!["fold", "branch", "ref"].includes(lora.apply)) throw new Error(`配方 ${recipe.id} 的 LoRA 挂载方式无效。`);
    }
    if (!Number.isInteger(recipe.steps) || recipe.steps < 1 || !Number.isFinite(recipe.cfg)) {
      throw new Error(`配方 ${recipe.id} 的采样步数或 CFG 无效。`);
    }
    if (!recipe.durations.length || !recipe.resolutions.length || !recipe.ratios.length) {
      throw new Error(`配方 ${recipe.id} 缺少时长、清晰度或画幅范围。`);
    }
    if (recipe.reference && (!recipe.maxReferenceImages || !recipe.referenceSize)) {
      throw new Error(`参考模式配方 ${recipe.id} 必须声明最大参考数与参考尺寸。`);
    }
    for (const [label, value] of [
      ["参考图片数", recipe.maxReferenceImages],
      ["参考视频数", recipe.maxReferenceVideos],
      ["参考音频数", recipe.maxReferenceAudios],
    ] as const) {
      if (value !== undefined && (!Number.isInteger(value) || value < 1)) {
        throw new Error(`配方 ${recipe.id} 的${label}必须为正整数。`);
      }
    }
  }
}

validateRecipeRegistry(TELA_RECIPES);
