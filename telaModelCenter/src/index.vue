<template>
  <nodeSkeleton v-bind="nodeProps" :previewReady="true" class="telaModelCenterNode" style="width: 460px">
    <div class="modelPanel">
      <header class="panelHead">
        <div>
          <div class="panelTitle">本机模型</div>
          <div class="panelSubtitle">Tela · MiniMax H3</div>
        </div>
        <button class="iconButton" type="button" title="刷新" :disabled="loading" @click="loadStatus(false)">
          {{ loading ? "…" : "刷新" }}
        </button>
      </header>

      <div v-if="status" class="summaryRow">
        <span :class="['summaryBadge', recipeSummaryReady ? 'isReady' : 'isWait']">
          {{ recipeSummaryText }}
        </span>
        <span class="diskInfo" :title="diskTitle">可用 {{ gigabytes(status.disk?.freeBytes) }}</span>
      </div>

      <section v-if="recipes.length" class="recipeList" aria-label="配方就绪状态">
        <article v-for="recipe in recipes" :key="recipe.id" :class="['recipeCard', { isReady: recipe.ready, isOptional: recipe.optional && !recipe.ready }]">
          <div class="recipeTop">
            <span class="recipeName">{{ recipe.label }}</span>
            <span :class="['recipeState', recipe.ready ? 'tone-ready' : recipe.optional ? 'tone-optional' : 'tone-blocked']">{{ recipeStateLabel(recipe) }}</span>
          </div>
          <div v-if="recipe.ready" class="recipeHint">该配方所需的模型均已校验，可在这个配方对应的视频节点使用。</div>
          <div v-else class="recipeBlockers">{{ blockerText(recipe) }}</div>
        </article>
      </section>

      <nav v-if="status" class="groupTabs" aria-label="模型分组">
        <button
          v-for="entry in groupedModels"
          :key="entry.id"
          type="button"
          :class="['groupTab', { isSelected: activeGroup === entry.id }]"
          @click="activeGroup = entry.id"
        >
          {{ entry.label }}<span class="tabCount">{{ entry.items.length }}</span>
        </button>
      </nav>

      <div v-if="error" class="banner bannerError">
        <div>{{ error }}</div>
        <button type="button" class="textButton" @click="loadStatus(false)">重新检测</button>
      </div>
      <div v-else-if="notice" class="banner bannerNotice">{{ notice }}</div>

      <div v-if="loading && !status" class="emptyState">正在连接本机模型后台…</div>
      <div v-else-if="!status && error" class="emptyState offlineHelp">
        <div class="offlineTitle">模型后台尚未启动</div>
        <div>请先在 Toonflow 里让 Tela 助手启动模型后台。启动一次后，可以在这里下载、暂停和校验模型。</div>
        <div class="offlineHint">让 Tela 助手执行 telaModels · action=start</div>
      </div>
      <div v-else-if="status" class="modelList">
        <div v-if="visibleModels.length === 0" class="emptyState">这个分组里没有模型。</div>
        <article
          v-for="item in visibleModels"
          :key="item.id"
          :class="['modelCard', { isOptional: !item.required }]"
        >
          <div class="modelTop">
            <div class="modelName">{{ item.name }}</div>
            <span :class="['stateDot', 'tone-' + toneOf(item)]"></span>
            <span :class="['stateText', 'tone-' + toneOf(item)]">{{ stateLabel(item) }}</span>
          </div>
          <div class="modelMeta">
            <span>{{ modelRoleLabel(item) }}</span>
            <span>·</span>
            <span v-if="!item.groups?.includes('text')">{{ gigabytes(item.bytes) }}</span>
            <span v-if="!item.groups?.includes('text')">·</span>
            <span class="techName" :title="item.filename">{{ item.filename }}</span>
          </div>

          <div v-if="hasActiveDownload(item)" class="jobBlock">
            <div class="progressTrack">
              <div class="progressFill" :style="{ width: progressPercent(item) + '%' }"></div>
            </div>
            <div class="progressText">
              <span>{{ progressPercent(item) }}%</span>
              <span>{{ gigabytes(taskOf(item)?.downloadedBytes) }} / {{ gigabytes(item.bytes) }}</span>
            </div>
            <div class="transferMeta">
              <span v-if="taskOf(item)?.status === 'paused'">已暂停，断点保留</span>
              <span v-else-if="taskOf(item)?.status === 'queued'">等待空闲下载位</span>
              <span v-else>{{ speedText(taskOf(item)?.speedBps) }} · 预计还需 {{ waitText(taskOf(item)?.etaSeconds) }}</span>
            </div>
          </div>
          <div v-else-if="taskOf(item)?.status === 'verifying'" class="verifyBlock">
            <div class="progressTrack isVerify"><div class="progressFill isMoving"></div></div>
            <div class="transferMeta">正在核对文件大小与 SHA-256，大模型可能需要一分钟左右。</div>
          </div>
          <div v-else-if="toneOf(item) === 'failed'" class="failureText">
            {{ taskOf(item)?.error || (item.installed ? "文件校验未通过，可以重新校验。" : "上次任务没有完成，可以重试。") }}
          </div>
          <div v-else-if="toneOf(item) === 'verified'" class="verifiedText">SHA-256 校验通过，文件可离线使用。</div>
          <div v-else-if="toneOf(item) === 'installed'" class="installedText">文件已在磁盘上，还没有做本轮 SHA-256 校验。</div>

          <footer class="modelActions">
            <template v-if="toneOf(item) === 'downloading'">
              <button type="button" class="actionButton" :disabled="isPending(item)" @click="pauseTask(item)">暂停</button>
              <button type="button" class="actionButton isDanger" :disabled="isPending(item)" @click="cancelTask(item)">取消</button>
            </template>
            <template v-else-if="toneOf(item) === 'queued'">
              <button type="button" class="actionButton isDanger" :disabled="isPending(item)" @click="cancelTask(item)">取消</button>
            </template>
            <template v-else-if="toneOf(item) === 'paused'">
              <button type="button" class="actionButton isPrimary" :disabled="isPending(item)" @click="resumeTask(item)">继续</button>
              <button type="button" class="actionButton isDanger" :disabled="isPending(item)" @click="cancelTask(item)">取消</button>
            </template>
            <template v-else-if="toneOf(item) === 'verifying' || toneOf(item) === 'completed'">
              <span class="workingText">{{ toneOf(item) === "verifying" ? "处理中" : "已完成" }}</span>
            </template>
            <template v-else-if="item.installed">
              <button type="button" class="actionButton isPrimary" :disabled="isPending(item)" @click="verifyItem(item)">
                {{ isPending(item) ? "准备中…" : (toneOf(item) === "verified" ? "重新校验" : "校验文件") }}
              </button>
              <span v-if="toneOf(item) === 'installed'" class="sizeHint">{{ gigabytes(item.bytes) }}</span>
            </template>
            <template v-else>
              <button type="button" class="actionButton isPrimary" :disabled="isPending(item)" @click="downloadItem(item)">
                {{ isPending(item) ? "准备中…" : (item.id === "singularityV3Int8" ? "下载 V3" : item.optional ? "下载备用" : "下载") }}
              </button>
              <span class="sizeHint">{{ gigabytes(item.bytes) }}</span>
              <span v-if="item.optionalHint" class="optionalHint">{{ item.optionalHint }}</span>
            </template>
          </footer>
        </article>
      </div>

      <footer v-if="status" class="panelFoot">
        <span>下载支持断点续传；取消会移除未完成的临时文件。</span>
        <span class="serviceState"><span class="liveDot"></span>本机后台在线</span>
      </footer>
    </div>
  </nodeSkeleton>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { nodeSkeleton, useNode } from "@toonflow/nodes-scaffold/runtime";

