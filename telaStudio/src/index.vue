<template>
  <nodeSkeleton v-bind="nodeProps" :previewReady="true" class="telaStudioNode" style="width: 920px">
    <div class="studioShell nodrag nopan nowheel" @pointerdown.stop>
      <header class="studioHeader">
        <div class="brandBlock">
          <span class="brandMark">TELA / STUDIO</span>
          <div class="titleRow">
            <h1>TELA 成片</h1>
            <span class="edition">原生编排台 · 单轨工程</span>
          </div>
        </div>
        <div class="headerStatus">
          <span class="saveState" :class="saveState"><i></i>{{ saveLabel }}</span>
          <span class="headerDivider"></span>
          <span class="clipCount">{{ project.clips.length }} 段</span>
          <strong>{{ fmtClock(totalDuration) }}</strong>
        </div>
      </header>

      <div v-if="errorMessage" class="messageBar messageError">
        <span>{{ errorMessage }}</span>
        <button title="关闭提示" @click="errorMessage = ''">×</button>
      </div>
      <div v-if="noticeMessage && !pendingOffers.length" class="messageBar messageNotice">
        <span>{{ noticeMessage }}</span>
        <button title="关闭提示" @click="noticeMessage = ''">×</button>
      </div>

      <section class="toolbar">
        <div class="toolGroup">
          <button class="btn btnAccent" :disabled="busy === 'import' || exporting" @click="toggleMaterials">
            <span class="btnPlus">＋</span>{{ showMaterials ? '收起素材' : '工作区素材' }}
          </button>
          <button class="btn" :disabled="checkingUpdates || busy === 'import' || exporting" @click="checkUpdates">
            {{ checkingUpdates ? '检查中…' : '检查更新' }}
            <span v-if="pendingOffers.length" class="countBadge">{{ pendingOffers.length }}</span>
          </button>
        </div>
        <div class="transport">
          <button class="playButton" :disabled="!project.clips.length || exporting" :aria-label="playing ? '暂停预览' : '播放预览'" @click="togglePlay">
            {{ playing ? 'Ⅱ' : '▶' }}
          </button>
          <div class="transportTime">
            <strong>{{ fmtClock(playhead) }}</strong>
            <span>/ {{ fmtClock(totalDuration) }}</span>
          </div>
          <button class="btn btnGhost" :disabled="playing || !project.clips.length" @click="restartPreview">回到开头</button>
        </div>
      </section>

      <div v-if="pendingOffers.length && ready" class="updateStack">
        <article v-for="offer in pendingOffers" :key="offer.sourceKey + offer.versionId" class="updateCard">
          <div class="updateIcon">{{ offer.kind === 'video' ? '↻' : '♫' }}</div>
          <div class="updateCopy">
            <strong>{{ offerTitle(offer) }}</strong>
            <span>{{ offerDetail(offer) }}</span>
          </div>
          <div class="updateActions">
            <button class="btn btnSmall btnAccent" :disabled="busy === 'import' || exporting" @click="acceptOffer(offer)">
              {{ offerActionLabel(offer) }}
            </button>
            <button class="btn btnSmall" :disabled="exporting" @click="ignoreOffer(offer)">保留旧版</button>
          </div>
        </article>
      </div>

      <div v-if="showMaterials" class="materialPanel">
        <div class="materialHeader">
          <div>
            <span class="eyebrow">WORKSPACE LIBRARY</span>
            <h3>工作区里的素材</h3>
          </div>
          <div class="materialHeaderActions">
            <span v-if="scanning" class="scanNote">正在查看工作区…</span>
            <button class="btn btnSmall" @click="scanMaterials">刷新</button>
            <button class="iconButton" aria-label="关闭素材面板" @click="showMaterials = false">×</button>
          </div>
        </div>
        <div v-if="!materials.length && !scanning" class="materialEmpty">
          没有找到可直接编排的视频或音频。把成片放进工作区，或把上游视频节点连到「上游成片」输入。
        </div>
        <div v-else class="materialScroll">
          <div v-if="videoMaterials.length" class="materialGroup">
            <span class="materialGroupTitle">视频 · 作为独立片段从 00:00 剪辑</span>
            <div class="materialGrid">
              <div v-for="material in videoMaterials" :key="material.path" class="materialItem">
                <div class="materialType">▶</div>
                <div class="materialName" :title="material.path">{{ material.name }}</div>
                <button class="btn btnTiny" :disabled="!project.clips.length && !allowFirstVideo || busy === 'import' || exporting" @click="addVideoMaterial(material)">加入片段</button>
              </div>
            </div>
          </div>
          <div v-if="audioMaterials.length" class="materialGroup">
            <span class="materialGroupTitle">音频 · 作为独立音轨覆盖整片</span>
            <div class="materialGrid">
              <div v-for="material in audioMaterials" :key="material.path" class="materialItem materialItemAudio">
                <div class="materialType materialTypeAudio">♫</div>
                <div class="materialName" :title="material.path">{{ material.name }}</div>
                <button class="btn btnTiny" :disabled="!project.clips.length || busy === 'import' || exporting" @click="setIndependentAudioFromMaterial(material)">设为音轨</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="!ready" class="loadingPane">
        <span class="loadingSpinner"></span>
        <p>正在展开 Tela 成片工程…</p>
      </div>

      <div v-else-if="!project.clips.length" class="emptyPane">
        <div class="emptyFilm" aria-hidden="true">
          <div class="filmPerf top"></div>
          <div class="filmWindow"><span>01</span><span>02</span><span>03</span></div>
          <div class="filmPerf bottom"></div>
        </div>
        <span class="eyebrow">ONE WORKSPACE · ONE CUT</span>
        <h2>先把已经做好的镜头，放上剪辑台。</h2>
        <p>连接上游视频输出，或从工作区挑选素材。这个节点不调用模型，只负责把成片剪顺、排好、导出。</p>
        <div class="emptyActions">
          <button class="btn btnAccent" :disabled="busy === 'import' || exporting" @click="toggleMaterials">从工作区选素材</button>
          <button v-if="incomingCandidates.length" class="btn" @click="acceptOffer(incomingCandidates[0])">接入「{{ incomingCandidates[0].name }}」</button>
        </div>
        <div class="emptySteps">
          <span><b>01</b> 选已完成的上游成片</span>
          <span><b>02</b> 拖排顺序、剪出入点、处理原声与音轨</span>
          <span><b>03</b> 导出一份新的 H.264 / AAC MP4</span>
        </div>
        <div v-if="incomingCandidates.length" class="incomingHint">
          画布输入已到：{{ incomingCandidates.map(item => item.name).join(' · ') }}
        </div>
      </div>

      <template v-else>
        <section class="stage">
          <div class="viewerColumn">
            <div class="viewerFrame">
              <video ref="playerEl" class="previewVideo" playsinline preload="metadata" @contextmenu.prevent></video>
              <div class="viewerTopLabel">
                <span class="liveDot" :class="{ pulsing: playing }"></span>
                {{ playing ? '正在预览' : '已暂停' }}
                <span v-if="selectedClip" class="viewerClipName">{{ selectedClip.name }}</span>
              </div>
              <div v-if="previewLoading" class="viewerLoading"><span class="loadingSpinner"></span></div>
              <button v-if="!playing && ready" class="viewerPlay" aria-label="从当前位置播放" @click="togglePlay">▶</button>
              <div class="viewerBottomLabel">
                <span>{{ selectedClip ? `片段 ${String(selectedIndex + 1).padStart(2, '0')} / ${String(project.clips.length).padStart(2, '0')}` : '' }}</span>
                <span>{{ previewSizeLabel }}</span>
              </div>
            </div>
            <div class="scrubberRow">
              <input class="seekRange" type="range" min="0" :max="Math.max(totalDuration, 0.01)" step="0.01" :value="playhead" :disabled="exporting" aria-label="全片预览位置" @input="onSeekInput">
            </div>
            <div class="viewerFoot">
              <span class="mono">{{ fmtPrecise(playhead) }} <i>/</i> {{ fmtPrecise(totalDuration) }}</span>
              <span class="viewerHint">预览有压缩；导出以冻结源为准</span>
            </div>
            <div class="mixerCard">
              <div class="mixerIcon">♫</div>
              <div class="mixerCopy">
                <span class="eyebrow">INDEPENDENT AUDIO</span>
                <strong v-if="project.independentAudio">{{ project.independentAudio.label }}</strong>
                <strong v-else class="mutedStrong">未加入独立音轨</strong>
                <small v-if="project.independentAudio">{{ fmtPrecise(project.independentAudio.duration) }} · 混入全片，不替换片段对白</small>
                <small v-else>每个片段可单独保留原声或静音</small>
              </div>
              <div class="mixerActions">
                <button class="btn btnTiny" :disabled="exporting" @click="toggleMaterials">{{ project.independentAudio ? '更换' : '选用' }}</button>
                <button v-if="project.independentAudio" class="btn btnTiny btnDangerGhost" :disabled="exporting" @click="removeIndependentAudio">移除</button>
              </div>
            </div>
          </div>

          <aside v-if="selectedClip" class="inspector">
            <div class="inspectorKicker">
              <span class="clipNumber">{{ String(selectedIndex + 1).padStart(2, '0') }}</span>
              <span>片段参数</span>
              <span class="clipDurationBadge">{{ fmtPrecise(clipLength(selectedClip)) }}</span>
            </div>
            <h2 class="inspectorTitle" :title="selectedClip.name">{{ selectedClip.name }}</h2>
            <div class="trimBlock">
              <div class="fieldLabel">入出点 <span>{{ fmtPrecise(selectedClip.inPoint) }} → {{ fmtPrecise(selectedClip.outPoint) }}</span></div>
              <div ref="trimRailEl" class="trimRail">
                <div class="trimRailBase"></div>
                <div class="trimRailActive" :style="{ left: trimPercent(selectedClip.inPoint) + '%', right: (100 - trimPercent(selectedClip.outPoint)) + '%' }"></div>
                <div class="trimDim left" :style="{ width: trimPercent(selectedClip.inPoint) + '%' }"></div>
                <div class="trimDim right" :style="{ width: (100 - trimPercent(selectedClip.outPoint)) + '%' }"></div>
                <button class="trimHandle trimIn" :disabled="playing || exporting" aria-label="拖动片段入点" @pointerdown.prevent.stop="startTrimDrag('in', $event)" @keydown="onTrimKey('in', $event)"></button>
                <button class="trimHandle trimOut" :disabled="playing || exporting" aria-label="拖动片段出点" @pointerdown.prevent.stop="startTrimDrag('out', $event)" @keydown="onTrimKey('out', $event)"></button>
              </div>
              <div class="trimReadout"><span>原素材 {{ fmtPrecise(selectedClip.duration) }}</span><span>裁后 {{ fmtPrecise(clipLength(selectedClip)) }}</span></div>
              <div class="nudgeRow">
                <span>入点</span>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('in', -0.1)">−0.1</button>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('in', 0.1)">＋0.1</button>
                <span class="nudgeSplit">出点</span>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('out', -0.1)">−0.1</button>
                <button class="nudgeBtn" :disabled="playing || exporting" @click="nudgeTrim('out', 0.1)">＋0.1</button>
              </div>
            </div>

            <div class="optionBlock">
              <div class="fieldLabel">这个片段的声音</div>
              <div class="segmented">
                <button :class="{ active: !selectedClip.muted }" :disabled="!selectedClip.hasAudio || exporting" @click="setClipMuted(false)">保留原声</button>
                <button :class="{ active: selectedClip.muted }" :disabled="exporting" @click="setClipMuted(true)">静音</button>
              </div>
              <p class="fieldHelp">{{ selectedClip.hasAudio ? (selectedClip.muted ? '导出时填入等长静音；独立音轨仍可覆盖全片。' : '裁剪时连同原声一起裁切，不补偿音量。') : '上游画面没有音轨；导出时自动填入等长静音。' }}</p>
            </div>

            <div class="versionCard">
              <div class="versionHead"><span class="lockMark">▣</span><span>固定源版本</span><code>{{ shortVersion(selectedClip.versionId) }}</code></div>
              <div class="versionSource" :title="selectedClip.sourceUrl">{{ selectedClip.sourceUrl }}</div>
              <div class="versionFoot">
                <span>已冻结 {{ fmtDate(selectedClip.capturedAt) }}</span>
                <span v-if="selectedClip.archived.length" class="archiveNote">保留 {{ selectedClip.archived.length }} 个旧版快照</span>
              </div>
            </div>

            <div class="inspectorMove">
              <button class="btn btnTiny" :disabled="selectedIndex === 0 || exporting" @click="moveSelected(-1)">← 提前</button>
              <button class="btn btnTiny" :disabled="selectedIndex >= project.clips.length - 1 || exporting" @click="moveSelected(1)">延后 →</button>
              <button class="btn btnTiny btnDangerGhost" :disabled="exporting" @click="removeSelectedClip">移除片段</button>
            </div>
          </aside>
        </section>

        <section class="timelineArea">
          <div class="timelineHeader">
            <div><span class="eyebrow">MAIN VIDEO TRACK</span><h3>主视频轨 <small>拖动卡片排序 · 在右侧剪出入点</small></h3></div>
            <span class="timelineTotal">合计 <b>{{ fmtPrecise(totalDuration) }}</b></span>
          </div>
          <div class="ruler">
            <span v-for="(mark, index) in rulerMarks" :key="index" :style="{ left: mark.pct + '%' }">{{ fmtRuler(mark.time) }}</span>
          </div>
          <div class="sequenceTrack" :class="{ dragging: dragFrom !== null }" @dragover.prevent>
            <div
              v-for="(clip, index) in project.clips"
              :key="clip.id"
              class="clipCard"
              :class="{ selected: selectedClip && selectedClip.id === clip.id, muted: clip.muted, dragSource: dragFrom === index, dropTarget: dragOver === index && dragFrom !== index }"
              :style="{ '--clipTone': clipTones[index % clipTones.length], flexGrow: clipFlex(clip) }"
              draggable="true"
              @click="selectClip(index)"
              @dragstart="startReorder(index, $event)"
              @dragenter.prevent="dragOver = index"
              @dragover.prevent="dragOver = index"
              @drop.prevent="dropReorder(index)"
              @dragend="endReorder"
            >
              <div class="clipCardTop">
                <span class="clipOrdinal">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="clipLen">{{ fmtPrecise(clipLength(clip)) }}</span>
              </div>
              <div class="clipCardName">{{ clip.name }}</div>
              <div class="clipCardFoot">
                <span class="clipVersion">v·{{ shortVersion(clip.versionId) }}</span>
                <span class="clipAudioTag">{{ clip.muted || !clip.hasAudio ? '静音' : '原声' }}</span>
              </div>
              <div class="clipCardGrip" aria-hidden="true">⋮⋮</div>
            </div>
            <button class="addClipTile" :disabled="busy === 'import' || exporting" aria-label="从工作区添加片段" @click="toggleMaterials"><span>＋</span><small>加片段</small></button>
          </div>
          <div class="timelineFoot">
            <span>每段独立取景 · 统一输出 {{ exportDimensions.width }}×{{ exportDimensions.height }} / {{ exportDimensions.fps }} fps</span>
            <span>移除片段不会删除冻结源</span>
          </div>
        </section>

        <footer class="exportDock">
          <div class="exportCopy">
            <span class="eyebrow">FINAL EXPORT</span>
            <strong>{{ exportSummary }}</strong>
            <small>{{ exportSubline }}</small>
          </div>
          <div class="exportActions">
            <button v-if="exporting" class="btn btnDangerGhost" @click="cancelExport">取消导出</button>
            <button class="exportButton" :disabled="exporting || busy === 'import' || !project.clips.length" @click="exportFilm">
              <span v-if="exporting" class="exportProgressTrack"><i :style="{ width: exportPercent + '%' }"></i></span>
              <span>{{ exporting ? `正在导出 ${exportPercent}%` : '导出这份成片' }}</span>
              <b v-if="!exporting">→</b>
            </button>
          </div>
          <div v-if="exportError" class="exportError">{{ exportError }}</div>
        </footer>
      </template>

      <audio ref="externalAudioEl" preload="metadata"></audio>
    </div>
  </nodeSkeleton>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { nodeSkeleton, useNode } from "@toonflow/nodes-scaffold/runtime";

