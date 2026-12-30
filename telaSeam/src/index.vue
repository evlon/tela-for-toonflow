<template>
  <nodeSkeleton v-bind="nodeProps" :previewReady="true" class="telaSeamNode" style="width: 560px">
    <div class="seamPanel nodrag nopan nowheel" @pointerdown.stop @mousedown.stop @dblclick.stop @keydown.stop>
      <header class="panelHead">
        <div>
          <div class="eyebrow">潜空间续拍 · 试制配方</div>
          <div class="panelTitle">让下一段接住前一段</div>
        </div>
        <button class="quietButton" type="button" :disabled="refreshing" @click="refreshStatus">
          {{ refreshing ? "检查中" : "刷新状态" }}
        </button>
      </header>

      <div :class="['serviceState', status?.ready ? 'isReady' : status ? 'isBlocked' : 'isOffline']">
        <span class="stateDot"></span>
        <div class="stateCopy">
          <strong>{{ status?.ready ? "本机续拍服务已就绪" : serviceError ? "尚未连接到续拍服务" : "正在检查本机服务" }}</strong>
          <span v-if="status?.ready">只在这台电脑上执行 · Tela 服务 {{ status.version }}</span>
          <span v-else-if="status && !status.ready">配方还缺少运行条件，请查看下方阻塞项。</span>
          <span v-else-if="serviceError">先让 Tela 助手启动本地桥，再点刷新。</span>
        </div>
      </div>

      <ul v-if="status?.blockers?.length" class="blockerList">
        <li v-for="item in status.blockers" :key="item">{{ item }}</li>
      </ul>

      <section class="seamExplainer" aria-label="续拍工作方式">
        <div class="recipeLine">
          <span class="recipeTag">FL2VA · Turbo8</span>
          <span>864 × 480</span>
          <span>24 fps</span>
          <span>带原生音频</span>
        </div>
        <div class="flowRow">
          <div class="flowStop">
            <span class="flowLabel">前段</span>
            <strong>39 帧</strong>
          </div>
          <span class="flowArrow">→</span>
          <div class="flowBridge">
            <span class="flowLabel">锁定这 39 帧的潜空间</span>
            <strong>交给续拍段接着写</strong>
          </div>
          <span class="flowArrow">→</span>
          <div class="flowStop isResult">
            <span class="flowLabel">续拍段</span>
            <strong>共 56 帧</strong>
          </div>
        </div>
        <p class="flowNote">续拍输出的前 39 帧与前段重合锁定，真正新增 17 帧；成片取续拍段共 56 帧，约 2.33 秒。不是两段拼接，也不是整段长视频。</p>
      </section>

      <section class="promptBlock">
        <label for="seam-prompt-a">前段提示词</label>
        <textarea
          id="seam-prompt-a"
          v-model="promptA"
          class="promptInput"
          rows="3"
          :maxlength="maxPromptChars"
          :disabled="running"
          placeholder="描述前段的画面、动作和声音。"
        ></textarea>
        <div class="inputMeta"><span>建立前 39 帧的潜空间起点</span><span>{{ promptA.length }} / {{ maxPromptChars }}</span></div>
      </section>

      <section class="promptBlock">
        <label for="seam-prompt-b">续拍提示词</label>
        <textarea
          id="seam-prompt-b"
          v-model="promptB"
          class="promptInput"
          rows="3"
          :maxlength="maxPromptChars"
          :disabled="running"
          placeholder="描述接下来发生什么。它有 39 帧的前文可以接住。"
        ></textarea>
        <div class="inputMeta"><span>在锁定的前文之后写 17 帧新画面</span><span>{{ promptB.length }} / {{ maxPromptChars }}</span></div>
      </section>

      <section class="seedRow">
        <label>
          <span>前段种子</span>
          <input v-model.number="seedA" type="number" min="1" step="1" :disabled="running" />
        </label>
        <label>
          <span>续拍种子</span>
          <input v-model.number="seedB" type="number" min="1" step="1" :disabled="running" />
        </label>
        <div class="seedHint">固定种子后，两段会记住各自的随机起点。</div>
      </section>

      <div v-if="formError || serviceError && !status" class="notice isError" role="alert">
        {{ formError || serviceError }}
      </div>
      <div v-else-if="notice" class="notice" role="status">{{ notice }}</div>

      <section v-if="job" :class="['jobCard', `is-${job.status}`]" aria-label="续拍任务进度">
        <div class="jobTop">
          <div>
            <div class="jobTitle">{{ phaseTitle }}</div>
            <div class="jobId">{{ job.id }}<template v-if="job.elapsedMs"> · 已用 {{ seconds(job.elapsedMs) }} 秒</template></div>
          </div>
          <span class="jobPercent">{{ job.progress }}%</span>
        </div>
        <div class="progressTrack"><div class="progressFill" :style="{ width: job.progress + '%' }"></div></div>
        <div class="stepRow">
          <span :class="{ isActive: job.phase === 'first', isDone: ['continue', 'decode', 'done'].includes(job.phase) }">① 生成前段</span>
          <span :class="{ isActive: job.phase === 'continue', isDone: ['decode', 'done'].includes(job.phase) }">② 接续潜空间</span>
          <span :class="{ isActive: job.phase === 'decode', isDone: job.phase === 'done' }">③ 解成带声成片</span>
        </div>
        <div v-if="job.error" class="jobError">{{ job.error }}</div>
        <div v-else-if="jobLost" class="jobError">服务可能重启过，当前记录已查不到。不会自动重复提交，以免重新占用显卡；请确认服务后重新开始。</div>
        <div v-else-if="job.status === 'completed'" class="savedState">
          <span>成片共 56 帧，已写入当前项目。</span>
        </div>
        <div class="jobActions">
          <button v-if="running" class="cancelButton" type="button" :disabled="cancelling" @click="cancelJob">
            {{ cancelling ? "正在取消" : "取消本次续拍" }}
          </button>
          <button v-if="!running && !jobLost" class="quietButton" type="button" @click="refreshJob(job.id)">核对任务</button>
        </div>
      </section>

      <section v-if="previewUrl" class="resultBlock" aria-label="已保存的成片">
        <div class="resultHead">
          <div>
            <div class="resultTitle">成片</div>
            <div class="resultPath" :title="outputFile?.url">{{ outputFile?.url }}</div>
          </div>
          <span class="resultMeta">56 帧 · 24 fps · AAC</span>
        </div>
        <div class="playerWrap nodrag nopan nowheel" @pointerdown.stop @mousedown.stop @dblclick.stop @keydown.stop>
          <video
            ref="videoElement"
            class="seamVideo"
            :src="previewUrl"
            playsinline
            preload="metadata"
            @click="togglePlayback"
            @loadedmetadata="playerReady = true"
            @timeupdate="syncPlayerTime"
            @ended="playerPlaying = false"
            @pause="playerPlaying = false"
            @play="playerPlaying = true"
          ></video>
          <button v-if="playerReady && !playerPlaying" class="playOverlay" type="button" aria-label="播放成片" title="播放" @click="togglePlayback">▶</button>
          <div class="playerBar">
            <button class="playerButton" type="button" :disabled="!playerReady" :aria-label="playerPlaying ? '暂停成片' : '播放成片'" @click="togglePlayback">{{ playerPlaying ? "Ⅱ" : "▶" }}</button>
            <span class="playerTime">{{ clock(playerTime) }}</span>
            <input class="playerRange" type="range" min="0" :max="playerDuration || 1" step="0.01" :value="playerTime" :disabled="!playerReady" aria-label="成片播放进度" @input="seekPlayer" />
            <span class="playerTime">{{ clock(playerDuration) }}</span>
            <button class="playerButton" type="button" :disabled="!playerReady" :aria-label="playerMuted ? '取消成片静音' : '静音成片'" :title="playerMuted ? '取消静音' : '静音'" @click="toggleMuted">{{ playerMuted ? "静" : "声" }}</button>
          </div>
        </div>
      </section>

      <footer class="panelFoot">
        <div class="footNote">
          <span v-if="status?.busy && !running">服务正在执行其他任务，本次暂不能提交。</span>
          <span v-else>只开放一个已实测配方。提交后会占用显卡，预览成片留在当前项目。</span>
        </div>
        <button class="primaryButton" type="button" :disabled="!canSubmit" @click="submitJob">
          {{ submitLabel }}
        </button>
      </footer>
    </div>
  </nodeSkeleton>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { nodeSkeleton, useNode, type NodeHandle } from "@toonflow/nodes-scaffold/runtime";