defineOptions({ inheritAttrs: false });

type ModelItem = {
  id: string;
  name: string;
  installed: boolean;
  optional: boolean;
  required: boolean;
  verified?: boolean;
  state?: string;
  bytes: number;
  partialBytes?: number;
  filename: string;
  groups?: string[];
  optionalHint?: string | null;
  sources?: { id: string; label: string }[];
};

type ModelTask = {
  id: string;
  kind: string;
  itemId: string;
  status: string;
  totalBytes?: number;
  downloadedBytes?: number;
  speedBps?: number;
  etaSeconds?: number | null;
  error?: string | null;
  updatedAt?: number;
};

type ModelStatus = {
  modelsDir: string;
  items: ModelItem[];
  tasks?: ModelTask[];
  recipes?: ModelRecipe[];
  counts?: { requiredInstalled?: number; requiredMissing?: number; recipesReady?: number; recipesTotal?: number };
  disk?: { freeBytes?: number };
};

type ModelRecipeDependency = {
  itemId?: string | null;
  role: string;
  filename: string;
  state: string;
  reason?: string;
};

type ModelRecipe = {
  id: string;
  modelId: string;
  label: string;
  optional?: boolean;
  verification: string;
  ready: boolean;
  state: string;
  blockers: ModelRecipeDependency[];
};