defineOptions({ inheritAttrs: false });

type Clip = {
  id: string;
  name: string;
  sourceKey: string;
  sourceUrl: string;
  versionId: string;
  capturedAt: string;
  snapshotPath: string;
  mimeType: string;
  duration: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
  inPoint: number;
  outPoint: number;
  muted: boolean;
  archived: ArchivedVersion[];
};

type ArchivedVersion = {
  versionId: string;
  capturedAt: string;
  snapshotPath: string;
  sourceUrl: string;
};

type IndependentAudio = ArchivedVersion & {
  id: string;
  label: string;
  sourceKey: string;
  mimeType: string;
  duration: number;
  archived: ArchivedVersion[];
};

type ExportRecord = {
  id: string;
  path: string;
  createdAt: string;
  clipCount: number;
  totalDuration: number;
  width: number;
  height: number;
  fps: number;
  mode: string;
};

type StudioProject = {
  schemaVersion: 1;
  clips: Clip[];
  independentAudio: IndependentAudio | null;
  ignoredVersions: Record<string, string>;
  exports: ExportRecord[];
};

type Offer = {
  sourceKey: string;
  kind: "video" | "audio";
  url: string;
  name: string;
  mimeType: string;
  versionId: string;
  size: number;
  detectedAt: string;
};

type Material = { path: string; name: string; kind: "video" | "audio" };
type TrimSide = "in" | "out";

const studioHandles = [
  { id: "videoInput", type: "target", dataType: "VIDEO", label: "上游成片" },
  { id: "audioInput", type: "target", dataType: "AUDIO", label: "独立音频" },
  { id: "video", type: "source", dataType: "VIDEO", label: "Tela 成片" },
];

const { id, node, nodeProps, outputs, nodeEvent, ffmpeg, files } = useNode({ label: "Tela 成片", handles: studioHandles });
const studioCache = `assets/${id}/studio`;
const projectFilePath = `${studioCache}/project.json`;
const MIN_CLIP_LENGTH = 0.2;
const clipTones = ["#ffb35a", "#61d4b8", "#7bb9ff", "#e78baf", "#e6d268"];

const emptyProject = (): StudioProject => ({
  schemaVersion: 1,
  clips: [],
  independentAudio: null,
  ignoredVersions: {},
  exports: [],
});

const project = ref<StudioProject>(emptyProject());
const ready = ref(false);
const busy = ref<"" | "import">("");
const exporting = ref(false);
const checkingUpdates = ref(false);
const errorMessage = ref("");
const noticeMessage = ref("");
const saveState = ref<"idle" | "saving" | "saved" | "error">("idle");
const showMaterials = ref(false);
const materials = ref<Material[]>([]);
const scanning = ref(false);
const offered = ref<Record<string, Offer>>({});
const selectedClipId = ref("");
const playhead = ref(0);
const playing = ref(false);
const previewLoading = ref(false);
const loadedClipIndex = ref(-1);
const loadedClipId = ref("");
const previewDimensions = ref({ width: 0, height: 0 });
const exportPercent = ref(0);
const exportError = ref("");
const dragFrom = ref<number | null>(null);
const dragOver = ref<number | null>(null);
const trimSide = ref<TrimSide | null>(null);
const playerEl = ref<HTMLVideoElement | null>(null);
const externalAudioEl = ref<HTMLAudioElement | null>(null);
const trimRailEl = ref<HTMLElement | null>(null);

const objectUrls = new Map<string, string>();
let initialized = false;
let projectFileExists = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let writeGeneration = 0;
let completedGeneration = 0;
let projectWrite: Promise<void> = Promise.resolve();
let previewToken = 0;
let rafHandle = 0;
let switchingClip = false;
let loadedAudioPath = "";
let exportController: AbortController | null = null;

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const messageOf = (cause: unknown) => cause instanceof Error ? cause.message : String(cause);
const basename = (path: string) => path.split(/[\\/]/).pop() || path;
const stem = (path: string) => basename(path).replace(/\.[^.]+$/, "");
const extOf = (path: string) => (path.match(/\.([a-z0-9]+)$/i)?.[1] || "bin").toLowerCase();
const mimeFor = (path: string) => {
  const ext = extOf(path);
  if (ext === "mp4" || ext === "m4v") return "video/mp4";
  if (ext === "mov") return "video/quicktime";
  if (ext === "webm") return "video/webm";
  if (ext === "wav") return "audio/wav";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "m4a" || ext === "aac") return "audio/mp4";
  if (ext === "flac") return "audio/flac";
  if (ext === "ogg") return "audio/ogg";
  return "application/octet-stream";
};
const randomId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const roundTime = (value: number) => Math.round(value * 1000) / 1000;
const shortVersion = (version: string) => version.slice(0, 8);
const fmtPrecise = (seconds: number) => `${Number.isFinite(seconds) ? Math.max(0, seconds).toFixed(2) : "0.00"}s`;
const fmtClock = (seconds: number) => {
  const value = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const mins = Math.floor(value / 60);
  return `${String(mins).padStart(2, "0")}:${(value % 60).toFixed(1).padStart(4, "0")}`;
};
const fmtRuler = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const fmtDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "刚刚";
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
};

