export type CanvasMediaKind = "video" | "audio";

export type CanvasCandidate = {
  id: string;
  nodeId: string;
  nodeType: string;
  label: string;
  fileName: string;
  outputKey: string;
  kind: CanvasMediaKind;
  url: string;
  mimeType: string;
  canvasOrder: number;
  position: { x: number; y: number };
  nodeSummary: string;
};

export type CanvasNodeSummary = {
  id: string;
  type: string;
  label: string;
  outputKinds: string[];
  readyMediaCount: number;
  excerpt: string;
};

export type CanvasSnapshot = {
  scannedAt: string;
  nodesTotal: number;
  edgesTotal: number;
  relations: { from: string; to: string }[];
  candidates: CanvasCandidate[];
  nodeSummaries: CanvasNodeSummary[];
  omittedNodes: number;
};

export type EpisodeSegment<T extends { inPoint: number; outPoint: number }> = {
  clip: T;
  start: number;
  end: number;
  duration: number;
};

export type EpisodePlan<T extends { id: string; name: string; inPoint: number; outPoint: number }> = {
  index: number;
  title: string;
  start: number;
  end: number;
  duration: number;
  segments: EpisodeSegment<T>[];
};

export const STUDIO_MIN_EPISODE_SECONDS = 5;
export const STUDIO_MAX_EPISODE_SECONDS = 3600;

const collator = new Intl.Collator("zh-Hans-CN", { numeric: true, sensitivity: "base" });

export function clampNumber(value: unknown, low: number, high: number, fallback: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(low, Math.min(high, number));
}

export function basenameOf(path: string) {
  return String(path || "").split(/[\\/]/).pop() || String(path || "");
}

export function stemOf(path: string) {
  return basenameOf(path).replace(/\.[^.]+$/, "");
}

export function normalizeKind(value: unknown): CanvasMediaKind | null {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "video" || raw === "视频") return "video";
  if (raw === "audio" || raw === "音频" || raw === "声音") return "audio";
  return null;
}

export function guessMediaKind(url: string): CanvasMediaKind | null {
  const ext = basenameOf(url).match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() || "";
  if (["mp4", "m4v", "mov", "webm", "mkv"].includes(ext)) return "video";
  if (["wav", "mp3", "m4a", "aac", "flac", "ogg"].includes(ext)) return "audio";
  return null;
}

function addOutputCandidates(
  result: CanvasCandidate[],
  node: Record<string, any>,
  nodeId: string,
  nodeType: string,
  label: string,
  outputKey: string,
  rawValue: any,
  dataTypeHint: unknown,
  canvasOrder: number,
  position: { x: number; y: number },
  nodeSummary: string,
) {
  const values = Array.isArray(rawValue) ? rawValue : [rawValue];
  values.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!url) return;
    const kind = normalizeKind(dataTypeHint ?? item.dataType ?? item.mediaType ?? item.type) || guessMediaKind(url);
    if (!kind) return;
    result.push({
      id: `canvas:${nodeId}:${outputKey}${values.length > 1 ? `:${index}` : ""}`,
      nodeId,
      nodeType,
      label,
      fileName: basenameOf(url),
      outputKey,
      kind,
      url,
      mimeType: typeof item.mimeType === "string" && item.mimeType ? item.mimeType : (kind === "video" ? "video/mp4" : "audio/wav"),
      canvasOrder,
      position,
      nodeSummary,
    });
  });
}