const { nodeProps } = useNode({ label: "Tela 模型中心" });
const serviceUrl = "http://127.0.0.1:18766";
const serviceHeaders = { "x-tela-model-client": "v1" };
const status = ref<ModelStatus | null>(null);
const loading = ref(false);
const error = ref("");
const notice = ref("");
const activeGroup = ref("all");
const pending = ref<string[]>([]);
let timer: ReturnType<typeof setInterval> | undefined;
let polling = false;
let mounted = true;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

const groupedModels = computed(() => {
  const items = status.value?.items || [];
  return [
    { id: "all", label: "全部", items: items.filter((item) => item.required) },
    { id: "fl2va", label: "FL2VA", items: items.filter((item) => ["fl2vInt8", "turbo8Fl2v"].includes(item.id)) },
    { id: "ref2va", label: "Ref2VA", items: items.filter((item) => ["ref2vInt8", "pikaRef2v", "anyflow2Ref2v", "singularityV3Int8"].includes(item.id)) },
    { id: "text", label: "文本", items: items.filter((item) => item.id === "textNvfp4") },
    { id: "optional", label: "可选", items: items.filter((item) => !item.required) },
  ];
});
const visibleModels = computed(() => groupedModels.value.find((entry) => entry.id === activeGroup.value)?.items || []);
const requiredTotal = computed(() => (status.value?.items || []).filter((item) => item.required).length);
const requiredInstalled = computed(() => (status.value?.items || []).filter((item) => item.required && item.installed).length);
const recipes = computed(() => status.value?.recipes || []);
const requiredRecipes = computed(() => recipes.value.filter((recipe) => !recipe.optional));
const recipesReady = computed(() => requiredRecipes.value.filter((recipe) => recipe.ready).length);
const optionalRecipesReady = computed(() => recipes.value.filter((recipe) => recipe.optional && recipe.ready).length);
const recipeSummaryReady = computed(() => requiredRecipes.value.length > 0 && recipesReady.value === requiredRecipes.value.length);
const recipeSummaryText = computed(() => requiredRecipes.value.length
  ? `${recipesReady.value} / ${requiredRecipes.value.length} 必需配方就绪 · ${requiredInstalled.value} / ${requiredTotal.value} 必需模型已安装${optionalRecipesReady.value ? ` · ${optionalRecipesReady.value} 个可选配方就绪` : ""}`
  : `${requiredInstalled.value} / ${requiredTotal.value} 必需模型已安装`);
const diskTitle = computed(() => status.value?.modelsDir ? `模型目录：${status.value.modelsDir}` : "");

function apiErrorText(cause: unknown) {
  const message = cause instanceof Error ? cause.message : String(cause);
  if (/Failed to fetch|NetworkError|ERR_CONNECTION|ECONNREFUSED|fetch failed/i.test(message)) {
    return "连接不到本机模型后台（127.0.0.1:18766）。请先让 Tela 助手启动模型后台。";
  }
  return message || "模型后台返回了未知错误。";
}

async function apiRequest(path: string, options: { method?: string; body?: unknown } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(serviceUrl + path, {
      method: options.method || "GET",
      headers: { ...serviceHeaders, ...(options.body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.error || payload?.message || `请求失败（${response.status}）`);
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

async function loadStatus(showSpinner = true) {
  if (polling) return;
  polling = true;
  if (showSpinner) loading.value = true;
  try {
    const payload = await apiRequest("/api/status");
    if (!mounted) return;
    status.value = payload;
    error.value = "";
  } catch (cause) {
    if (!mounted) return;
    error.value = apiErrorText(cause);
  } finally {
    polling = false;
    if (mounted) loading.value = false;
  }
}

function flash(message: string) {
  notice.value = message;
  if (noticeTimer) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.value = ""; }, 5000);
}

function taskOf(item: ModelItem) {
  const matches = (status.value?.tasks || []).filter((task) => task.itemId === item.id);
  matches.sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0));
  return matches.find((task) => ["downloading", "queued", "paused", "verifying", "failed"].includes(task.status)) || matches[0];
}