async function sha256(buffer: ArrayBuffer) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function normalizeProject(raw: unknown): StudioProject {
  const fallback = emptyProject();
  if (!raw || typeof raw !== "object") return fallback;
  const candidate = raw as Partial<StudioProject>;
  if (candidate.schemaVersion !== 1 || !Array.isArray(candidate.clips)) return fallback;
  const normalized: StudioProject = clone(candidate as StudioProject);
  normalized.independentAudio ||= null;
  normalized.ignoredVersions ||= {};
  normalized.exports ||= [];
  normalized.clips = normalized.clips.filter(clip => clip && typeof clip.snapshotPath === "string").map(clip => {
    const duration = Math.max(0.02, Number(clip.duration) || 0.02);
    const outPoint = clamp(Number(clip.outPoint) || duration, 0.02, duration);
    return {
      ...clip,
      duration,
      inPoint: clamp(Number(clip.inPoint) || 0, 0, Math.max(0, outPoint - MIN_CLIP_LENGTH)),
      outPoint,
      muted: Boolean(clip.muted),
      archived: Array.isArray(clip.archived) ? clip.archived : [],
      width: Number(clip.width) || 0,
      height: Number(clip.height) || 0,
      fps: Number(clip.fps) || 24,
    };
  });
  if (normalized.independentAudio) {
    normalized.independentAudio.archived ||= [];
    normalized.independentAudio.duration = Number(normalized.independentAudio.duration) || 0;
  }
  return normalized;
}

const clipLength = (clip: Clip) => Math.max(0, clip.outPoint - clip.inPoint);
const totalDuration = computed(() => project.value.clips.reduce((sum, clip) => sum + clipLength(clip), 0));
const selectedIndex = computed(() => {
  const index = project.value.clips.findIndex(clip => clip.id === selectedClipId.value);
  return index >= 0 ? index : 0;
});
const selectedClip = computed<Clip | null>(() => project.value.clips[selectedIndex.value] || null);
const videoMaterials = computed(() => materials.value.filter(item => item.kind === "video"));
const audioMaterials = computed(() => materials.value.filter(item => item.kind === "audio"));
const allowFirstVideo = computed(() => true);
const saveLabel = computed(() => ({ idle: "工程就绪", saving: "保存中…", saved: "已保存", error: "保存失败" }[saveState.value]));
const previewSizeLabel = computed(() => project.value.clips.length ? `${previewDimensions.value.width || 864}×${previewDimensions.value.height || 480} · ${project.value.clips[0].fps || 24} fps` : "");

const exportDimensions = computed(() => {
  const first = project.value.clips[0];
  return {
    width: Math.max(2, Math.floor((first?.width || 864) / 2) * 2),
    height: Math.max(2, Math.floor((first?.height || 480) / 2) * 2),
    fps: first?.fps || 24,
  };
});
const exportSummary = computed(() => {
  if (!project.value.clips.length) return "等待第一个片段";
  return `${project.value.clips.length} 段 · ${fmtPrecise(totalDuration.value)} · ${exportDimensions.value.width}×${exportDimensions.value.height}`;
});
const exportSubline = computed(() => {
  const original = project.value.clips.filter(clip => !clip.muted && clip.hasAudio).length;
  const audio = project.value.independentAudio ? "保留原声片段 + 独立音轨" : (original ? "只保留各片段自己的原声" : "全片静音");
  const lastExport = project.value.exports[0];
  const lastExportLabel = lastExport ? ` · 上次 ${fmtDate(lastExport.createdAt)}` : "";
  return `H.264 / AAC · ${exportDimensions.value.fps} fps · ${audio}${lastExportLabel}`;
});

const isIgnored = (offer: Offer) => project.value.ignoredVersions[offer.sourceKey] === offer.versionId;
const pendingOffers = computed(() => Object.values(offered.value).filter(offer => !isIgnored(offer)));
const incomingCandidates = computed(() => pendingOffers.value.filter(offer => offer.kind === "video" && !project.value.clips.some(clip => clip.sourceKey === offer.sourceKey)));
const hasExistingForOffer = (offer: Offer) => offer.kind === "video"
  ? project.value.clips.some(clip => clip.sourceKey === offer.sourceKey)
  : Boolean(project.value.independentAudio);
const offerTitle = (offer: Offer) => hasExistingForOffer(offer)
  ? `「${offer.name}」有新版本`
  : `发现可编排的${offer.kind === "video" ? "视频" : "音频"}`;
const offerDetail = (offer: Offer) => hasExistingForOffer(offer)
  ? `旧快照和当前成片保持不变；确认后才切换到这个版本（${shortVersion(offer.versionId)}）。`
  : `${shortVersion(offer.versionId)} · ${(offer.size / 1048576).toFixed(2)} MiB · 尚未加入工程`;
const offerActionLabel = (offer: Offer) => {
  if (offer.kind === "audio") return project.value.independentAudio ? "替换音轨" : "设为音轨";
  return hasExistingForOffer(offer) ? "确认替换新版" : "接入片段";
};

const rulerMarks = computed(() => {
  const total = totalDuration.value;
  return [0, 1, 2, 3, 4, 5].map(index => ({ pct: index * 20, time: total * index / 5 }));
});
const clipFlex = (clip: Clip) => Math.max(0.7, Math.min(3, clipLength(clip) / 1.5));
const trimPercent = (seconds: number) => {
  const clip = selectedClip.value;
  if (!clip || clip.duration <= 0) return 0;
  return clamp(seconds / clip.duration * 100, 0, 100);
};

async function ensureObjectUrl(path: string, mimeType: string) {
  const cached = objectUrls.get(path);
  if (cached) return cached;
  const buffer = await files.getWorkspaceFiles().read(path);
  const url = URL.createObjectURL(new Blob([buffer], { type: mimeType || mimeFor(path) }));
  objectUrls.set(path, url);
  return url;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(label)), ms); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseFrameRate(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  if (typeof value !== "string") return 24;
  const [top, bottom] = value.split("/").map(Number);
  if (Number.isFinite(top) && Number.isFinite(bottom) && bottom > 0) return top / bottom;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24;
}

function describeProbeError(cause: unknown) {
  const raw = messageOf(cause);
  if (raw === "读取媒体信息超时") return raw;
  if (/Invalid data found|moov atom not found|Invalid NAL|Error while decoding|could not find codec|not a valid/i.test(raw)) {
    return "媒体文件已损坏，或不是受支持的编码格式";
  }
  if (/No such file|Permission denied|can't open/i.test(raw)) return "媒体源文件不存在或无法读取";
  return "无法读取媒体信息，请确认文件编码受支持";
}

function describeExportError(cause: unknown) {
  const raw = messageOf(cause);
  if (raw === "导出完成但结果无法读取") return raw;
  if (/Invalid data found|moov atom not found|Invalid NAL|Error while decoding|could not find codec/i.test(raw)) {
    return "冻结的媒体文件已损坏或无法解码，请重新加入该素材";
  }
  if (/No such file or directory|Error opening input file.*No such file|ENOENT/i.test(raw)) {
    return "有冻结的媒体文件已丢失，请检查工作区文件完整性";
  }
  if (/Unknown encoder|could not find encoder|Encoder .* not found/i.test(raw)) {
    return "当前 FFmpeg 缺少所需的视频编码器";
  }
  if (/No such filter|Filter .* not found/i.test(raw)) {
    return "当前 FFmpeg 缺少所需的媒体处理滤镜";
  }
  if (/No space left on device|ENOSPC/i.test(raw)) {
    return "导出磁盘空间不足";
  }
  if (/Permission denied|EACCES|EPERM/i.test(raw)) {
    return "无法写入成片，请检查工作区或磁盘权限";
  }
  return "FFmpeg 未能完成出片，请检查冻结素材是否完整以及编码器和磁盘空间";
}

async function probeMedia(path: string, kind: "video" | "audio") {
  const factory = await ffmpeg();
  const info = await new Promise<Record<string, any>>((resolve, reject) => {
    let done = false;
    const finish = (error: Error | null, value?: Record<string, any>) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (error) reject(new Error(describeProbeError(error)));
      else resolve(value || {});
    };
    const timer = setTimeout(() => finish(new Error("读取媒体信息超时")), 30000);
    try {
      factory.ffprobe(path, (cause: Error | null, value: Record<string, any>) => finish(cause, value));
    } catch (cause) {
      finish(cause as Error);
    }
  });
  const streams = Array.isArray(info.streams) ? info.streams : [];
  const formatDuration = Number(info.format?.duration) || 0;
  if (kind === "audio") {
    const audio = streams.find((stream: any) => stream.codec_type === "audio");
    const duration = Number(audio?.duration) || formatDuration;
    if (!audio || !(duration > 0)) throw new Error("这个文件里没有可用的音频轨");
    return { duration, width: 0, height: 0, fps: 0, hasAudio: true };
  }
  const video = streams.find((stream: any) => stream.codec_type === "video");
  const duration = formatDuration || Number(video?.duration) || 0;
  if (!video || !(duration > 0)) throw new Error("这个文件里没有可用的画面");
  const width = Number(video.width) || 0;
  const height = Number(video.height) || 0;
  if (!(width > 0) || !(height > 0)) throw new Error("没有读到视频尺寸");
  return {
    duration,
    width,
    height,
    fps: parseFrameRate(video.avg_frame_rate || video.r_frame_rate),
    hasAudio: streams.some((stream: any) => stream.codec_type === "audio"),
  };
}

function syncNodeData() {
  node.data.studioProject = clone(project.value);
}

function scheduleProjectSave() {
  if (!initialized) return;
  syncNodeData();
  saveState.value = "saving";
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void queueProjectWrite().catch(() => {});
  }, 180);
}

function queueProjectWrite() {
  if (!initialized) return Promise.resolve();
  syncNodeData();
  const snapshot = clone(project.value);
  const generation = ++writeGeneration;
  const ws = files.getWorkspaceFiles();
  const task = projectWrite.catch(() => undefined).then(async () => {
    if (!projectFileExists) {
      try {
        await ws.writeJson(projectFilePath, snapshot, true);
        projectFileExists = true;
      } catch (cause) {
        try {
          await ws.readJson(projectFilePath);
          await ws.writeJson(projectFilePath, snapshot);
          projectFileExists = true;
        } catch {
          throw cause;
        }
      }
    } else {
      await ws.writeJson(projectFilePath, snapshot);
    }
    completedGeneration = generation;
    if (completedGeneration >= writeGeneration) saveState.value = "saved";
  }).catch(cause => {
    saveState.value = "error";
    errorMessage.value = `工程保存失败：${messageOf(cause)}`;
    throw cause;
  });
  projectWrite = task.then(() => undefined, () => undefined);
  return task;
}

async function flushProject() {
  if (!initialized) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  await queueProjectWrite();
}

function toggleMaterials() {
  showMaterials.value = !showMaterials.value;
  if (showMaterials.value) void scanMaterials();
}

async function scanMaterials() {
  if (scanning.value) return;
  scanning.value = true;
  const ws = files.getWorkspaceFiles();
  const found: Material[] = [];
  const seen = new Set<string>();
  const skipDeep = new Set(["assets", "backups", ".git", "node_modules", "plugins"]);
  const walk = async (directory: string, depth: number) => {
    if (depth > 3 || found.length >= 120) return;
    let payload: any;
    try {
      payload = await ws.list(directory);
    } catch {
      return;
    }
    for (const entry of payload.entries || []) {
      if (found.length >= 120) break;
      if (!entry?.name || entry.name.startsWith(".")) continue;
      if (entry.type === "directory") {
        if (directory === "assets" || skipDeep.has(entry.name) || entry.path.startsWith(`assets/${id}/`)) continue;
        await walk(entry.path, depth + 1);
        continue;
      }
      if (entry.path.startsWith(`assets/${id}/`)) continue;
      const ext = extOf(entry.name);
      const kind = ["mp4", "m4v", "mov", "webm"].includes(ext) ? "video" : (["wav", "mp3", "m4a", "aac", "flac", "ogg"].includes(ext) ? "audio" : null);
      if (!kind || seen.has(entry.path)) continue;
      seen.add(entry.path);
      found.push({ path: entry.path, name: entry.name, kind });
    }
  };
  try {
    await walk("", 0);
    materials.value = found;
    await checkWorkspaceOffers();
  } catch (cause) {
    errorMessage.value = `读取工作区素材失败：${messageOf(cause)}`;
  } finally {
    scanning.value = false;
  }
}