defineOptions({
  inheritAttrs: false,
  handles: [{ id: "video", type: "source", dataType: "VIDEO", label: "续拍成片" }] satisfies NodeHandle[],
});

type SeamJob = {
  id: string;
  recipeId: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  phase: "queued" | "first" | "continue" | "decode" | "done" | "failed" | "cancelled";
  progress: number;
  error: string | null;
  elapsedMs: number | null;
  framesA: number;
  framesB: number;
  output?: { video?: { url: string; bytes: number; sha256: string; mime: string }; baseLatent?: { sha256: string }; continuedLatent?: { sha256: string } } | null;
};
type SeamStatus = {
  ok: boolean;
  version: string;
  ready: boolean;
  blockers: string[];
  busy: boolean;
  activePhase?: string | null;
  recipe?: { id: string; framesA: number; framesB: number; fps: number; size: string; maxPromptChars: number; quantText: string; spark: string };
};
type SavedSeam = {
  promptA?: string;
  promptB?: string;
  seedA?: number;
  seedB?: number;
  jobId?: string;
  videoPath?: string;
};

const apiBase = "http://127.0.0.1:18765";
const recipeId = "tela-seam-fl2va-turbo8-v1";
const maxPromptChars = 4000;
const { node, nodeProps, outputs, files } = useNode({ label: "Tela 接缝续拍" });
const data = node.data as Record<string, unknown> & { telaSeam?: SavedSeam };
const saved = data.telaSeam ?? {};