function toneOf(item: ModelItem) {
  const task = taskOf(item);
  if (task?.status === "downloading") return "downloading";
  if (task?.status === "queued") return "queued";
  if (task?.status === "paused") return "paused";
  if (task?.status === "verifying") return "verifying";
  // 已安装文件优先于之前的下载/校验失败记录；新发起的校验任务会在上面返回。
  if (item.installed) {
    if (task?.status === "failed" && task.kind === "verify") return "failed";
    return item.verified ? "verified" : "installed";
  }
  if (task?.status === "failed") return "failed";
  if (task?.status === "completed") return "completed";
  return item.state === "downloading" ? "downloading" : item.state === "paused" ? "paused" : item.state === "verifying" ? "verifying" : "missing";
}

function stateLabel(item: ModelItem) {
  return { downloading: "下载中", queued: "排队中", paused: "已暂停", verifying: "校验中", verified: "已校验", installed: "已安装", failed: "需处理", completed: "已完成", missing: "未安装" }[toneOf(item)] || "未安装";
}

function recipeStateLabel(recipe: ModelRecipe) {
  if (recipe.optional && recipe.state === "missing") return "可选未下载";
  return { ready: "就绪", candidate: "候选未验证", preparing: "依赖准备中", missing: "缺模型", unverified: "待校验", partial: "缓存未完成", invalid: "文件异常", paused: "下载暂停", failed: "需处理" }[recipe.state] || "未就绪";
}

function modelRoleLabel(item: ModelItem) {
  if (item.required) return "必需";
  return item.id === "singularityV3Int8" ? "独立可选底座" : "可选备用";
}

function blockerText(recipe: ModelRecipe) {
  if (!recipe.blockers.length) return recipe.verification === "verified" ? "当前依赖尚未全部通过校验。" : "这个配方还没有经过本机成片验证。";
  return recipe.blockers.map((blocker) => `${blocker.itemId || blocker.filename}：${blocker.reason || "未就绪"}`).join("；");
}

function hasActiveDownload(item: ModelItem) {
  const task = taskOf(item);
  return task?.kind === "download" && ["downloading", "queued", "paused"].includes(task.status);
}

function progressPercent(item: ModelItem) {
  const task = taskOf(item);
  const total = Number(task?.totalBytes || item.bytes || 0);
  const current = Number(task?.downloadedBytes || item.partialBytes || 0);
  return total > 0 ? Math.max(0, Math.min(100, Math.round((current / total) * 100))) : 0;
}

function gigabytes(bytes: number | undefined) {
  if (!bytes) return "—";
  const value = bytes / 1024 ** 3;
  return value >= 10 ? `${value.toFixed(1)} GB` : `${value.toFixed(2)} GB`;
}

function speedText(speed: number | undefined) {
  if (!speed || speed <= 0) return "正在获取速度";
  return `${(speed / 1024 ** 2).toFixed(2)} MB/s`;
}