async function inspectIncoming(kind: "video" | "audio", values: any[] | any) {
  if (!initialized) return;
  const list = Array.isArray(values) ? values : [values];
  const ws = files.getWorkspaceFiles();
  for (const item of list) {
    const url = item?.value?.url;
    if (typeof url !== "string" || !url) continue;
    const sourceKey = `node:${item.source || "upstream"}:${item.sourceHandle || (kind === "video" ? "video" : "audio")}`;
    try {
      const buffer = await ws.read(url);
      const size = buffer.byteLength;
      const digest = await sha256(buffer);
      if (project.value.ignoredVersions[sourceKey] === digest) continue;
      const identicalVideo = kind === "video" && project.value.clips.some(clip => clip.sourceKey === sourceKey && clip.versionId === digest);
      const identicalAudio = kind === "audio" && project.value.independentAudio?.sourceKey === sourceKey && project.value.independentAudio.versionId === digest;
      if (identicalVideo || identicalAudio) continue;
      const old = offered.value[sourceKey];
      if (old && old.versionId === digest) continue;
      offered.value = {
        ...offered.value,
        [sourceKey]: {
          sourceKey,
          kind,
          url,
          name: basename(url),
          mimeType: item.value.mimeType || mimeFor(url),
          versionId: digest,
          size,
          detectedAt: new Date().toISOString(),
        },
      };
    } catch (cause) {
      noticeMessage.value = `有上游素材暂时无法读取：${messageOf(cause)}`;
    }
  }
}

async function checkWorkspaceOffers() {
  const ws = files.getWorkspaceFiles();
  const sources = new Map<string, { kind: "video" | "audio"; name: string; mimeType: string; versions: Set<string> }>();
  for (const clip of project.value.clips) {
    if (!clip.sourceKey.startsWith("workspace:")) continue;
    const item = sources.get(clip.sourceKey) || { kind: "video" as const, name: clip.name, mimeType: clip.mimeType, versions: new Set<string>() };
    item.versions.add(clip.versionId);
    sources.set(clip.sourceKey, item);
  }
  const audio = project.value.independentAudio;
  if (audio?.sourceKey.startsWith("workspace:")) {
    const item = sources.get(audio.sourceKey) || { kind: "audio" as const, name: audio.label, mimeType: audio.mimeType, versions: new Set<string>() };
    item.versions.add(audio.versionId);
    sources.set(audio.sourceKey, item);
  }
  for (const [sourceKey, source] of sources) {
    const url = sourceKey.slice("workspace:".length);
    try {
      const buffer = await ws.read(url);
      const digest = await sha256(buffer);
      if (source.versions.has(digest)) {
        if (offered.value[sourceKey]?.versionId !== digest) {
          const next = { ...offered.value };
          delete next[sourceKey];
          offered.value = next;
        }
        continue;
      }
      if (project.value.ignoredVersions[sourceKey] === digest) continue;
      offered.value = {
        ...offered.value,
        [sourceKey]: {
          sourceKey,
          kind: source.kind,
          url,
          name: basename(url),
          mimeType: source.mimeType,
          versionId: digest,
          size: buffer.byteLength,
          detectedAt: new Date().toISOString(),
        },
      };
    } catch {
      // The frozen snapshot remains editable when a workspace source was moved away.
    }
  }
}

async function checkUpdates() {
  if (checkingUpdates.value) return;
  checkingUpdates.value = true;
  try {
    await checkWorkspaceOffers();
    noticeMessage.value = pendingOffers.value.length ? `发现 ${pendingOffers.value.length} 项变化；旧成片尚未改动。` : "没有发现比当前快照更新的版本。";
  } catch (cause) {
    errorMessage.value = `检查更新失败：${messageOf(cause)}`;
  } finally {
    checkingUpdates.value = false;
  }
}

function ignoreOffer(offer: Offer) {
  project.value.ignoredVersions[offer.sourceKey] = offer.versionId;
  const next = { ...offered.value };
  delete next[offer.sourceKey];
  offered.value = next;
  noticeMessage.value = "已保留旧版本；以后发现不同摘要的新版仍会再次提醒。";
}

async function freezeSource(url: string, kind: "video" | "audio", expectedVersion: string, label: string) {
  if (busy.value === "import") throw new Error("上一步导入还没完成，请稍候");
  busy.value = "import";
  try {
    const ws = files.getWorkspaceFiles();
    const buffer = await ws.read(url);
    const digest = await sha256(buffer);
    if (expectedVersion && digest !== expectedVersion) throw new Error("源文件在确认前又发生了变化，请关闭提示后重新检查更新");
    const probed = await probeMedia(url, kind);
    const extension = kind === "video" ? ["mp4", "m4v", "mov", "webm"].includes(extOf(url)) ? extOf(url) : "mp4" : ["wav", "mp3", "m4a", "aac", "flac", "ogg"].includes(extOf(url)) ? extOf(url) : "wav";
    const snapshotPath = `${studioCache}/frozen-${kind}-${randomId()}.${extension}`;
    await ws.write(snapshotPath, buffer, true);
    return { snapshotPath, digest, probed, mimeType: mimeFor(snapshotPath), label };
  } finally {
    busy.value = "";
  }
}

function makeClip(offer: Offer, frozen: Awaited<ReturnType<typeof freezeSource>>): Clip {
  return {
    id: randomId(),
    name: stem(offer.name) || `片段 ${project.value.clips.length + 1}`,
    sourceKey: offer.sourceKey,
    sourceUrl: offer.url,
    versionId: frozen.digest,
    capturedAt: new Date().toISOString(),
    snapshotPath: frozen.snapshotPath,
    mimeType: frozen.mimeType,
    duration: frozen.probed.duration,
    width: frozen.probed.width,
    height: frozen.probed.height,
    fps: frozen.probed.fps,
    hasAudio: frozen.probed.hasAudio,
    inPoint: 0,
    outPoint: frozen.probed.duration,
    muted: false,
    archived: [],
  };
}

async function acceptOffer(offer: Offer) {
  if (exporting.value) return;
  pausePlayback();
  try {
    if (offer.kind === "audio") {
      const frozen = await freezeSource(offer.url, "audio", offer.versionId, stem(offer.name));
      const previous = project.value.independentAudio;
      const archived = previous ? [...previous.archived, {
        versionId: previous.versionId,
        capturedAt: previous.capturedAt,
        snapshotPath: previous.snapshotPath,
        sourceUrl: previous.sourceUrl,
      }] : [];
      project.value.independentAudio = {
        id: previous?.id || randomId(),
        label: stem(offer.name),
        sourceKey: offer.sourceKey,
        sourceUrl: offer.url,
        versionId: frozen.digest,
        capturedAt: new Date().toISOString(),
        snapshotPath: frozen.snapshotPath,
        mimeType: frozen.mimeType,
        duration: frozen.probed.duration,
        archived,
      };
      loadedAudioPath = "";
      noticeMessage.value = previous ? "已切换到新音轨；旧音频快照保留在工程记录里。" : "已加入独立音轨，原有片段对白仍按各段选择保留或静音。";
    } else {
      const existing = project.value.clips.filter(clip => clip.sourceKey === offer.sourceKey);
      const frozen = await freezeSource(offer.url, "video", offer.versionId, stem(offer.name));
      if (!existing.length) {
        const clip = makeClip(offer, frozen);
        project.value.clips.push({ ...clip, name: stem(offer.name) || `片段 ${project.value.clips.length + 1}` });
        selectedClipId.value = clip.id;
        noticeMessage.value = "已把源画面冻结为片段；后续上游重跑不会改动它。";
      } else {
        for (const clip of existing) {
          clip.archived.push({
            versionId: clip.versionId,
            capturedAt: clip.capturedAt,
            snapshotPath: clip.snapshotPath,
            sourceUrl: clip.sourceUrl,
          });
          clip.versionId = frozen.digest;
          clip.capturedAt = new Date().toISOString();
          clip.snapshotPath = frozen.snapshotPath;
          clip.mimeType = frozen.mimeType;
          clip.sourceUrl = offer.url;
          clip.duration = frozen.probed.duration;
          clip.width = frozen.probed.width;
          clip.height = frozen.probed.height;
          clip.fps = frozen.probed.fps;
          clip.hasAudio = frozen.probed.hasAudio;
          clip.inPoint = clamp(clip.inPoint, 0, Math.max(0, clip.outPoint - MIN_CLIP_LENGTH));
          clip.outPoint = clamp(clip.outPoint, clip.inPoint + MIN_CLIP_LENGTH, frozen.probed.duration);
          if (!clip.hasAudio) clip.muted = true;
        }
        noticeMessage.value = `已确认新版，${existing.length} 个片段改用新快照；旧版本仍可追溯，不会被删除。`;
      }
    }
    const next = { ...offered.value };
    delete next[offer.sourceKey];
    offered.value = next;
    const index = Math.max(0, project.value.clips.findIndex(clip => clip.id === selectedClipId.value));
    selectedClipId.value = project.value.clips[index]?.id || "";
    await nextTick();
    await renderPreviewAt(project.value.clips.length ? timelineStart(index) : 0, false);
  } catch (cause) {
    errorMessage.value = `导入失败：${messageOf(cause)}`;
  }
}

async function addVideoMaterial(material: Material) {
  if (exporting.value) return;
  const existing = Object.values(offered.value).find(offer => offer.sourceKey === `workspace:${material.path}`);
  if (existing && !isIgnored(existing)) {
    await acceptOffer(existing);
    return;
  }
  pausePlayback();
  try {
    const frozen = await freezeSource(material.path, "video", "", material.name);
    const offer: Offer = { sourceKey: `workspace:${material.path}`, kind: "video", url: material.path, name: material.name, mimeType: frozen.mimeType, versionId: frozen.digest, size: 0, detectedAt: new Date().toISOString() };
    const clip = makeClip(offer, frozen);
    project.value.clips.push(clip);
    selectedClipId.value = clip.id;
    showMaterials.value = false;
    noticeMessage.value = `已冻结并加入「${clip.name}」。`;
    await nextTick();
    await renderPreviewAt(timelineStart(project.value.clips.length - 1), false);
  } catch (cause) {
    errorMessage.value = `加入片段失败：${messageOf(cause)}`;
  }
}