const promptA = ref(saved.promptA ?? "");
const promptB = ref(saved.promptB ?? "");
const seedA = ref<number>(saved.seedA ?? 424242);
const seedB = ref<number>(saved.seedB ?? 424243);
const status = ref<SeamStatus | null>(null);
const job = ref<SeamJob | null>(null);
const serviceError = ref("");
const formError = ref("");
const notice = ref("");
const refreshing = ref(false);
const submitting = ref(false);
const cancelling = ref(false);
const jobLost = ref(false);
const polling = ref(false);
const videoElement = ref<HTMLVideoElement>();
const playerReady = ref(false);
const playerPlaying = ref(false);
const playerMuted = ref(false);
const playerTime = ref(0);
const playerDuration = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;

const outputFile = computed(() => outputs.value.video?.dataType === "VIDEO" ? outputs.value.video.value : undefined);
const previewUrl = files.useFileUrl(outputFile, reason => { formError.value = `成片读取失败：${reason}`; });
if (!outputFile.value && typeof saved.videoPath === "string" && saved.videoPath) {
  outputs.value.video = { dataType: "VIDEO", value: { url: saved.videoPath, mimeType: "video/mp4" } };
}

const running = computed(() => job.value?.status === "queued" || job.value?.status === "running");
const canSubmit = computed(() => !!status.value?.ready && !status.value.busy && !running.value && !submitting.value && !jobLost.value && !!promptA.value.trim() && !!promptB.value.trim() && promptA.value.length <= maxPromptChars && promptB.value.length <= maxPromptChars && Number.isSafeInteger(seedA.value) && Number.isSafeInteger(seedB.value) && seedA.value >= 1 && seedB.value >= 1);
const submitLabel = computed(() => submitting.value ? "正在提交" : running.value ? "正在续拍试制" : "开始续拍试制");
const phaseTitle = computed(() => {
  const current = job.value;
  if (!current) return "";
  if (current.status === "queued") return "等待开始";
  if (current.status === "completed") return "续拍完成";
  if (current.status === "cancelled") return "已取消，没有产生本次成片";
  if (current.status === "failed") return "本次续拍没有完成";
  if (current.phase === "first") return "① 正在生成前段 · 39 帧";
  if (current.phase === "continue") return "② 正在接续潜空间 · 共 56 帧";
  if (current.phase === "decode") return "③ 正在解成带声成片";
  return "正在准备续拍";
});