/** Read live VueFlow nodes into a small, presentation-safe canvas snapshot. No prompts or API data leave the host. */
export function snapshotCanvas(nodes: any[], edges: any[], selfId: string): CanvasSnapshot {
  const candidates: CanvasCandidate[] = [];
  const nodeSummaries: CanvasNodeSummary[] = [];

  for (let canvasOrder = 0; canvasOrder < nodes.length; canvasOrder += 1) {
    const node = nodes[canvasOrder] as Record<string, any>;
    const nodeId = String(node?.id ?? "");
    if (!nodeId) continue;
    const data = node?.data && typeof node.data === "object" ? node.data as Record<string, any> : {};
    const nodeType = String(node?.type ?? "");
    const label = String(data.label ?? node?.label ?? nodeId);
    const position = {
      x: Number.isFinite(Number(node?.position?.x)) ? Number(node.position.x) : 0,
      y: Number.isFinite(Number(node?.position?.y)) ? Number(node.position.y) : 0,
    };
    if (nodeId === selfId || /mergeexport|telastudio/i.test(nodeType)) continue;

    const outputs = data.outputs && typeof data.outputs === "object" ? data.outputs : {};
    const outputKinds: string[] = [];
    const nodeSummary = String(data.prompt ?? data.text ?? data.content ?? data.description ?? data.script ?? data.markdown ?? data.title ?? data.name ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
    let readyMediaCount = 0;

    for (const [outputKey, rawOutput] of Object.entries(outputs)) {
      if (!rawOutput || typeof rawOutput !== "object") continue;
      const output = rawOutput as Record<string, any>;
      const dataType = String(output.dataType ?? "").toUpperCase();
      if (dataType) for (const kind of dataType.split(/[^A-Z]+/).filter(Boolean)) if (!outputKinds.includes(kind)) outputKinds.push(kind);
      const before = candidates.length;
      addOutputCandidates(candidates, node, nodeId, nodeType, label, outputKey, output.value, output.dataType, canvasOrder, position, nodeSummary);
      const added = candidates.slice(before);
      for (const candidate of added) if (!outputKinds.includes(candidate.kind.toUpperCase())) outputKinds.push(candidate.kind.toUpperCase());
      readyMediaCount += added.length;
    }

    nodeSummaries.push({ id: nodeId, type: nodeType, label, outputKinds, readyMediaCount, excerpt: nodeSummary });
  }

  candidates.sort((a, b) => {
    // Keep the author's numbered shot names in natural order; identical names retain canvas order.
    const named = collator.compare(a.label, b.label);
    return named || a.canvasOrder - b.canvasOrder || collator.compare(a.outputKey, b.outputKey);
  });

  const relations = edges.map((edge: any) => ({ from: String(edge?.source ?? ""), to: String(edge?.target ?? "") })).filter(edge => edge.from && edge.to);
  return { scannedAt: new Date().toISOString(), nodesTotal: nodes.length, edgesTotal: edges.length, relations, candidates, nodeSummaries, omittedNodes: 0 };
}

export function planEpisodes<T extends { id: string; name: string; inPoint: number; outPoint: number }>(clips: T[], targetSeconds: number, sourceKeyOf: (clip: T) => string, fps = 24): EpisodePlan<T>[] {
  const target = clampNumber(targetSeconds, STUDIO_MIN_EPISODE_SECONDS, STUDIO_MAX_EPISODE_SECONDS, 60);
  const lengths = clips.map(clip => Math.max(0, Number(clip.outPoint) - Number(clip.inPoint)));
  const total = lengths.reduce((sum, value) => sum + value, 0);
  if (!(total > 0)) return [];
  const boundaries: { start: number; end: number }[] = [];
  for (let start = 0; start < total - 0.000001; start += target) boundaries.push({ start, end: Math.min(total, start + target) });
  // A sub-frame tail cannot be encoded as a meaningful episode. Keep that
  // fraction with the preceding episode instead of emitting an empty clip.
  const frameSeconds = 1 / Math.max(1, Number(fps) || 24);
  if (boundaries.length > 1) {
    const last = boundaries[boundaries.length - 1];
    if (last.end - last.start < frameSeconds) {
      boundaries[boundaries.length - 2].end = total;
      boundaries.pop();
    }
  }
  const cursorAt = (index: number) => lengths.slice(0, index).reduce((sum, value) => sum + value, 0);
  const starts = clips.map((_, index) => cursorAt(index));
  return boundaries.map(({ start, end }, episodeIndex) => {
    const segments: EpisodeSegment<T>[] = [];
    clips.forEach((clip, clipIndex) => {
      const clipStart = starts[clipIndex];
      const clipEnd = clipStart + lengths[clipIndex];
      const intersectStart = Math.max(start, clipStart);
      const intersectEnd = Math.min(end, clipEnd);
      if (intersectEnd - intersectStart <= 0.000001) return;
      const offsetStart = intersectStart - clipStart;
      const offsetEnd = intersectEnd - clipStart;
      const sliced = { ...clip, inPoint: clip.inPoint + offsetStart, outPoint: clip.inPoint + offsetEnd } as T;
      segments.push({ clip: sliced, start: intersectStart, end: intersectEnd, duration: intersectEnd - intersectStart });
    });
    return {
      index: episodeIndex,
      title: `第 ${episodeIndex + 1} 集`,
      start,
      end,
      duration: end - start,
      segments,
    };
  });
}

export function describeProposalSelection(selectedIds: string[], candidates: CanvasCandidate[], existingKeys: Set<string>, audioId: string | null) {
  const byId = new Map(candidates.map(candidate => [candidate.id, candidate]));
  const newVideos = [...new Set(selectedIds)].map(id => byId.get(id)).filter((item): item is CanvasCandidate => Boolean(item && item.kind === "video" && !existingKeys.has(item.id)));
  const unknown = [...new Set(selectedIds)].filter(id => !byId.has(id));
  const audio = audioId ? byId.get(audioId) || null : null;
  return { newVideos, unknown, audio: audio && audio.kind === "audio" ? audio : null };
}