async function setIndependentAudioFromMaterial(material: Material) {
  if (exporting.value) return;
  const existing = Object.values(offered.value).find(offer => offer.sourceKey === `workspace:${material.path}`);
  if (existing && !isIgnored(existing)) {
    await acceptOffer(existing);
    return;
  }
  try {
    const frozen = await freezeSource(material.path, "audio", "", material.name);
    const previous = project.value.independentAudio;
    project.value.independentAudio = {
      id: previous?.id || randomId(),
      label: stem(material.name),
      sourceKey: `workspace:${material.path}`,
      sourceUrl: material.path,
      versionId: frozen.digest,
      capturedAt: new Date().toISOString(),
      snapshotPath: frozen.snapshotPath,
      mimeType: frozen.mimeType,
      duration: frozen.probed.duration,
      archived: previous ? [...previous.archived, { versionId: previous.versionId, capturedAt: previous.capturedAt, snapshotPath: previous.snapshotPath, sourceUrl: previous.sourceUrl }] : [],
    };
    loadedAudioPath = "";
    showMaterials.value = false;
    noticeMessage.value = "已冻结并设为独立音轨；播放或导出时与保留的片段原声混合。";
  } catch (cause) {
    errorMessage.value = `设置音轨失败：${messageOf(cause)}`;
  }
}

function removeIndependentAudio() {
  if (exporting.value) return;
  pausePlayback();
  project.value.independentAudio = null;
  loadedAudioPath = "";
  if (externalAudioEl.value) {
    externalAudioEl.value.pause();
    externalAudioEl.value.removeAttribute("src");
  }
  noticeMessage.value = "已移除独立音轨；原文件与旧快照仍留在工作区。";
}

function timelineStart(index: number) {
  let total = 0;
  for (let cursor = 0; cursor < index; cursor += 1) total += clipLength(project.value.clips[cursor]);
  return total;
}

function locateTimeline(time: number) {
  const value = clamp(time, 0, totalDuration.value);
  let cursor = 0;
  for (let index = 0; index < project.value.clips.length; index += 1) {
    const clip = project.value.clips[index];
    const length = clipLength(clip);
    if (value < cursor + length || index === project.value.clips.length - 1) {
      return { index, offset: clamp(value - cursor, 0, length) };
    }
    cursor += length;
  }
  return { index: 0, offset: 0 };
}

function mediaReady(element: HTMLMediaElement) {
  return new Promise<void>((resolve, reject) => {
    if (element.readyState >= 1) {
      resolve();
      return;
    }
    const cleanup = () => {
      element.removeEventListener("loadedmetadata", onReady);
      element.removeEventListener("error", onError);
      clearTimeout(timer);
    };
    const onReady = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error("预览媒体无法解码")); };
    const timer = setTimeout(() => { cleanup(); reject(new Error("预览媒体加载超时")); }, 15000);
    element.addEventListener("loadedmetadata", onReady, { once: true });
    element.addEventListener("error", onError, { once: true });
  });
}

async function renderPreviewAt(time: number, resume: boolean) {
  if (!project.value.clips.length) return;
  const token = ++previewToken;
  const position = clamp(time, 0, Math.max(0, totalDuration.value - 0.001));
  let location = locateTimeline(time >= totalDuration.value ? Math.max(0, totalDuration.value - 0.04) : position);
  if (!project.value.clips[location.index]) return;
  const clip = project.value.clips[location.index];
  selectedClipId.value = clip.id;
  playhead.value = time >= totalDuration.value ? totalDuration.value : position;
  previewLoading.value = true;
  try {
    const video = playerEl.value;
    if (!video) return;
    if (loadedClipId.value !== clip.id) {
      const url = await ensureObjectUrl(clip.snapshotPath, clip.mimeType);
      if (token !== previewToken || !playerEl.value) return;
      loadedClipId.value = clip.id;
      loadedClipIndex.value = location.index;
      previewDimensions.value = { width: clip.width, height: clip.height };
      video.src = url;
      video.load();
      await mediaReady(video);
    }
    if (token !== previewToken || !playerEl.value) return;
    loadedClipIndex.value = location.index;
    video.muted = !resume || clip.muted || !clip.hasAudio;
    const localTime = clip.inPoint + clamp(location.offset, 0, Math.max(0, clipLength(clip) - 0.02));
    if (Math.abs(video.currentTime - localTime) > 0.015) video.currentTime = localTime;
    if (resume && playing.value) await video.play();
    else video.pause();
  } catch (cause) {
    if (token === previewToken) noticeMessage.value = `预览暂时不可用：${messageOf(cause)}。已冻结文件仍可用于导出。`;
  } finally {
    if (token === previewToken) previewLoading.value = false;
  }
}

async function prepareExternalAudio(resume: boolean) {
  const element = externalAudioEl.value;
  if (!element) return;
  const audio = project.value.independentAudio;
  if (!audio) {
    element.pause();
    return;
  }
  try {
    if (loadedAudioPath !== audio.snapshotPath) {
      const url = await ensureObjectUrl(audio.snapshotPath, audio.mimeType);
      loadedAudioPath = audio.snapshotPath;
      element.src = url;
      element.load();
      await mediaReady(element);
    }
    element.currentTime = Math.min(playhead.value, Math.max(0, (element.duration || audio.duration) - 0.02));
    element.muted = false;
    if (resume && playing.value) {
      if (playhead.value < (element.duration || audio.duration)) await element.play();
    } else {
      element.pause();
    }
  } catch (cause) {
    noticeMessage.value = `独立音轨预览不可用：${messageOf(cause)}。导出仍会使用冻结文件。`;
  }
}

async function startPlayback() {
  if (!project.value.clips.length || exporting.value) return;
  if (playing.value) return;
  if (playhead.value >= totalDuration.value - 0.02) playhead.value = 0;
  playing.value = true;
  await prepareExternalAudio(true);
  if (!playing.value) return;
  await renderPreviewAt(playhead.value, true);
  if (!playing.value) return;
  cancelAnimationFrame(rafHandle);
  rafHandle = requestAnimationFrame(tickPlayback);
}

function pausePlayback() {
  playing.value = false;
  previewToken += 1;
  cancelAnimationFrame(rafHandle);
  if (playerEl.value) {
    playerEl.value.pause();
    playerEl.value.muted = true;
  }
  if (externalAudioEl.value) externalAudioEl.value.pause();
  previewLoading.value = false;
}

function finishPlayback() {
  playing.value = false;
  cancelAnimationFrame(rafHandle);
  playhead.value = totalDuration.value;
  if (playerEl.value) {
    playerEl.value.pause();
    playerEl.value.muted = true;
  }
  if (externalAudioEl.value) externalAudioEl.value.pause();
}

function tickPlayback() {
  if (!playing.value) return;
  rafHandle = requestAnimationFrame(tickPlayback);
  if (switchingClip) return;
  const video = playerEl.value;
  const clip = project.value.clips[loadedClipIndex.value];
  if (!video || !clip) return;
  const length = clipLength(clip);
  const local = clamp(video.currentTime - clip.inPoint, 0, length);
  playhead.value = Math.min(totalDuration.value, timelineStart(loadedClipIndex.value) + local);
  if (video.currentTime >= clip.outPoint - 0.025 || video.ended) {
    const nextIndex = loadedClipIndex.value + 1;
    if (nextIndex >= project.value.clips.length) {
      finishPlayback();
      return;
    }
    switchingClip = true;
    void renderPreviewAt(timelineStart(nextIndex), true).finally(() => { switchingClip = false; });
    return;
  }
  const audio = externalAudioEl.value;
  const independent = project.value.independentAudio;
  if (audio && independent) {
    const available = audio.duration || independent.duration;
    if (playhead.value >= available - 0.02) {
      if (!audio.paused) audio.pause();
    } else if (Math.abs(audio.currentTime - playhead.value) > 0.12) {
      audio.currentTime = Math.min(playhead.value, Math.max(0, available - 0.02));
    }
  }
}

function togglePlay() {
  if (exporting.value || !project.value.clips.length) return;
  if (playing.value) pausePlayback();
  else void startPlayback();
}

async function restartPreview() {
  if (!project.value.clips.length) return;
  pausePlayback();
  playhead.value = 0;
  selectedClipId.value = project.value.clips[0].id;
  await renderPreviewAt(0, false);
}

function onSeekInput(event: Event) {
  pausePlayback();
  const value = Number((event.target as HTMLInputElement).value) || 0;
  playhead.value = clamp(value, 0, totalDuration.value);
  void renderPreviewAt(playhead.value, false);
}

async function selectClip(index: number) {
  if (exporting.value || dragFrom.value !== null) return;
  pausePlayback();
  const clip = project.value.clips[index];
  if (!clip) return;
  selectedClipId.value = clip.id;
  dragOver.value = null;
  await renderPreviewAt(timelineStart(index), false);
}

function setClipMuted(value: boolean) {
  if (!selectedClip.value || exporting.value) return;
  selectedClip.value.muted = value;
  void renderPreviewAt(playhead.value, false);
}

function moveSelected(direction: number) {
  const from = selectedIndex.value;
  const to = from + direction;
  if (to < 0 || to >= project.value.clips.length || exporting.value) return;
  pausePlayback();
  const next = [...project.value.clips];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  project.value.clips = next;
  selectedClipId.value = moved.id;
  playhead.value = timelineStart(to);
  void renderPreviewAt(playhead.value, false);
}

async function removeSelectedClip() {
  if (!selectedClip.value || exporting.value) return;
  pausePlayback();
  const index = selectedIndex.value;
  project.value.clips.splice(index, 1);
  selectedClipId.value = project.value.clips[Math.min(index, project.value.clips.length - 1)]?.id || "";
  playhead.value = 0;
  if (!project.value.clips.length) {
    previewToken += 1;
    loadedClipId.value = "";
    loadedClipIndex.value = -1;
    previewDimensions.value = { width: 0, height: 0 };
    if (playerEl.value) {
      playerEl.value.removeAttribute("src");
      playerEl.value.load();
    }
    noticeMessage.value = "已从成片移除片段；冻结源文件仍留在工作区。";
    return;
  }
  await nextTick();
  await renderPreviewAt(0, false);
  noticeMessage.value = "已从成片移除片段；冻结源文件仍留在工作区。";
}

function startReorder(index: number, event: DragEvent) {
  if (exporting.value) return;
  pausePlayback();
  dragFrom.value = index;
  dragOver.value = index;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
  }
}

function dropReorder(index: number) {
  if (dragFrom.value === null || exporting.value) return;
  const from = dragFrom.value;
  dragFrom.value = null;
  dragOver.value = null;
  if (from === index) return;
  const next = [...project.value.clips];
  const [moved] = next.splice(from, 1);
  next.splice(index, 0, moved);
  project.value.clips = next;
  selectedClipId.value = moved.id;
  playhead.value = timelineStart(index);
  void renderPreviewAt(playhead.value, false);
}

function endReorder() {
  dragFrom.value = null;
  dragOver.value = null;
}