function waitText(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined) return "计算中";
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} 秒`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟`;
  return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分钟`;
}

function isPending(item: ModelItem) {
  return pending.value.includes(item.id);
}

async function withPending(item: ModelItem, action: () => Promise<void>) {
  if (isPending(item)) return;
  pending.value = [...pending.value, item.id];
  error.value = "";
  try {
    await action();
    await loadStatus(false);
  } catch (cause) {
    error.value = apiErrorText(cause);
  } finally {
    pending.value = pending.value.filter((id) => id !== item.id);
  }
}

function downloadItem(item: ModelItem) {
  return withPending(item, async () => {
    const source = item.sources?.[0];
    if (!source) throw new Error("这个模型没有可用的下载源。");
    await apiRequest("/api/downloads", { method: "POST", body: { itemId: item.id, source: source.id } });
    flash(`已开始下载「${item.name}」。`);
  });
}

async function changeTask(item: ModelItem, action: "pause" | "resume" | "cancel") {
  const task = taskOf(item);
  if (!task) return;
  await apiRequest(`/api/downloads/${encodeURIComponent(task.id)}/${action}`, { method: "POST", body: {} });
}

function pauseTask(item: ModelItem) {
  return withPending(item, async () => {
    await changeTask(item, "pause");
    flash(`已暂停「${item.name}」，断点已保留。`);
  });
}

function resumeTask(item: ModelItem) {
  return withPending(item, async () => {
    await changeTask(item, "resume");
    flash(`已继续下载「${item.name}」。`);
  });
}

function cancelTask(item: ModelItem) {
  if (!window.confirm(`取消下载「${item.name}」？\n\n未完成的临时文件会被删除，已安装的文件不受影响。`)) return;
  return withPending(item, async () => {
    await changeTask(item, "cancel");
    flash(`已取消「${item.name}」的下载。`);
  });
}

function verifyItem(item: ModelItem) {
  return withPending(item, async () => {
    await apiRequest("/api/verify", { method: "POST", body: { itemId: item.id } });
    flash(`已开始校验「${item.name}」，结果会显示在节点里。`);
  });
}

onMounted(() => {
  mounted = true;
  void loadStatus();
  timer = setInterval(() => {
    if (status.value && !error.value) void loadStatus(false);
  }, 1500);
});

onBeforeUnmount(() => {
  mounted = false;
  if (timer) clearInterval(timer);
  if (noticeTimer) clearTimeout(noticeTimer);
});
</script>

<style scoped>
.telaModelCenterNode {
  width: 460px;
}
.modelPanel {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  color: #dce5eb;
  font: 12px/1.45 "Segoe UI", "Microsoft YaHei", sans-serif;
}
.panelHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 9px;
}
.panelTitle {
  color: #f4f7fa;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: 0.02em;
}
.panelSubtitle {
  margin-top: 1px;
  color: #8394a1;
  font-size: 11px;
}
.iconButton, .groupTab, .actionButton, .textButton {
  border: 1px solid #334553;
  border-radius: 6px;
  background: #1d2b35;
  color: #c9d7df;
  font: inherit;
  cursor: pointer;
}
.iconButton {
  padding: 4px 10px;
}
.iconButton:hover, .groupTab:hover, .actionButton:hover {
  border-color: #54768b;
  background: #263b47;
}
button:disabled {
  cursor: wait;
  opacity: 0.55;
}
.summaryRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.summaryBadge {
  border-radius: 999px;
  padding: 3px 9px;
  font-weight: 600;
}
.summaryBadge.isReady {
  background: #143d31;
  color: #75dfb5;
}
.summaryBadge.isWait {
  background: #493b1a;
  color: #f0cc75;
}
.recipeList {
  display: grid;
  gap: 6px;
  margin-bottom: 10px;
}
.recipeCard {
  border: 1px solid #47412d;
  border-radius: 7px;
  padding: 7px 9px;
  background: #28281f;
}
.recipeCard.isReady {
  border-color: #285443;
  background: #192e2a;
}
.recipeCard.isOptional {
  border-style: dashed;
  background: #18242d;
}
.recipeTop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.recipeName {
  min-width: 0;
  color: #e3edf1;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.recipeState {
  flex: none;
  font-size: 11px;
  font-weight: 600;
}
.tone-ready {
  color: #75dfb5;
}
.tone-blocked {
  color: #f0cc75;
}
.tone-optional {
  color: #92b6c8;
}
.recipeHint, .recipeBlockers {
  margin-top: 3px;
  color: #9bb3bc;
  font-size: 11px;
  overflow-wrap: anywhere;
}
.recipeBlockers {
  color: #e0bd7a;
}
.diskInfo {
  color: #92a7b3;
  font-size: 11px;
}
.groupTabs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding-bottom: 10px;
}
.groupTab {
  padding: 4px 8px;
  border-color: transparent;
  background: transparent;
  color: #93a5b1;
  font-size: 11px;
}
.groupTab.isSelected {
  border-color: #365064;
  background: #223746;
  color: #d7eefb;
}
.tabCount {
  margin-left: 4px;
  color: #657f8c;
  font-size: 10px;
}
.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  border-radius: 7px;
  padding: 7px 9px;
  font-size: 11px;
}
.bannerError {
  border: 1px solid #71484a;
  background: #352225;
  color: #f3b1b0;
}
.bannerNotice {
  border: 1px solid #2d5a58;
  background: #173331;
  color: #a2dfd6;
}
.textButton {
  flex: none;
  border: 0;
  background: transparent;
  color: #9ed6ff;
  padding: 1px 0;
}
.emptyState {
  border: 1px dashed #304552;
  border-radius: 10px;
  padding: 25px 12px;
  text-align: center;
  color: #8ba0ad;
}
.offlineHelp {
  padding: 19px 12px;
  color: #93a8b4;
  text-align: left;
}
.offlineTitle {
  margin-bottom: 5px;
  color: #e1edf4;
  font-size: 13px;
  font-weight: 600;
}
.offlineHint {
  margin-top: 8px;
  color: #6f8a99;
  font-family: Consolas, monospace;
  font-size: 11px;
}
.modelList {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 335px;
  overflow-y: auto;
  padding-right: 2px;
}
.modelList::-webkit-scrollbar {
  width: 5px;
}
.modelList::-webkit-scrollbar-thumb {
  border-radius: 8px;
  background: #38515f;
}
.modelCard {
  border: 1px solid #2b414f;
  border-radius: 9px;
  background: #172630;
  padding: 9px 10px 8px;
}
.modelCard.isOptional {
  border-style: dashed;
  background: #15222b;
}
.modelTop {
  display: flex;
  align-items: center;
  gap: 5px;
}
.modelName {
  flex: 1;
  min-width: 0;
  color: #e5eff5;
  font-size: 12px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.stateDot {
  flex: none;
  width: 6px;
  height: 6px;
  margin-left: 4px;
  border-radius: 50%;
  background: #7e94a2;
}
.stateText {
  flex: none;
  font-size: 10px;
  color: #92a8b5;
}
.tone-verified, .tone-installed { color: #83d7b4; }
.tone-verified.stateDot, .tone-installed.stateDot, .tone-completed.stateDot, .tone-completed { background: #59c496; color: #83d7b4; }
.tone-downloading, .tone-queued, .tone-paused, .tone-verifying { color: #e1be73; }
.tone-downloading.stateDot, .tone-queued.stateDot, .tone-paused.stateDot, .tone-verifying.stateDot { background: #e1be73; }
.tone-failed { color: #ed9b9b; }
.tone-failed.stateDot { background: #ec8c8c; }
.modelMeta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 3px;
  color: #7892a1;
  font-size: 10px;
}
.techName {
  max-width: 100%;
  color: #66808f;
  font-family: Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jobBlock, .verifyBlock {
  margin-top: 8px;
}
.progressTrack {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: #293d49;
}
.progressFill {
  height: 100%;
  min-width: 2px;
  border-radius: inherit;
  background: linear-gradient(90deg, #42a9a0, #80d5c1);
  transition: width 0.45s ease;
}
.progressFill.isMoving {
  width: 38%;
  animation: verifySlide 1.2s ease-in-out infinite alternate;
}
.progressTrack.isVerify {
  background: #34404a;
}
@keyframes verifySlide {
  from { transform: translateX(-20%); }
  to { transform: translateX(185%); }
}
.progressText {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  color: #bdd3dd;
  font-size: 10px;
}
.transferMeta {
  margin-top: 2px;
  color: #8197a3;
  font-size: 10px;
}
.failureText {
  margin-top: 6px;
  color: #e3a1a1;
  font-size: 10px;
  overflow-wrap: anywhere;
}
.verifiedText, .installedText {
  margin-top: 6px;
  color: #7ca795;
  font-size: 10px;
}
.installedText {
  color: #839ba7;
}
.modelActions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.actionButton {
  padding: 4px 11px;
  font-size: 11px;
}
.actionButton.isPrimary {
  border-color: #286b60;
  background: #1d483f;
  color: #a9e4ce;
}
.actionButton.isDanger {
  border-color: #664146;
  color: #e7adb0;
  background: #32242a;
}
.sizeHint, .workingText {
  color: #718795;
  font-size: 10px;
}
.optionalHint {
  flex-basis: 100%;
  color: #8b8d7a;
  font-size: 10px;
}
.panelFoot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid #243844;
  color: #6f8997;
  font-size: 10px;
}
.serviceState {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
  color: #79ad9d;
}
.liveDot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #64c79f;
  box-shadow: 0 0 5px #64c79f88;
}
</style>