function seconds(ms: number | null | undefined) {
  return ms == null ? "0.0" : (ms / 1000).toFixed(1);
}
function clock(value: number) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const whole = Math.floor(value);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
function syncPlayerTime() {
  const video = videoElement.value;
  if (!video) return;
  playerTime.value = video.currentTime;
  playerDuration.value = Number.isFinite(video.duration) ? video.duration : 0;
}
function togglePlayback() {
  const video = videoElement.value;
  if (!video || !playerReady.value) return;
  if (video.paused) void video.play().catch(() => { playerPlaying.value = false; });
  else video.pause();
}
function seekPlayer(event: Event) {
  const video = videoElement.value;
  if (!video) return;
  const next = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(next)) video.currentTime = next;
}
function toggleMuted() {
  const video = videoElement.value;
  if (!video) return;
  video.muted = !video.muted;
  playerMuted.value = video.muted;
}
watch(() => node.selected, selected => {
  if (!selected) videoElement.value?.pause();
});
watch(previewUrl, () => {
  playerReady.value = false;
  playerPlaying.value = false;
  playerTime.value = 0;
  playerDuration.value = 0;
});
function remember(extra: Partial<SavedSeam> = {}) {
  data.telaSeam = { ...data.telaSeam, ...(outputFile.value ? { videoPath: outputFile.value.url } : {}), promptA: promptA.value, promptB: promptB.value, seedA: seedA.value, seedB: seedB.value, ...extra };
}
async function readJson(response: Response) {
  let body: Record<string, any> = {};
  try { body = await response.json(); } catch {}
  if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : `续拍服务返回 HTTP ${response.status}`);
  return body;
}
async function refreshStatus() {
  refreshing.value = true;
  try {
    status.value = await readJson(await fetch(`${apiBase}/api/seam/status`));
    serviceError.value = "";
  } catch (error: any) {
    status.value = null;
    serviceError.value = "还没有连接到本机续拍服务。先让 Tela 助手启动本地桥，再刷新状态。";
  } finally {
    refreshing.value = false;
  }
}
function schedulePoll() {
  if (timer) return;
  timer = setInterval(() => { void refreshJob(); }, 1800);
}
function stopPolling() {
  if (timer) clearInterval(timer);
  timer = undefined;
}
async function refreshJob(jobId = job.value?.id) {
  if (!jobId || polling.value) return;
  polling.value = true;
  try {
    const next = await readJson(await fetch(`${apiBase}/api/seam/jobs/${encodeURIComponent(jobId)}`)) as SeamJob;
    job.value = next;
    jobLost.value = false;
    if (next.status === "running" || next.status === "queued") {
      remember({ jobId });
      schedulePoll();
    } else {
      stopPolling();
      if (next.status === "completed") {
        try { await saveResult(next); notice.value = "续拍完成，成片已写入当前项目。"; }
        catch (error: any) { formError.value = `成片已生成，但保存到当前项目失败：${error?.message ?? error}`; }
      } else if (next.status === "cancelled") {
        notice.value = "续拍已取消，上次成片保持不变。";
      }
      await refreshStatus();
    }
  } catch (error: any) {
    const missing = typeof error?.message === "string" && /任务不存在|HTTP 404/.test(error.message);
    if (missing) { stopPolling(); jobLost.value = true; }
    else { serviceError.value = "续拍服务暂时不可达，稍后会自动再查。"; schedulePoll(); }
  } finally {
    polling.value = false;
  }
}
async function saveResult(next: SeamJob) {
  const remote = next.output?.video;
  if (!remote?.url || next.status !== "completed") throw new Error("任务完成但没有返回可保存的视频");
  const response = await fetch(`${apiBase}${remote.url}`);
  if (!response.ok) throw new Error(`下载成片返回 HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength) throw new Error("返回的视频为空文件");
  const videoPath = `assets/${node.id}/telaSeam/${next.id}-final.mp4`;
  const workspace = files.getWorkspaceFiles();
  try { await workspace.write(videoPath, bytes, true); }
  catch (error: any) {
    if (!/exist|已存在|存在/i.test(String(error?.message ?? error))) throw error;
  }
  outputs.value.video = { dataType: "VIDEO", value: { url: videoPath, mimeType: "video/mp4" } };
  remember({ jobId: next.id, videoPath });
}
async function submitJob() {
  if (!canSubmit.value) return;
  submitting.value = true;
  formError.value = "";
  notice.value = "";
  jobLost.value = false;
  try {
    const request = { recipeId, promptA: promptA.value.trim(), promptB: promptB.value.trim(), seedA: Number(seedA.value), seedB: Number(seedB.value) };
    const response = await fetch(`${apiBase}/api/seam/jobs`, { method: "POST", headers: { "Content-Type": "application/json", "X-Tela-Seam-Client": node.id }, body: JSON.stringify(request) });
    const created = await readJson(response) as SeamJob;
    job.value = created;
    remember({ jobId: created.id });
    schedulePoll();
  } catch (error: any) {
    formError.value = String(error?.message ?? error).replace(/^Error:\s*/, "");
  } finally {
    submitting.value = false;
  }
}
async function cancelJob() {
  if (!job.value || cancelling.value) return;
  cancelling.value = true;
  formError.value = "";
  try {
    job.value = await readJson(await fetch(`${apiBase}/api/seam/jobs/${encodeURIComponent(job.value.id)}/cancel`, { method: "POST", headers: { "Content-Type": "application/json", "X-Tela-Seam-Client": node.id }, body: "{}" })) as SeamJob;
    schedulePoll();
  } catch (error: any) {
    formError.value = `取消失败：${String(error?.message ?? error).replace(/^Error:\s*/, "")}`;
  } finally {
    cancelling.value = false;
  }
}

onMounted(() => {
  void refreshStatus();
  if (saved.jobId) {
    schedulePoll();
    void refreshJob(saved.jobId);
  }
});
onBeforeUnmount(() => { stopPolling(); });
</script>

<style scoped>
.seamPanel {
  display: grid;
  gap: 14px;
  padding: 2px 2px 4px;
  color: var(--el-text-color-primary, #24313a);
  font-size: 13px;
  line-height: 1.5;
}
.panelHead, .jobTop, .resultHead, .panelFoot, .recipeLine, .seedRow, .stepRow, .inputMeta, .flowRow {
  display: flex;
  align-items: center;
}
.panelHead { justify-content: space-between; gap: 12px; }
.eyebrow { margin-bottom: 3px; color: #8b5d2e; font-size: 10px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
.panelTitle { font-size: 20px; font-weight: 700; letter-spacing: -.025em; }
.quietButton, .cancelButton, .primaryButton {
  border: 1px solid var(--el-border-color, #d5dce1);
  border-radius: 9px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.quietButton { padding: 6px 10px; color: var(--el-text-color-secondary, #607080); }
.quietButton:hover:not(:disabled), .cancelButton:hover:not(:disabled) { background: rgba(127, 143, 154, .1); }
button:disabled { cursor: not-allowed; opacity: .48; }
.serviceState { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border: 1px solid #dce8df; border-radius: 11px; background: #f3f8f3; color: #315f45; }
.serviceState.isBlocked { border-color: #efd8c9; background: #fff7f0; color: #8a4d22; }
.serviceState.isOffline { border-color: var(--el-border-color-lighter, #e4e9ee); background: #f6f8fa; color: #586977; }
.stateDot { flex: 0 0 auto; width: 7px; height: 7px; margin-top: 6px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 3px rgba(49, 95, 69, .13); }
.stateCopy { display: grid; gap: 1px; }
.stateCopy strong { font-size: 12px; }
.stateCopy span { font-size: 11px; opacity: .85; }
.blockerList { margin: -4px 0 0; padding: 9px 12px 9px 27px; border-radius: 9px; background: #fff4e8; color: #8a4d22; font-size: 12px; }
.seamExplainer { padding: 13px 14px 12px; border: 1px solid var(--el-border-color-lighter, #e0e7ec); border-radius: 13px; background: linear-gradient(135deg, #fbf7f0, #f6f8f3); }
.recipeLine { flex-wrap: wrap; gap: 7px; color: #62707a; font-size: 11px; }
.recipeLine span + span::before { content: "·"; margin-right: 7px; color: #9aa7ae; }
.recipeLine .recipeTag::before { content: none; }
.recipeTag { padding: 2px 6px; border-radius: 5px; background: #e7dfcf; color: #684d2e; font-weight: 700; letter-spacing: .02em; }
.flowRow { justify-content: space-between; gap: 7px; margin-top: 12px; }
.flowStop, .flowBridge { flex: 1; display: grid; gap: 2px; padding: 8px 9px; border-radius: 9px; background: rgba(255, 255, 255, .76); }
.flowStop { flex: 0.65; }
.flowStop.isResult { border: 1px solid #b8d5c5; background: #eef8f1; }
.flowBridge { border: 1px dashed #c7b89f; background: transparent; }
.flowLabel { color: #77828a; font-size: 10px; }
.flowStop strong { font-size: 15px; white-space: nowrap; }
.flowBridge strong { color: #745838; font-size: 11px; font-weight: 600; }
.flowArrow { color: #9b8770; font-size: 16px; }
.flowNote { margin: 10px 0 0; color: #637078; font-size: 11px; line-height: 1.65; }
.promptBlock { display: grid; gap: 5px; }
.promptBlock label, .seedRow label > span { font-size: 12px; font-weight: 700; }
.promptInput, .seedRow input {
  box-sizing: border-box;
  width: 100%;
  border: 1px solid var(--el-border-color, #d5dce1);
  border-radius: 9px;
  background: var(--el-fill-color-blank, #fff);
  color: inherit;
  font: inherit;
}
.promptInput { min-height: 72px; padding: 9px 10px; resize: vertical; outline: none; }
.promptInput:focus, .seedRow input:focus { border-color: #8ca997; box-shadow: 0 0 0 2px rgba(82, 133, 103, .12); }
.promptInput::placeholder { color: #9ba7af; }
.inputMeta { justify-content: space-between; gap: 6px; color: #86939b; font-size: 10px; }
.seedRow { align-items: flex-end; gap: 10px; }
.seedRow label { display: grid; flex: 1; gap: 5px; }
.seedRow input { height: 32px; padding: 4px 8px; font-variant-numeric: tabular-nums; }
.seedHint { flex: 1.2; padding-bottom: 5px; color: #87939b; font-size: 10px; line-height: 1.5; }
.notice { padding: 8px 10px; border-radius: 9px; background: #eef6f0; color: #2c6345; font-size: 12px; word-break: break-word; }
.notice.isError { background: #fff1ec; color: #9b4127; }
.jobCard { display: grid; gap: 10px; padding: 12px; border: 1px solid var(--el-border-color-lighter, #e0e7ec); border-radius: 12px; background: #f9fafb; }
.jobCard.is-completed { background: #f3f8f3; }
.jobCard.is-failed, .jobCard.is-cancelled { background: #fcf6f1; }
.jobTop { align-items: flex-start; justify-content: space-between; gap: 10px; }
.jobTitle { font-size: 13px; font-weight: 700; }
.jobId { overflow: hidden; color: #8a969e; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.jobPercent { color: #52656f; font-size: 19px; font-weight: 700; font-variant-numeric: tabular-nums; }
.progressTrack { overflow: hidden; height: 5px; border-radius: 99px; background: #e3e9e6; }
.progressFill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #8e9c77, #4c8c72); transition: width .45s ease; }
.stepRow { justify-content: space-between; gap: 5px; color: #97a2a9; font-size: 10px; }
.stepRow span.isActive { color: #7a5730; font-weight: 700; }
.stepRow span.isDone { color: #448064; }
.jobError { padding: 8px 9px; border-radius: 7px; background: #fff0e5; color: #994521; font-size: 11px; word-break: break-word; }
.savedState { color: #367157; font-size: 11px; }
.jobActions { display: flex; justify-content: flex-end; }
.cancelButton { padding: 5px 10px; color: #8c4b30; font-size: 11px; }
.resultBlock { overflow: hidden; border: 1px solid #c8d9cc; border-radius: 12px; background: #f2f8f2; }
.resultHead { justify-content: space-between; gap: 10px; padding: 10px 12px; }
.resultTitle { font-weight: 700; }
.resultPath { overflow: hidden; max-width: 345px; color: #72817a; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.resultMeta { flex: 0 0 auto; color: #5c7564; font-size: 10px; }
.playerWrap { position: relative; overflow: hidden; background: #17221f; }
.seamVideo { display: block; width: 100%; height: 250px; object-fit: contain; background: #17221f; cursor: pointer; }
.playOverlay {
  position: absolute;
  top: 91px;
  left: 50%;
  width: 46px;
  height: 46px;
  padding-left: 4px;
  border: 1px solid rgba(255, 255, 255, .48);
  border-radius: 50%;
  background: rgba(20, 34, 29, .72);
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  transform: translateX(-50%);
  backdrop-filter: blur(5px);
}
.playerBar { display: flex; align-items: center; gap: 8px; padding: 7px 10px; background: #17221f; color: #dce9e1; }
.playerButton {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid rgba(220, 233, 225, .28);
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.playerTime { min-width: 27px; color: #a8beb0; font-size: 10px; font-variant-numeric: tabular-nums; }
.playerRange { flex: 1; min-width: 40px; accent-color: #8ebca0; cursor: pointer; }
.panelFoot { align-items: flex-end; justify-content: space-between; gap: 14px; padding-top: 2px; }
.footNote { max-width: 280px; color: #7a8890; font-size: 10px; line-height: 1.55; }
.primaryButton { flex: 0 0 auto; min-width: 116px; padding: 8px 13px; border-color: #356c58; background: #356c58; color: #fff; font-size: 12px; font-weight: 700; box-shadow: 0 2px 5px rgba(40, 83, 66, .16); }
.primaryButton:hover:not(:disabled) { background: #2d5e4d; }
.primaryButton:disabled { box-shadow: none; }
@media (max-width: 500px) {
  .flowRow { align-items: stretch; }
  .flowBridge { display: none; }
  .flowArrow { align-self: center; }
  .footNote { max-width: 210px; }
}
</style>