function setTrim(side: TrimSide, value: number, preview = true) {
  const clip = selectedClip.value;
  if (!clip || exporting.value) return;
  const index = selectedIndex.value;
  if (side === "in") clip.inPoint = roundTime(clamp(value, 0, clip.outPoint - MIN_CLIP_LENGTH));
  else clip.outPoint = roundTime(clamp(value, clip.inPoint + MIN_CLIP_LENGTH, clip.duration));
  if (!preview) return;
  const local = side === "in" ? 0 : Math.max(0, clipLength(clip) - 0.04);
  playhead.value = timelineStart(index) + local;
  void renderPreviewAt(playhead.value, false);
}

function nudgeTrim(side: TrimSide, delta: number) {
  const clip = selectedClip.value;
  if (!clip) return;
  pausePlayback();
  setTrim(side, (side === "in" ? clip.inPoint : clip.outPoint) + delta);
}

function onTrimKey(side: TrimSide, event: KeyboardEvent) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || !selectedClip.value) return;
  event.preventDefault();
  pausePlayback();
  const clip = selectedClip.value;
  if (event.key === "Home") {
    setTrim(side, side === "in" ? 0 : clip.inPoint + MIN_CLIP_LENGTH);
    return;
  }
  if (event.key === "End") {
    setTrim(side, side === "in" ? clip.outPoint - MIN_CLIP_LENGTH : clip.duration);
    return;
  }
  const delta = event.shiftKey ? 0.01 : 0.1;
  if (event.key === "ArrowLeft") setTrim(side, (side === "in" ? clip.inPoint : clip.outPoint) - delta);
  if (event.key === "ArrowRight") setTrim(side, (side === "in" ? clip.inPoint : clip.outPoint) + delta);
}

function startTrimDrag(side: TrimSide, event: PointerEvent) {
  if (playing.value || exporting.value) return;
  pausePlayback();
  trimSide.value = side;
  (event.currentTarget as HTMLElement | null)?.focus();
  window.addEventListener("pointermove", onTrimMove);
  window.addEventListener("pointerup", stopTrimDrag, { once: true });
  window.addEventListener("pointercancel", stopTrimDrag, { once: true });
}

function onTrimMove(event: PointerEvent) {
  const rail = trimRailEl.value;
  const clip = selectedClip.value;
  if (!rail || !clip || !trimSide.value) return;
  event.preventDefault();
  const rect = rail.getBoundingClientRect();
  if (rect.width <= 0) return;
  const time = clamp((event.clientX - rect.left) / rect.width, 0, 1) * clip.duration;
  setTrim(trimSide.value, time);
}

function stopTrimDrag() {
  trimSide.value = null;
  window.removeEventListener("pointermove", onTrimMove);
  window.removeEventListener("pointercancel", stopTrimDrag);
}

function buildFilterGraph(clips: Clip[], independent: IndependentAudio | null, total: number, width: number, height: number, fps: number) {
  const parts: string[] = [];
  clips.forEach((clip, index) => {
    const start = clip.inPoint.toFixed(3);
    const end = clip.outPoint.toFixed(3);
    const duration = clipLength(clip).toFixed(3);
    parts.push(`[${index}:v]trim=start=${start}:end=${end},setpts=PTS-STARTPTS,scale=${width}:${height}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=${fps},format=yuv420p[v${index}]`);
    if (!clip.muted && clip.hasAudio) {
      parts.push(`[${index}:a]atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${duration},atrim=duration=${duration}[a${index}]`);
    } else {
      parts.push(`anullsrc=r=48000:cl=stereo,atrim=duration=${duration},asetpts=PTS-STARTPTS,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a${index}]`);
    }
  });
  parts.push(`${clips.map((_, index) => `[v${index}][a${index}]`).join("")}concat=n=${clips.length}:v=1:a=1[outv][outa]`);
  let finalAudio = "outa";
  if (independent) {
    const inputIndex = clips.length;
    const originalAudible = clips.some(clip => !clip.muted && clip.hasAudio);
    if (originalAudible) {
      parts.push(`[${inputIndex}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[extraaudio]`);
      parts.push(`[outa][extraaudio]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95:level=false[finalaudio]`);
    } else {
      parts.push(`[${inputIndex}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${total.toFixed(3)},atrim=duration=${total.toFixed(3)}[finalaudio]`);
    }
    finalAudio = "finalaudio";
  }
  return { graph: parts.join(";\n"), videoLabel: "outv", audioLabel: finalAudio };
}

function timemarkToSeconds(value: string) {
  const match = String(value || "").match(/(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

async function exportFilm() {
  if (exporting.value || busy.value === "import" || !project.value.clips.length) return;
  pausePlayback();
  exportController = new AbortController();
  exporting.value = true;
  exportError.value = "";
  noticeMessage.value = "";
  exportPercent.value = 0;
  const ws = files.getWorkspaceFiles();
  const frozenProject = clone(project.value);
  const clips = frozenProject.clips;
  const total = clips.reduce((sum, clip) => sum + clipLength(clip), 0);
  const dims = exportDimensions.value;
  const { graph, videoLabel, audioLabel } = buildFilterGraph(clips, frozenProject.independentAudio, total, dims.width, dims.height, dims.fps);
  const exportId = randomId();
  const outputPath = `${studioCache}/film-${exportId}.mp4`;
  let started = false;
  let completed = false;
  try {
    const session = await ffmpeg(exportController.signal);
    if (!exporting.value) return;
    const command = session();
    clips.forEach(clip => command.input(clip.snapshotPath));
    if (frozenProject.independentAudio) command.input(frozenProject.independentAudio.snapshotPath);
    command.complexFilter(graph);
    command.output(outputPath);
    command.videoCodec("libx264").audioCodec("aac").audioBitrate("192k");
    command.outputOptions([
      "-map", `[${videoLabel}]`, "-map", `[${audioLabel}]`,
      "-crf", "21", "-preset", "veryfast", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart", "-t", total.toFixed(3),
    ]);
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (cause?: unknown) => {
        if (settled) return;
        settled = true;
        if (cause) reject(cause instanceof Error ? cause : new Error(String(cause)));
        else resolve();
      };
      command.on("start", (line: string) => { started = true; lastExportCommand = String(line); });
      command.on("progress", (progress: any) => {
        const fromFrames = progress?.percent;
        const parsed = typeof fromFrames === "number" && Number.isFinite(fromFrames) ? fromFrames : (timemarkToSeconds(progress?.timemark) / Math.max(total, 0.01) * 100);
        exportPercent.value = Math.round(clamp(parsed, 0, 100));
      });
      command.on("error", (cause: unknown) => finish(cause));
      command.on("end", () => finish());
      try {
        command.run();
      } catch (cause) {
        finish(cause);
      }
    });
    const verified = await probeMedia(outputPath, "video");
    if (!(verified.duration > 0)) throw new Error("导出完成但结果无法读取");
    const record: ExportRecord = {
      id: exportId,
      path: outputPath,
      createdAt: new Date().toISOString(),
      clipCount: clips.length,
      totalDuration: total,
      width: dims.width,
      height: dims.height,
      fps: dims.fps,
      mode: frozenProject.independentAudio ? "保留片段原声 + 独立音轨" : (clips.some(clip => !clip.muted && clip.hasAudio) ? "只保留片段原声" : "全片静音"),
    };
    project.value.exports.unshift(record);
    (outputs.value as Record<string, unknown>).video = { dataType: "VIDEO", value: { url: outputPath, mimeType: "video/mp4" } };
    syncNodeData();
    exportPercent.value = 100;
    completed = true;
    noticeMessage.value = `已导出「${basename(outputPath)}」，${clips.length} 段，${fmtPrecise(total)}。`;
  } catch (cause) {
    if (exportController.signal.aborted) {
      noticeMessage.value = "已取消导出；未完成的文件不会列为成片。";
    } else {
      exportError.value = `导出未完成：${describeExportError(cause)}`;
    }
  } finally {
    if (!completed) {
      try { await ws.remove(outputPath); } catch { /* A cancelled encoder may not have created a target yet. */ }
    }
    exportController = null;
    exporting.value = false;
    exportPercent.value = 0;
  }
}

let lastExportCommand = "";

function cancelExport() {
  if (!exportController || !exporting.value) return;
  exportController.abort();
  exportError.value = "";
}

async function initialize() {
  if (initialized) return;
  errorMessage.value = "";
  const ws = files.getWorkspaceFiles();
  let loadedFromCanvas = false;
  let raw: unknown = node.data?.studioProject;
  if (raw && (raw as StudioProject).schemaVersion === 1) {
    loadedFromCanvas = true;
  } else {
    try {
      raw = await ws.readJson(projectFilePath);
      projectFileExists = true;
    } catch {
      raw = null;
    }
  }
  project.value = normalizeProject(raw);
  selectedClipId.value = project.value.clips[0]?.id || "";
  node.data.studioProject = clone(project.value);
  if (loadedFromCanvas) {
    try { await ws.readJson(projectFilePath); projectFileExists = true; } catch { projectFileExists = false; }
  }
  initialized = true;
  ready.value = true;
  saveState.value = projectFileExists ? "saved" : "idle";
  nodeEvent.on("input:videoInput", (values: any[] | any) => { void inspectIncoming("video", values); });
  nodeEvent.on("input:audioInput", (values: any[] | any) => { void inspectIncoming("audio", values); });
  await nextTick();
  if (project.value.clips.length) await renderPreviewAt(0, false);
}

watch(project, () => {
  if (ready.value) scheduleProjectSave();
}, { deep: true });

nodeEvent.on("save", async () => {
  if (initialized) await flushProject();
});
nodeEvent.on("delete", async () => {
  pausePlayback();
  cancelExport();
  if (initialized) await flushProject();
});

onMounted(() => { void initialize().catch(cause => { errorMessage.value = `无法打开工程：${messageOf(cause)}`; }); });

onBeforeUnmount(() => {
  pausePlayback();
  cancelExport();
  stopTrimDrag();
  if (saveTimer) clearTimeout(saveTimer);
  for (const url of objectUrls.values()) URL.revokeObjectURL(url);
  objectUrls.clear();
});
</script>

<style scoped>
.telaStudioNode { --ink: #0b141b; --panel: #12212b; --panel2: #172a35; --line: rgba(139, 184, 194, 0.18); --text: #eef5f1; --muted: #78929c; --accent: #ffb35a; --teal: #62d7bd; font-family: "Segoe UI", "Microsoft YaHei", sans-serif; color: var(--text); }
.telaStudioNode, .telaStudioNode * { box-sizing: border-box; }
.studioShell { --ink: #0b141b; --panel: #12212b; --panel2: #172a35; --line: rgba(139, 184, 194, 0.18); --text: #eef5f1; --muted: #78929c; --accent: #ffb35a; --teal: #62d7bd; position: relative; height: 696px; display: flex; flex-direction: column; overflow: hidden; border-radius: 13px; background: radial-gradient(120% 150% at 8% 0%, #172831 0%, #0b151c 58%, #091218 100%); border: 1px solid rgba(147, 199, 205, 0.16); box-shadow: inset 0 1px 0 rgba(255,255,255,0.055); font-size: 13px; line-height: 1.45; }
button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; }
button:disabled { opacity: 0.42; cursor: not-allowed; }
.studioHeader { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 14px 24px 10px; border-bottom: 1px solid var(--line); background: linear-gradient(90deg, rgba(255,179,90,0.065), transparent 40%); }
.brandBlock { display: flex; flex-direction: column; gap: 6px; }
.brandMark, .eyebrow { color: var(--accent); font-size: 10px; font-weight: 700; letter-spacing: 0.2em; }
.titleRow { display: flex; align-items: baseline; gap: 12px; }
h1 { margin: 0; font: 700 27px/1.05 Georgia, "Times New Roman", serif; letter-spacing: 0.02em; }
.edition { color: var(--muted); font-size: 11px; letter-spacing: 0.07em; }
.headerStatus { display: flex; align-items: center; gap: 12px; font-size: 12px; color: var(--muted); white-space: nowrap; }
.headerStatus strong { color: var(--text); font-size: 18px; font-family: Consolas, "SFMono-Regular", monospace; font-weight: 500; }
.saveState { display: inline-flex; align-items: center; gap: 6px; }
.saveState i { display: block; width: 6px; height: 6px; border-radius: 50%; background: var(--teal); box-shadow: 0 0 9px rgba(98,215,189,0.65); }
.saveState.saving i { background: var(--accent); animation: pulse 1.1s ease-in-out infinite; }
.saveState.error i { background: #ff6f73; }
.headerDivider { width: 1px; height: 16px; background: var(--line); }
.clipCount { color: #b5cbd0; }
.messageBar { position: absolute; z-index: 40; top: 140px; left: 24px; right: 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 8px 12px; border: 1px solid rgba(255,179,90,0.3); border-radius: 8px; background: #2a251d; color: #ffdcae; box-shadow: 0 12px 28px rgba(0,0,0,0.48); font-size: 12px; max-height: 96px; overflow: auto; }
.messageBar span { min-width: 0; overflow-wrap: anywhere; line-height: 1.5; }
.messageBar.messageError { border-color: rgba(255,111,115,0.45); background: #352126; color: #ffbabb; }
.messageBar button { flex: 0 0 auto; color: inherit; opacity: 0.65; font-size: 18px; line-height: 1; padding: 0 3px; }
.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 8px 24px; }
.toolGroup, .transport, .updateActions, .materialHeaderActions, .mixerActions, .exportActions, .inspectorMove, .emptyActions { display: flex; align-items: center; gap: 8px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; border-radius: 7px; border: 1px solid var(--line); background: rgba(136,177,188,0.075); color: #c9dce0; font-size: 12px; font-weight: 600; transition: background 0.16s, border-color 0.16s, transform 0.16s; }
.btn:hover:not(:disabled) { background: rgba(136,177,188,0.16); border-color: rgba(142,204,210,0.34); }
.btn:active:not(:disabled) { transform: translateY(1px); }
.btnAccent { color: #1b1408; background: var(--accent); border-color: #ffc278; box-shadow: 0 4px 16px rgba(255,179,90,0.13); }
.btnAccent:hover:not(:disabled) { background: #ffc473; border-color: #ffd297; }
.btnPlus { font-size: 17px; line-height: 0.8; margin-top: -1px; }
.btnGhost { background: transparent; border-color: transparent; color: var(--muted); padding-inline: 8px; }
.btnSmall { padding: 5px 10px; font-size: 11px; }
.btnTiny { padding: 4px 8px; font-size: 10px; border-radius: 5px; }
.btnDangerGhost { color: #ffa5aa; border-color: rgba(255,111,115,0.25); background: rgba(255,111,115,0.055); }
.btnDangerGhost:hover:not(:disabled) { background: rgba(255,111,115,0.14); border-color: rgba(255,111,115,0.42); }
.countBadge { min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9px; background: var(--accent); color: #201605; display: inline-grid; place-items: center; font-size: 10px; font-weight: 700; }
.playButton { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: #12221d; background: var(--teal); font-size: 13px; font-weight: 800; box-shadow: 0 0 0 4px rgba(98,215,189,0.075); transition: transform 0.16s, background 0.16s; }
.playButton:hover:not(:disabled) { background: #86e9d3; transform: scale(1.04); }
.transportTime { min-width: 108px; display: flex; align-items: baseline; gap: 5px; font-family: Consolas, monospace; font-variant-numeric: tabular-nums; }
.transportTime strong { font-size: 17px; font-weight: 500; color: var(--text); }
.transportTime span { font-size: 11px; color: var(--muted); }
.updateStack { position: absolute; z-index: 32; top: 140px; left: 24px; right: 24px; display: flex; flex-direction: column; gap: 7px; max-height: 154px; overflow-y: auto; filter: drop-shadow(0 16px 22px rgba(0,0,0,0.45)); }
.updateCard { display: flex; align-items: center; gap: 11px; padding: 9px 12px; border: 1px solid rgba(255,179,90,0.34); border-radius: 9px; background: linear-gradient(90deg, rgba(255,179,90,0.13), rgba(255,179,90,0.035)), #15242c; }
.updateIcon { width: 29px; height: 29px; flex: none; display: grid; place-items: center; border-radius: 8px; background: rgba(255,179,90,0.16); color: var(--accent); font-size: 17px; }
.updateCopy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.updateCopy strong { font-size: 12px; color: #ffe5c4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.updateCopy span { font-size: 11px; color: #afbec0; }
.updateActions { flex: none; }
.materialPanel { position: absolute; z-index: 20; left: 24px; right: 24px; top: 150px; max-height: 330px; display: flex; flex-direction: column; border-radius: 12px; background: #152630; border: 1px solid rgba(142,204,210,0.32); box-shadow: 0 22px 50px rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.3); overflow: hidden; }
.materialHeader { display: flex; justify-content: space-between; align-items: center; padding: 13px 16px 11px; border-bottom: 1px solid var(--line); background: linear-gradient(90deg, rgba(98,215,189,0.09), transparent 55%); }
.materialHeader h3 { margin: 3px 0 0; font-family: Georgia, "SimSun", serif; font-size: 18px; font-weight: 500; }
.scanNote { font-size: 11px; color: var(--muted); }
.iconButton { width: 26px; height: 26px; border-radius: 6px; color: var(--muted); font-size: 22px; font-weight: 300; line-height: 1; }
.iconButton:hover { color: var(--text); background: rgba(255,255,255,0.07); }
.materialScroll { overflow-y: auto; padding: 10px 16px 14px; display: flex; flex-direction: column; gap: 10px; }
.materialGroupTitle { display: block; margin-bottom: 6px; color: #89a7ae; font-size: 10px; letter-spacing: 0.07em; }
.materialGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.materialItem { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 6px 8px; border-radius: 6px; background: rgba(8,18,24,0.52); border: 1px solid rgba(139,184,194,0.09); }
.materialType { width: 19px; height: 19px; flex: none; display: grid; place-items: center; border-radius: 5px; color: var(--accent); background: rgba(255,179,90,0.12); font-size: 9px; }
.materialTypeAudio { color: var(--teal); background: rgba(98,215,189,0.12); }
.materialName { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #cadce0; font-size: 11px; }
.materialEmpty { padding: 26px 18px; color: var(--muted); font-size: 12px; text-align: center; }
.loadingPane { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: var(--muted); font-size: 12px; }
.loadingSpinner { display: block; width: 19px; height: 19px; border: 2px solid rgba(98,215,189,0.2); border-top-color: var(--teal); border-radius: 50%; animation: spin 0.8s linear infinite; }
.emptyPane { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 20px 80px 52px; }
.emptyFilm { position: relative; width: 158px; height: 104px; margin-bottom: 22px; transform: rotate(-3deg); filter: drop-shadow(0 13px 18px rgba(0,0,0,0.42)); }
.filmPerf { position: absolute; inset: 0 0 auto 0; height: 19px; background: var(--accent); border-radius: 4px 4px 0 0; opacity: 0.9; }
.filmPerf.bottom { inset: auto 0 0 0; border-radius: 0 0 4px 4px; opacity: 0.65; }
.filmWindow { position: absolute; left: 0; right: 0; top: 18px; bottom: 18px; display: flex; background: #203a47; }
.filmWindow span { flex: 1; display: grid; place-items: center; color: rgba(148,220,218,0.55); font: 15px Georgia, serif; border-right: 1px solid rgba(8,18,24,0.65); }
.filmWindow span:last-child { border: 0; }
.emptyPane h2 { margin: 9px 0 7px; font: 500 25px/1.25 Georgia, "SimSun", serif; }
.emptyPane p { max-width: 490px; margin: 0; color: #9ab1b9; font-size: 12px; line-height: 1.7; }
.emptyActions { margin-top: 18px; }
.emptySteps { display: flex; gap: 24px; margin-top: 28px; color: #6e8a93; font-size: 10px; letter-spacing: 0.03em; }
.emptySteps b { color: var(--accent); font-family: Consolas, monospace; margin-right: 5px; font-size: 10px; }
.incomingHint { margin-top: 15px; color: #d1e7df; font-size: 11px; }
.stage { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 247px; grid-template-rows: minmax(0, 1fr); gap: 19px; padding: 0 24px 12px; }
.viewerColumn { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.viewerFrame { position: relative; flex: 1; min-height: 210px; overflow: hidden; border-radius: 10px; background: #050b10; border: 1px solid rgba(149,202,210,0.2); box-shadow: inset 0 0 0 1px rgba(0,0,0,0.55), 0 10px 26px rgba(0,0,0,0.2); }
.previewVideo { display: block; width: 100%; height: 100%; object-fit: contain; background: #050b10; }
.viewerTopLabel, .viewerBottomLabel { position: absolute; pointer-events: none; font-size: 10px; letter-spacing: 0.04em; color: #bbd0d5; text-shadow: 0 1px 4px #000; }
.viewerTopLabel { left: 12px; top: 10px; display: flex; align-items: center; gap: 5px; }
.viewerBottomLabel { display: flex; justify-content: space-between; bottom: 9px; left: 12px; right: 12px; font-family: Consolas, monospace; color: #8ca3ac; }
.liveDot { width: 5px; height: 5px; border-radius: 50%; background: #829ca4; }
.liveDot.pulsing { background: var(--accent); box-shadow: 0 0 7px rgba(255,179,90,0.7); animation: pulse 1.1s ease-in-out infinite; }
.viewerClipName { margin-left: 8px; padding-left: 8px; border-left: 1px solid rgba(255,255,255,0.26); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.viewerLoading { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(5,11,16,0.35); }
.viewerPlay { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); width: 45px; height: 45px; border-radius: 50%; display: grid; place-items: center; color: #14150f; background: rgba(255,179,90,0.93); font-size: 15px; box-shadow: 0 6px 24px rgba(0,0,0,0.32); transition: transform 0.17s, background 0.17s; }
.viewerPlay:hover { background: #ffd193; transform: translate(-50%,-50%) scale(1.07); }
.scrubberRow { margin-top: 8px; height: 17px; display: flex; align-items: center; }
.seekRange { appearance: none; -webkit-appearance: none; width: 100%; height: 3px; margin: 0; border-radius: 2px; background: linear-gradient(90deg, var(--accent) 0%, var(--accent) var(--seekPercent, 30%), rgba(125,166,174,0.24) var(--seekPercent, 30%)); outline: none; cursor: pointer; }
.seekRange::-webkit-slider-thumb { -webkit-appearance: none; width: 11px; height: 11px; border-radius: 50%; background: var(--accent); border: 2px solid #16232a; box-shadow: 0 0 0 2px rgba(255,179,90,0.26); }
.seekRange:disabled { cursor: not-allowed; }
.viewerFoot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 2px 1px 7px; }
.mono { color: #c6d9dd; font: 11px Consolas, monospace; font-variant-numeric: tabular-nums; }
.mono i { color: #506c74; padding: 0 4px; font-style: normal; }
.viewerHint { color: #637f88; font-size: 9px; letter-spacing: 0.015em; }
.mixerCard { display: flex; align-items: center; gap: 10px; min-height: 51px; padding: 7px 10px; border-radius: 8px; background: rgba(16,37,46,0.88); border: 1px solid rgba(98,215,189,0.15); }
.mixerIcon { flex: none; width: 27px; height: 27px; border-radius: 7px; display: grid; place-items: center; color: var(--teal); background: rgba(98,215,189,0.1); font-size: 16px; }
.mixerCopy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.mixerCopy .eyebrow { color: #579e9b; font-size: 8px; letter-spacing: 0.14em; }
.mixerCopy strong { font-size: 11px; font-weight: 600; color: #d6e9e1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mixerCopy .mutedStrong { color: #748f97; font-weight: 400; }
.mixerCopy small { font-size: 9px; color: #749198; }
.mixerActions { flex: none; }
.inspector { min-width: 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 2px; }
.inspectorKicker { display: flex; align-items: center; gap: 7px; color: #7f9ca5; font-size: 10px; letter-spacing: 0.05em; }
.clipNumber { color: var(--accent); font: 12px Consolas, monospace; }
.clipDurationBadge { margin-left: auto; color: #bdd3d8; font: 10px Consolas, monospace; }
.inspectorTitle { margin: 3px 0 10px; font: 500 18px/1.3 Georgia, "SimSun", serif; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.trimBlock, .optionBlock, .versionCard { margin-bottom: 10px; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--line); background: rgba(16,34,44,0.64); }
.fieldLabel { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 8px; color: #9cb6bc; font-size: 10px; letter-spacing: 0.035em; }
.fieldLabel span { color: #e4b882; font: 10px Consolas, monospace; }
.trimRail { position: relative; height: 24px; margin: 0 5px; cursor: ew-resize; touch-action: none; }
.trimRailBase { position: absolute; left: 0; right: 0; top: 7px; height: 10px; border-radius: 3px; background: repeating-linear-gradient(90deg, rgba(138,176,184,0.24) 0 1px, transparent 1px 5px), #172b34; }
.trimRailActive { position: absolute; top: 7px; height: 10px; border-radius: 3px; background: linear-gradient(90deg, #e39549, #ffc779); box-shadow: 0 0 10px rgba(255,179,90,0.13); }
.trimDim { position: absolute; top: 7px; height: 10px; background: rgba(4,9,12,0.56); pointer-events: none; }
.trimDim.left { left: 0; border-radius: 3px 0 0 3px; }
.trimDim.right { right: 0; border-radius: 0 3px 3px 0; }
.trimHandle { appearance: none; position: absolute; top: 0; width: 8px; height: 24px; border-radius: 3px; background: #ffcb84; border: 1px solid #ffe1b9; box-shadow: 0 2px 7px rgba(0,0,0,0.4); cursor: ew-resize; touch-action: none; }
.trimIn { left: 0; }
.trimOut { right: 0; }
.trimHandle:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.trimReadout { display: flex; justify-content: space-between; color: #6d8992; font: 9px Consolas, monospace; padding-top: 4px; }
.nudgeRow { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 8px; color: #7f9ba3; font-size: 9px; }
.nudgeBtn { padding: 2px 5px; border: 1px solid rgba(139,184,194,0.18); border-radius: 4px; color: #c4d9db; background: rgba(125,167,176,0.08); font: 9px Consolas, monospace; }
.nudgeBtn:hover:not(:disabled) { background: rgba(125,167,176,0.18); }
.nudgeSplit { margin-left: 4px; }
.segmented { display: flex; padding: 2px; border-radius: 6px; background: #0d1c24; }
.segmented button { flex: 1; padding: 5px 7px; border-radius: 4px; color: #769199; font-size: 10px; font-weight: 600; }
.segmented button.active { color: #17201e; background: var(--teal); }
.segmented button:disabled { opacity: 0.35; }
.fieldHelp { margin: 7px 0 0; color: #6e8991; font-size: 9px; line-height: 1.55; }
.versionCard { background: rgba(15,29,39,0.56); }
.versionHead { display: flex; align-items: center; gap: 6px; font-size: 9px; color: #8aa3aa; }
.lockMark { color: var(--teal); font-size: 10px; }
.versionHead code { margin-left: auto; color: #ccdcd9; font: 9px Consolas, monospace; }
.versionSource { margin: 6px 0 5px; color: #b0c6ca; font: 9px Consolas, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.versionFoot { display: flex; justify-content: space-between; gap: 5px; color: #607e87; font-size: 8px; }
.archiveNote { color: #cca87e; }
.inspectorMove { display: flex; flex-wrap: wrap; gap: 5px; padding-top: 1px; }
.inspectorMove .btnDangerGhost { margin-left: auto; }
.timelineArea { padding: 0 24px 10px; flex: none; }
.timelineHeader { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 7px; }
.timelineHeader h3 { margin: 2px 0 0; font-size: 12px; color: #dbe9e8; font-weight: 600; letter-spacing: 0.02em; }
.timelineHeader small { color: #6d8992; font-weight: 400; font-size: 9px; margin-left: 10px; }
.timelineTotal { color: #75919a; font-size: 10px; }
.timelineTotal b { color: #e0eded; font: 12px Consolas, monospace; font-weight: 400; }
.ruler { position: relative; height: 14px; margin: 0 2px; border-left: 1px solid rgba(141,184,194,0.24); }
.ruler::before { content: ""; position: absolute; left: 0; right: 0; bottom: 2px; height: 1px; background: repeating-linear-gradient(90deg, rgba(136,178,187,0.28) 0 1px, transparent 1px 20px); }
.ruler span { position: absolute; bottom: 3px; transform: translateX(-50%); padding: 0 3px; background: #0d1921; color: #607e88; font: 8px Consolas, monospace; }
.ruler span:first-child { transform: none; }
.ruler span:last-child { transform: translateX(-100%); }
.sequenceTrack { display: flex; align-items: stretch; gap: 7px; min-height: 70px; padding: 6px; border: 1px solid rgba(139,184,194,0.17); border-radius: 9px; background: rgba(9,21,29,0.56); box-shadow: inset 0 2px 9px rgba(0,0,0,0.2); overflow-x: auto; }
.clipCard { position: relative; flex: 0 0 108px; min-width: 88px; display: flex; flex-direction: column; padding: 7px 10px 8px 12px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.11); background: linear-gradient(135deg, color-mix(in srgb, var(--clipTone) 26%, #182932) 0%, #14242e 58%, #10202a 100%); box-shadow: inset 3px 0 0 var(--clipTone), 0 2px 8px rgba(0,0,0,0.15); cursor: grab; user-select: none; transition: transform 0.16s, border-color 0.16s, box-shadow 0.16s, opacity 0.16s; }
.clipCard:hover { border-color: color-mix(in srgb, var(--clipTone) 55%, #c7d5d3); transform: translateY(-1px); }
.clipCard.selected { border-color: var(--clipTone); box-shadow: inset 3px 0 0 var(--clipTone), 0 0 0 1px color-mix(in srgb, var(--clipTone) 35%, transparent), 0 5px 16px rgba(0,0,0,0.27); }
.clipCard.muted { filter: saturate(0.62); }
.clipCard.dragSource { opacity: 0.34; }
.clipCard.dropTarget { border-color: var(--accent); transform: translateY(-2px); }
.clipCardTop { display: flex; justify-content: space-between; align-items: center; color: var(--clipTone); font: 9px Consolas, monospace; }
.clipOrdinal { font-weight: 700; letter-spacing: 0.04em; }
.clipLen { color: #a9c0c5; }
.clipCardName { flex: 1; margin: 5px 0 6px; color: #e4f0ee; font-size: 10px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clipCardFoot { display: flex; justify-content: space-between; align-items: center; color: #78939c; font-size: 8px; }
.clipVersion { font-family: Consolas, monospace; color: #92afb6; }
.clipAudioTag { color: #b8d7d1; }
.clipCardGrip { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); color: rgba(255,255,255,0.18); font-size: 12px; writing-mode: vertical-rl; letter-spacing: -2px; }
.addClipTile { flex: 0 0 65px; min-width: 59px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 1px dashed rgba(139,184,194,0.29); border-radius: 7px; color: #75919a; background: rgba(132,177,188,0.035); transition: background 0.16s, border-color 0.16s, color 0.16s; }
.addClipTile span { font-size: 20px; font-weight: 300; line-height: 1; }
.addClipTile small { font-size: 9px; }
.addClipTile:hover:not(:disabled) { color: var(--accent); border-color: rgba(255,179,90,0.55); background: rgba(255,179,90,0.06); }
.timelineFoot { display: flex; justify-content: space-between; gap: 12px; margin-top: 5px; color: #5e7c85; font-size: 8px; }
.exportDock { flex: none; display: flex; align-items: center; gap: 18px; padding: 12px 24px 13px; border-top: 1px solid var(--line); background: linear-gradient(90deg, rgba(98,215,189,0.045), rgba(13,28,37,0.65)); }
.exportCopy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.exportCopy .eyebrow { color: var(--teal); font-size: 8px; }
.exportCopy strong { font-size: 12px; color: #e8f2ef; font-weight: 600; }
.exportCopy small { color: #78949c; font-size: 9px; }
.exportButton { position: relative; overflow: hidden; flex: none; min-width: 156px; height: 36px; display: inline-flex; justify-content: center; align-items: center; gap: 10px; padding: 0 14px; border-radius: 7px; background: var(--accent); color: #1d160a; font-size: 11px; font-weight: 800; letter-spacing: 0.02em; box-shadow: 0 6px 18px rgba(255,179,90,0.16); }
.exportButton:hover:not(:disabled) { background: #ffc575; }
.exportButton b { font-size: 17px; font-weight: 400; }
.exportProgressTrack { position: absolute; inset: auto 0 0 0; height: 3px; background: rgba(48,26,8,0.16); }
.exportProgressTrack i { display: block; height: 100%; background: #4d3214; transition: width 0.2s linear; }
.exportError { position: absolute; left: 24px; right: 24px; bottom: 69px; z-index: 5; padding: 7px 12px; border-radius: 7px; background: #54252b; border: 1px solid #a64d55; color: #ffd2d3; font-size: 11px; box-shadow: 0 6px 16px rgba(0,0,0,0.3); }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
</style>
