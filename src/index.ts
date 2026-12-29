import { z } from "zod";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, openSync, statSync } from "node:fs";
import { appendFile, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import providerTemplate from "./telaLocalH3.source.ts";
import bridgeTemplate from "./telaCliBridge.source.ts";
import modelServiceTemplate from "./telaModelService.source.ts";
import { FL2V_TURBO_LORA_FILES, TELA_RECIPES } from "./recipes.ts";

const providerFileName = "telaLocalH3.ts";
const providerId = "telaLocalH3";
const verifiedRecipes = TELA_RECIPES.filter(recipe => recipe.verification === "verified");
const recipeModelIds = verifiedRecipes.map(recipe => recipe.modelId);
const defaultPort = 18765;
const defaultModelPort = 18766;
const modelClientHeader = "x-tela-model-client";
const isWindows = process.platform === "win32";
const textEncoders = {
  nvfp4a8: "qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors",
  int8: "qwen3vl_32b_minimax_h3_int8_convrot.safetensors",
};

type ToolConfig = {
  telaExe: string;
  modelsDir: string;
  ffmpegDir: string;
  port: number;
  modelPort: number;
  textQuant: "nvfp4a8" | "int8" | "auto";
  sparkEnabled: boolean;
};

const text = (value: unknown) => JSON.stringify(value);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function validateConfig(raw: unknown): ToolConfig {
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};

  const readString = (key: string) => {
    const value = input[key];
    if (value === undefined || value === null) return "";
    if (typeof value !== "string") throw new Error(`配置项 ${key} 必须是字符串`);
    return value.trim();
  };
  const telaExe = readString("telaExe");
  const modelsDir = readString("modelsDir");
  const ffmpegDir = readString("ffmpegDir");

  const rawPort = input.port === undefined || input.port === null || input.port === "" ? defaultPort : input.port;
  const port = typeof rawPort === "string" ? Number(rawPort.trim()) : rawPort;
  if (typeof port !== "number" || !Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error("Tela 服务端口必须是 1024–65535 的整数。");
  }
  const rawModelPort = input.modelPort === undefined || input.modelPort === null || input.modelPort === "" ? defaultModelPort : input.modelPort;
  const modelPort = typeof rawModelPort === "string" ? Number(rawModelPort.trim()) : rawModelPort;
  if (typeof modelPort !== "number" || !Number.isInteger(modelPort) || modelPort < 1024 || modelPort > 65535) {
    throw new Error("模型中心端口必须是 1024–65535 的整数。");
  }
  if (modelPort === port) throw new Error("模型中心端口不能与 Tela 视频服务端口相同。");

  const textQuant = input.textQuant === undefined || input.textQuant === null || input.textQuant === "" ? "nvfp4a8" : input.textQuant;
  if (textQuant !== "nvfp4a8" && textQuant !== "int8" && textQuant !== "auto") {
    throw new Error("文本编码器量化只支持 nvfp4a8、int8 或 auto。");
  }
  const sparkEnabled = input.sparkEnabled === undefined || input.sparkEnabled === null ? true : input.sparkEnabled;
  if (typeof sparkEnabled !== "boolean") throw new Error("sparkEnabled 必须是布尔值。");

  return { telaExe, modelsDir, ffmpegDir, port, modelPort, textQuant, sparkEnabled };
}

function runtimeRoot() {
  const override = process.env.TELA_FOR_TOONFLOW_HOME?.trim();
  return override ? path.resolve(override) : path.join(os.homedir(), ".telaForToonflow");
}

function statePath(runtimeDir: string) {
  return path.join(runtimeDir, "server.json");
}

function logPath(runtimeDir: string) {
  return path.join(runtimeDir, "tela-server.log");
}

function absoluteFromConfig(cwd: string, configured: string) {
  const resolved = path.resolve(cwd, configured);
  return resolved;
}

function findOnPath(command: string) {
  const result = spawnSync(isWindows ? "where.exe" : "which", [command], {
    encoding: "utf8",
    windowsHide: true,
    timeout: 5000,
  });
  if (result.status !== 0) return null;
  const lines = String(result.stdout ?? "").replace(/^\uFEFF/, "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return lines.find(line => existsSync(line)) ?? null;
}

function resolveTelaExe(config: ToolConfig, cwd: string) {
  if (config.telaExe) {
    const candidate = absoluteFromConfig(cwd, config.telaExe);
    if (!existsSync(candidate) || !statSync(candidate).isFile()) {
      throw new Error(`找不到配置的 Tela 可执行文件：${candidate}。请检查插件设置里的「Tela 可执行文件」路径。`);
    }
    return candidate;
  }
  const candidates: string[] = [];
  const fromEnv = process.env.TELA_EXE?.trim();
  if (fromEnv) candidates.push(absoluteFromConfig(cwd, fromEnv));
  const fromPath = findOnPath(isWindows ? "tela.exe" : "tela");
  if (fromPath) candidates.push(fromPath);
  if (isWindows) {
    const localAppData = process.env.LOCALAPPDATA;
    const programFiles = process.env.ProgramFiles;
    if (localAppData) {
      candidates.push(path.join(localAppData, "tela", "app", "bin", "tela.exe"));
      candidates.push(path.join(localAppData, "tela", "bin", "tela.exe"));
    }
    if (programFiles) candidates.push(path.join(programFiles, "tela", "app", "bin", "tela.exe"));
    candidates.push(path.join(os.homedir(), ".tela", "app", "bin", "tela.exe"));
  } else {
    candidates.push("/usr/local/bin/tela", "/usr/bin/tela", path.join(os.homedir(), ".tela", "bin", "tela"));
  }
  const found = candidates.find(candidate => existsSync(candidate) && statSync(candidate).isFile());
  if (found) return found;
  throw new Error("找不到 Tela 可执行文件。请安装 Tela，或在插件设置里填写 tela.exe 的完整路径。");
}

function resolveModelsDir(config: ToolConfig, cwd: string) {
  if (config.modelsDir) {
    const candidate = absoluteFromConfig(cwd, config.modelsDir);
    if (!existsSync(candidate) || !statSync(candidate).isDirectory()) {
      throw new Error(`找不到配置的 Tela 模型目录：${candidate}。请检查插件设置里的「模型目录」。`);
    }
    return candidate;
  }
  const candidates: string[] = [];
  const fromEnv = process.env.TELA_MODELS?.trim();
  if (fromEnv) candidates.push(absoluteFromConfig(cwd, fromEnv));
  candidates.push(path.join(os.homedir(), ".tela", "models"));
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) candidates.push(path.join(localAppData, "tela", "models"));
  const found = candidates.find(candidate => existsSync(candidate) && statSync(candidate).isDirectory());
  if (found) return found;
  throw new Error("找不到 Tela 模型目录。请在插件设置里填写包含 diffusion_models、text_encoders、vae、loras 的模型根目录。");
}

function resolveFfmpegDir(config: ToolConfig, cwd: string) {
  const candidates: string[] = [];
  if (config.ffmpegDir) {
    const configured = absoluteFromConfig(cwd, config.ffmpegDir);
    const looksLikeFile = /\.(exe|cmd|bat)$/i.test(configured);
    candidates.push(looksLikeFile ? path.dirname(configured) : configured);
    if (!looksLikeFile) candidates.push(path.join(configured, "bin"));
  }
  const fromPath = findOnPath(isWindows ? "ffmpeg.exe" : "ffmpeg");
  if (fromPath) candidates.push(path.dirname(fromPath));
  if (existsSync(process.execPath)) {
    const besideData = path.resolve(path.dirname(process.execPath), "..", "..", "data", "ffmpeg");
    candidates.push(path.join(besideData, "bin"), besideData);
  }
  if (isWindows) {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) candidates.push(path.join(localAppData, "toonflow", "data", "ffmpeg", "bin"));
  }
  const ffmpegName = isWindows ? "ffmpeg.exe" : "ffmpeg";
  const ffprobeName = isWindows ? "ffprobe.exe" : "ffprobe";
  const found = candidates.find(dir => existsSync(path.join(dir, ffmpegName)) && existsSync(path.join(dir, ffprobeName)));
  if (found) return found;
  throw new Error("找不到 FFmpeg / FFprobe。请在插件设置里填写同时包含 ffmpeg 和 ffprobe 的目录（Tela 需要它们）；Toonflow 自带的那份位于其 data/ffmpeg/bin。");
}

function findModel(modelsDir: string, fileName: string, folders: string[]) {
  const candidates = [modelsDir, ...folders.map(folder => path.join(modelsDir, folder))];
  return candidates.map(dir => path.join(dir, fileName)).find(file => existsSync(file) && statSync(file).isFile()) ?? null;
}

function checkModels(modelsDir: string, textQuant: ToolConfig["textQuant"]) {
  const missing: string[] = [];
  const optionalMissing: string[] = [];
  const resolved = verifiedRecipes.map(recipe => {
    const checkpoint = findModel(modelsDir, recipe.checkpoint, ["diffusion_models"]);
    const reportMissing = (message: string) => {
      if (recipe.optional) optionalMissing.push(message);
      else missing.push(message);
    };
    if (!checkpoint) reportMissing(`${recipe.checkpoint}（diffusion_models，${recipe.label} 的模型底座）`);
    const loras = recipe.loras.map(lora => {
      const candidates = (FL2V_TURBO_LORA_FILES as readonly string[]).includes(lora.file) ? FL2V_TURBO_LORA_FILES : [lora.file];
      const found = candidates.map(name => findModel(modelsDir, name, ["loras"])).find(Boolean) ?? null;
      if (!found) reportMissing(`${candidates[0]}（loras，${recipe.label} 所需 LoRA）`);
      return { file: lora.file, path: found, name: found ? candidates.find(name => name === path.basename(found)) ?? lora.file : lora.file };
    });
    return { recipe, checkpoint, loras, optional: recipe.optional === true, available: Boolean(checkpoint && loras.every(lora => lora.path)) };
  });
  const fl2v = resolved.find(item => !item.recipe.reference);
  const ref2v = resolved.find(item => item.recipe.reference);
  const dit = fl2v?.checkpoint ?? null;
  const ref2vDit = ref2v?.checkpoint ?? null;
  const lora = fl2v?.loras[0]?.name ?? null;
  const pikaLora = ref2v?.loras[0]?.name ?? null;
  const videoVae = findModel(modelsDir, "minimax_h3_video_vae_int8_convrot.safetensors", ["vae"]);
  if (!videoVae) missing.push("minimax_h3_video_vae_int8_convrot.safetensors（vae）");
  const audioVae = findModel(modelsDir, "minimax_h3_audio_vae_fp32.safetensors", ["vae"]);
  if (!audioVae) missing.push("minimax_h3_audio_vae_fp32.safetensors（vae）");

  let textEncoder: string | null = null;
  if (textQuant === "auto") {
    for (const file of Object.values(textEncoders)) {
      const found = findModel(modelsDir, file, ["text_encoders"]);
      if (found) { textEncoder = found; break; }
    }
    if (!textEncoder) missing.push("qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors 或 qwen3vl_32b_minimax_h3_int8_convrot.safetensors（text_encoders）");
  } else {
    const wanted = textEncoders[textQuant];
    textEncoder = findModel(modelsDir, wanted, ["text_encoders"]);
    if (!textEncoder) missing.push(`${wanted}（text_encoders，当前选择 text=${textQuant}）`);
  }

  return {
    ok: missing.length === 0,
    dir: modelsDir,
    missing,
    optionalMissing,
    files: { dit, ref2vDit, videoVae, audioVae, textEncoder, lora, pikaLora },
    recipes: resolved.map(item => ({
      id: item.recipe.id,
      modelId: item.recipe.modelId,
      checkpoint: item.checkpoint,
      optional: item.optional,
      available: item.available,
      loRAs: item.loras.map(lora => ({ ...lora, path: lora.path ? path.relative(modelsDir, lora.path) : null })),
    })),
  };
}

function isProcessAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function tasklistImageName(pid: number) {
  if (!isWindows) return null;
  const result = spawnSync("tasklist.exe", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], {
    encoding: "utf8",
    windowsHide: true,
    timeout: 5000,
  });
  if (result.status !== 0) return null;
  for (const line of String(result.stdout ?? "").split(/\r?\n/)) {
    if (!line.startsWith('"')) continue;
    const match = /^"((?:[^"]|"")*)","(\d+)"/.exec(line);
    if (match && Number(match[2]) === pid) return match[1].replace(/""/g, '"');
  }
  return null;
}

function isTelaProcessAlive(pid: number) {
  if (!pid || pid <= 0) return false;
  if (isWindows) {
    const image = tasklistImageName(pid);
    const name = image ? path.basename(image).toLowerCase() : "";
    return name === "tela.exe" || name === "bun.exe";
  }
  return isProcessAlive(pid);
}

async function readState(runtimeDir: string) {
  try {
    const parsed = JSON.parse(await readFile(statePath(runtimeDir), "utf8"));
    if (parsed && Number.isInteger(parsed.pid) && parsed.pid > 0 && Number.isInteger(parsed.port) && parsed.port > 0) {
      return parsed as { pid: number; port: number; startedAt?: string; exe?: string };
    }
  } catch {
    // 没有状态文件或内容损坏，按未启动处理。
  }
  return null;
}

async function probeTela(port: number, timeoutMs = 1200) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const result: any = { baseUrl, reachable: false, healthStatus: 0, health: null, ready: false, readyStatus: 0 };
  try {
    const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
    result.reachable = true;
    result.healthStatus = response.status;
    const bodyText = await response.text();
    if (response.ok) {
      try { result.health = JSON.parse(bodyText); } catch { result.health = null; }
    }
  } catch {
    return result;
  }
  try {
    const response = await fetch(`${baseUrl}/readyz`, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
    result.readyStatus = response.status;
    result.ready = response.ok;
    await response.body?.cancel();
  } catch {
    // readyz 暂时不可达，服务可能仍在加载权重。
  }
  return result;
}

function isTelaHealth(health: any) {
  return !!health && typeof health === "object" && health.status === "ok" && health.implementation === "tela-cli-bridge";
}

async function readLogTail(runtimeDir: string, lines = 60) {
  try {
    const content = await readFile(logPath(runtimeDir), "utf8");
    return content.split(/\r?\n/).slice(-Math.max(1, lines)).join("\n");
  } catch {
    return "";
  }
}

function modelStatePath(runtimeDir: string) {
  return path.join(runtimeDir, "model-service.json");
}

function modelLogPath(runtimeDir: string) {
  return path.join(runtimeDir, "model-service.log");
}

function resolveModelRootTarget(config: ToolConfig, cwd: string) {
  if (config.modelsDir) return absoluteFromConfig(cwd, config.modelsDir);
  try { return resolveModelsDir(config, cwd); }
  catch { return path.join(os.homedir(), ".tela", "models"); }
}

async function readModelState(runtimeDir: string) {
  try {
    const parsed = JSON.parse(await readFile(modelStatePath(runtimeDir), "utf8"));
    if (parsed && Number.isInteger(parsed.pid) && parsed.pid > 0 && Number.isInteger(parsed.port) && parsed.port > 0) {
      return parsed as { pid: number; port: number; startedAt?: string; modelsDir?: string };
    }
  } catch { /* 首次使用或旧状态损坏 */ }
  return null;
}

function isModelProcessAlive(pid: number) {
  if (!pid || pid <= 0) return false;
  if (!isProcessAlive(pid)) return false;
  if (!isWindows) return true;
  const image = tasklistImageName(pid);
  return !image || ["bun.exe", "node.exe"].includes(path.basename(image).toLowerCase());
}

function isModelHealth(health: any) {
  return !!health && health.service === "telaModelCenter" && health.ok === true;
}

async function probeModelService(port: number, timeoutMs = 1500) {
  const url = `http://127.0.0.1:${port}`;
  try {
    const response = await fetch(`${url}/api/health`, { headers: { Accept: "application/json", [modelClientHeader]: "v1" }, signal: AbortSignal.timeout(timeoutMs) });
    const body: any = await response.json().catch(() => null);
    return { reachable: true, url, health: response.ok && isModelHealth(body) ? body : null };
  } catch {
    return { reachable: false, url, health: null };
  }
}

async function modelRequest(port: number, method: string, route: string, body?: unknown, timeoutMs = 30000) {
  let response: Response;
  try {
    response = await fetch(`http://127.0.0.1:${port}${route}`, {
      method,
      headers: { Accept: "application/json", "Content-Type": "application/json", [modelClientHeader]: "v1" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error: any) {
    throw new Error(`无法连接 Tela 模型中心（127.0.0.1:${port}）：${error?.message ?? error}`);
  }
  const raw = await response.text();
  let parsed: any = null;
  try { parsed = JSON.parse(raw); } catch { /* 非 JSON */ }
  if (!response.ok || parsed?.ok === false) throw new Error(parsed?.error || raw.slice(0, 500) || `Tela 模型中心返回 HTTP ${response.status}`);
  return parsed;
}

function summarizeModelService(status: any) {
  if (!status) return null;
  return {
    ok: true,
    version: status.version,
    pid: status.pid,
    startedAt: status.startedAt,
    modelsDir: status.modelsDir,
    textQuant: status.textQuant,
    counts: status.counts,
    disk: status.disk,
    activeTasks: (status.tasks ?? []).filter((task: any) => ["queued", "downloading", "verifying", "paused", "failed"].includes(task.status)),
    items: (status.items ?? []).map((item: any) => ({ id: item.id, name: item.name, installed: item.installed, verified: item.verified, required: item.required, state: item.state, bytes: item.bytes, finalBytes: item.finalBytes, partialBytes: item.partialBytes, optional: item.optional, optionalHint: item.optionalHint ?? null, sources: item.sources })),
    recipes: (status.recipes ?? []).map((recipe: any) => ({
      id: recipe.id,
      modelId: recipe.modelId,
      label: recipe.label,
      optional: recipe.optional === true,
      verification: recipe.verification,
      ready: recipe.ready,
      state: recipe.state,
      blockers: (recipe.blockers ?? []).map((dependency: any) => ({ itemId: dependency.itemId, role: dependency.role, filename: dependency.filename, state: dependency.state, reason: dependency.reason })),
    })),
  };
}

async function modelServiceOverview(config: ToolConfig, cwd: string) {
  const runtimeDir = runtimeRoot();
  const state = await readModelState(runtimeDir);
  const probe = await probeModelService(config.modelPort);
  const running = probe.reachable && !!probe.health;
  let status: any = null;
  let error: string | null = null;
  if (running) {
    try { status = await modelRequest(config.modelPort, "GET", "/api/status"); }
    catch (caught: any) { error = caught?.message ?? String(caught); }
  }
  return {
    running, url: probe.url, owned: running && !!state && state.pid === probe.health?.pid,
    pid: running ? probe.health?.pid ?? null : null,
    portOccupied: probe.reachable && !running,
    logFile: modelLogPath(runtimeDir), error,
    status: summarizeModelService(status),
  };
}

async function ensureModelService(config: ToolConfig, cwd: string) {
  const runtimeDir = runtimeRoot();
  await mkdir(runtimeDir, { recursive: true });
  const logFile = modelLogPath(runtimeDir);
  const scriptPath = path.join(runtimeDir, "tela-model-service.mjs");
  const modelsDir = resolveModelRootTarget(config, cwd);
  let state = await readModelState(runtimeDir);
  if (state && !isModelProcessAlive(state.pid)) {
    await unlink(modelStatePath(runtimeDir)).catch(() => {});
    state = null;
  }
  if (state && state.port !== config.modelPort) {
    throw new Error(`本插件的模型中心仍在端口 ${state.port} 运行（PID ${state.pid}）。请先调用 telaModels action=stop，再改为端口 ${config.modelPort}。`);
  }
  let probe = await probeModelService(config.modelPort);
  if (probe.reachable && !probe.health) throw new Error(`端口 ${config.modelPort} 已被另一个不响应 Tela 模型中心健康检查的服务占用；请修改插件设置里的「模型中心端口」。`);
  if (probe.health) {
    const status = await modelRequest(config.modelPort, "PUT", "/api/config", { modelsDir, textQuant: config.textQuant });
    if (!state) {
      state = { pid: status.pid, port: config.modelPort, startedAt: status.startedAt, modelsDir };
      await writeFile(modelStatePath(runtimeDir), JSON.stringify(state, null, 2), "utf8");
    }
    return { started: false, alreadyRunning: true, pid: status.pid, port: config.modelPort, logFile, ...status };
  }
  if (!state) {
    await writeFile(scriptPath, modelServiceSource(), "utf8");
    const env: Record<string, string | undefined> = { ...process.env, TELA_MODELS: modelsDir, TELA_TEXT_QUANT: config.textQuant, TELA_MODEL_PORT: String(config.modelPort), TELA_FOR_TOONFLOW_HOME: runtimeDir };
    await appendFile(logFile, `\n[${new Date().toISOString()}] starting Tela model center: ${process.execPath} ${scriptPath}\n`, "utf8");
    const logFd = openSync(logFile, "a");
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(process.execPath, [scriptPath], { cwd: runtimeDir, env, detached: true, windowsHide: true, stdio: ["ignore", logFd, logFd] });
    } finally { closeSync(logFd); }
    if (!child.pid) throw new Error(`无法启动 Tela 模型中心后台，请查看日志：${logFile}`);
    child.once("error", () => { /* 启动轮询会报告退出与日志 */ });
    child.unref();
    state = { pid: child.pid, port: config.modelPort, startedAt: new Date().toISOString(), modelsDir };
    await writeFile(modelStatePath(runtimeDir), JSON.stringify(state, null, 2), "utf8");
  }
  const begin = Date.now();
  while (Date.now() - begin < 15000) {
    await sleep(300);
    if (!isModelProcessAlive(state.pid)) {
      await unlink(modelStatePath(runtimeDir)).catch(() => {});
      let log = "";
      try { log = (await readFile(logFile, "utf8")).split(/\r?\n/).slice(-30).join("\n"); } catch { /* 无日志 */ }
      throw new Error(`Tela 模型中心后台启动后退出（PID ${state.pid}）。请查看日志：${logFile}\n${log}`);
    }
    probe = await probeModelService(config.modelPort);
    if (probe.health) {
      const status = await modelRequest(config.modelPort, "GET", "/api/status");
      return { started: true, alreadyRunning: false, pid: state.pid, port: config.modelPort, logFile, ...status };
    }
  }
  throw new Error(`Tela 模型中心在 15 秒内没有就绪（PID ${state.pid}）。它可能仍在启动，请稍后重试或查看 ${logFile}`);
}

async function stopModelService(config: ToolConfig) {
  const runtimeDir = runtimeRoot();
  const state = await readModelState(runtimeDir);
  if (!state) return { stopped: false, message: "没有由本插件启动的模型中心服务记录。" };
  if (!isModelProcessAlive(state.pid)) {
    await unlink(modelStatePath(runtimeDir)).catch(() => {});
    return { stopped: false, alreadyExited: true, pid: state.pid, message: "模型中心进程已不在运行，已清理旧状态。正在下载的任务会保留断点。" };
  }
  let graceful = false;
  try { await modelRequest(state.port, "POST", "/api/shutdown", {}, 5000); graceful = true; }
  catch { try { process.kill(state.pid, "SIGTERM"); } catch { /* 下面按 PID 等待 */ } }
  for (let attempt = 0; attempt < 36; attempt += 1) {
    await sleep(250);
    if (!isModelProcessAlive(state.pid)) break;
  }
  if (isModelProcessAlive(state.pid)) {
    try { process.kill(state.pid, "SIGKILL"); } catch { /* 已退出 */ }
    await sleep(500);
  }
  if (isModelProcessAlive(state.pid)) throw new Error(`Tela 模型中心 PID ${state.pid} 在停止请求后仍在运行，请手动检查。`);
  await unlink(modelStatePath(runtimeDir)).catch(() => {});
  return { stopped: true, graceful, pid: state.pid, port: state.port, message: "已停止模型中心后台。进行中的下载已暂停并保留断点，下次启动后可继续；已安装的模型文件不受影响。" };
}

async function discoverToonflowApi() {
  if (!isWindows) return null;
  const result = spawnSync("netstat.exe", ["-ano", "-p", "tcp"], { encoding: "utf8", windowsHide: true, timeout: 8000 });
  if (result.status !== 0) return null;
  const portsByPid = new Map<number, number[]>();
  for (const line of String(result.stdout ?? "").split(/\r?\n/)) {
    const match = /^\s*TCP\s+(\S+):(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$/i.exec(line);
    if (!match) continue;
    const host = match[1];
    const port = Number(match[2]);
    const pid = Number(match[3]);
    if (!port || !pid) continue;
    if (host !== "127.0.0.1" && host !== "0.0.0.0" && host !== "[::]" && host !== "[::1]") continue;
    const list = portsByPid.get(pid) ?? [];
    list.push(port);
    portsByPid.set(pid, list);
  }
  const ports = [...new Set([...portsByPid.values()].flat())].sort((a, b) => b - a);
  const probe = async (port: number) => {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/providers/media/list`, {
        signal: AbortSignal.timeout(800),
        headers: { Accept: "application/json" },
      });
      if (response.status !== 200) { await response.body?.cancel(); return null; }
      const body = await response.json();
      if (body?.code === 200 && Array.isArray(body.data)) return { apiPort: port, providers: body.data as any[] };
    } catch {
      // 不是 Toonflow 的 API 端口。
    }
    return null;
  };
  const results = await Promise.all(ports.map(port => probe(port)));
  return results.find(item => item !== null) ?? null;
}

async function mediaApi(apiPort: number, method: string, route: string, body?: unknown) {
  const url = `http://127.0.0.1:${apiPort}/api/providers/media/${route}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
    Origin: `http://127.0.0.1:${apiPort}`,
    Referer: `http://127.0.0.1:${apiPort}/`,
    "x-toonflow-workspace": "1",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error: any) {
    throw new Error(`无法连接 Toonflow 的媒体供应商接口（127.0.0.1:${apiPort}）：${error?.message ?? error}`);
  }
  const raw = await response.text();
  let json: any = null;
  try { json = JSON.parse(raw); } catch { /* 非 JSON 错误响应 */ }
  if (!response.ok || json?.code !== 200) {
    const message = json?.message ?? json?.error?.message ?? json?.error ?? raw.slice(0, 500) ?? "";
    throw new Error(`Toonflow 媒体供应商接口 ${route} 返回 HTTP ${response.status}：${message || "没有错误详情"}`);
  }
  return json;
}

function resolvedRecipeRegistry(fl2vLoraFile: string) {
  const recipes = verifiedRecipes.map(recipe => ({
    ...recipe,
    loras: recipe.loras.map(lora => (FL2V_TURBO_LORA_FILES as readonly string[]).includes(lora.file) ? { ...lora, file: fl2vLoraFile } : lora),
  }));
  return { schemaVersion: 1, recipes };
}

function providerSource(baseUrl: string, fl2vLoraFile: string) {
  if (!providerTemplate.includes("__TELA_BASE_URL__")) throw new Error("内置的 Tela 供应商模板缺少服务地址占位符。");
  if (!providerTemplate.includes("__RECIPE_REGISTRY__")) throw new Error("内置的 Tela 供应商模板缺少配方注册表占位符。");
  if (!providerTemplate.includes("__PROVIDER_MODELS__")) throw new Error("内置的 Tela 供应商模板缺少模型列表占位符。");
  // Toonflow 会静态检查供应商的 models：必须是直接写出的 JSON 字面量，不能是运行时计算出的数组。
  const models = verifiedRecipes.map(recipe => ({
    id: recipe.modelId,
    label: recipe.label,
    type: "video",
    mode: recipe.modes,
    audio: recipe.audio === "generate",
    durationResolutionMap: [{
      duration: recipe.durations,
      resolution: recipe.resolutions,
      ratio: recipe.ratios,
    }],
  }));
  return providerTemplate
    .replaceAll("__TELA_BASE_URL__", () => baseUrl)
    .replace("__RECIPE_REGISTRY__", () => JSON.stringify(resolvedRecipeRegistry(fl2vLoraFile)))
    .replace("__PROVIDER_MODELS__", () => JSON.stringify(models));
}

function bridgeSource(fl2vLoraFile: string) {
  if (!bridgeTemplate.includes("__RECIPE_REGISTRY__")) throw new Error("内置的 Tela 批处理桥模板缺少配方注册表占位符。");
  return bridgeTemplate.replace("__RECIPE_REGISTRY__", () => JSON.stringify(resolvedRecipeRegistry(fl2vLoraFile)));
}

function modelServiceSource() {
  if (!modelServiceTemplate.includes("__RECIPE_REGISTRY__")) throw new Error("内置的 Tela 模型中心模板缺少配方注册表占位符。");
  return modelServiceTemplate.replace("__RECIPE_REGISTRY__", () => JSON.stringify(resolvedRecipeRegistry(FL2V_TURBO_LORA_FILES[1])));
}

function sourceRevision(source: string) {
  return createHash("sha256").update(source).digest("hex");
}

async function providerStatus(apiPort: number) {
  const listing = await mediaApi(apiPort, "GET", "list");
  const meta = (listing.data as any[]).find(item => item?.fileName === providerFileName || item?.id === providerId) ?? null;
  return { meta, providers: listing.data as any[] };
}

async function installProvider(config: ToolConfig, cwd: string) {
  const api = await discoverToonflowApi();
  if (!api) throw new Error("没有找到运行中的 Toonflow 媒体供应商接口。请确认 Toonflow 桌面应用正在运行。");
  const baseUrl = `http://127.0.0.1:${config.port}`;
  const modelsDir = resolveModelsDir(config, cwd);
  const models = checkModels(modelsDir, config.textQuant);
  if (!models.ok) throw new Error(`Tela 所需模型不齐，缺少：${models.missing.join("；")}。模型根目录：${modelsDir}。`);
  const source = providerSource(baseUrl, path.basename(models.files.lora!));
  const before = await providerStatus(api.apiPort);
  const existing = before.meta;

  if (existing && existing.id !== providerId) {
    throw new Error(`Toonflow 里已有同名文件 ${existing.fileName}，但它不是 Tela 供应商（id=${existing.id}）。为避免覆盖其他供应商，已停止。`);
  }

  const validation = await mediaApi(api.apiPort, "POST", "validate", { source });
  const validated = validation.data;
  if (validated?.id && validated.id !== providerId) throw new Error(`供应商校验返回了意外的 id：${validated.id}`);
  if (existing && existing.revision === sourceRevision(source)) {
    return {
      installed: true,
      updated: false,
      unchanged: true,
      apiPort: api.apiPort,
      fileName: existing.fileName,
      id: existing.id,
      label: existing.label,
      version: existing.version,
      revision: existing.revision,
      loadError: existing.loadError ?? "",
      baseUrl,
      modelIds: recipeModelIds,
      message: "Tela 供应商已是最新版本，无需更新。",
    };
  }

  if (existing) {
    if (typeof existing.revision !== "string" || !existing.revision) throw new Error("现有 Tela 供应商元数据缺少 revision，无法安全更新。");
    await mediaApi(api.apiPort, "PUT", "save", { fileName: existing.fileName, revision: existing.revision, source });
  } else {
    await mediaApi(api.apiPort, "POST", "add", { source });
  }

  const after = await providerStatus(api.apiPort);
  if (!after.meta) throw new Error("Toonflow 没有返回已安装的 Tela 供应商元数据，请刷新 Toonflow 后重试。");
  if (after.meta.loadError) throw new Error(`Tela 供应商已写入，但 Toonflow 加载时报错：${after.meta.loadError}`);
  let bridgeRestarted = false;
  let bridgeRestartWarning = "";
  if (existing) {
    const state = await readState(runtimeRoot());
    if (state && isTelaProcessAlive(state.pid)) {
      try {
        await stopTela();
        await startTela(config, cwd);
        bridgeRestarted = true;
      } catch (error: any) {
        bridgeRestartWarning = `供应商已更新，但未能自动重启正在运行的本地服务桥：${error?.message ?? error}。请先调用 telaStop，再调用 telaStart。`;
      }
    }
  }
  return {
    installed: true,
    updated: !!existing,
    unchanged: false,
    bridgeRestarted,
    ...(bridgeRestartWarning ? { bridgeRestartWarning } : {}),
    apiPort: api.apiPort,
    fileName: after.meta.fileName,
    id: after.meta.id,
    label: after.meta.label,
    version: after.meta.version,
    revision: after.meta.revision,
    loadError: after.meta.loadError ?? "",
    baseUrl,
    modelIds: recipeModelIds,
    message: `Tela 供应商已安装到 Toonflow。视频节点可选择「MiniMax H3 Turbo8（带原生音频）」「MiniMax H3 Ref2VA Pika6」，也可选独立底座 Singularity V3 或独立 4 步实验配方 AnyFlow2；首次使用前先启动 Tela 服务。${bridgeRestarted ? " 已自动重启正在运行的本地服务桥以加载新配方。" : ""}${bridgeRestartWarning ? ` 注意：${bridgeRestartWarning}` : ""}`,
  };
}

async function uninstallProvider() {
  const api = await discoverToonflowApi();
  if (!api) throw new Error("没有找到运行中的 Toonflow 媒体供应商接口。请确认 Toonflow 桌面应用正在运行。");
  const before = await providerStatus(api.apiPort);
  const existing = before.meta;
  if (!existing) return { removed: false, alreadyAbsent: true, message: "Toonflow 里没有 Tela 供应商，无需卸载。" };
  if (existing.id !== providerId) {
    throw new Error(`同名文件 ${existing.fileName} 的 id 不是 telaLocalH3（而是 ${existing.id}），为避免删除其他供应商已停止。`);
  }
  if (typeof existing.revision !== "string" || !existing.revision) throw new Error("Tela 供应商元数据缺少 revision，无法安全删除。");
  await mediaApi(api.apiPort, "DELETE", "delete", { fileName: existing.fileName, revision: existing.revision });
  const after = await providerStatus(api.apiPort);
  return {
    removed: !after.meta,
    alreadyAbsent: false,
    fileName: existing.fileName,
    message: after.meta ? "删除请求已发送，但列表中仍看到 Tela 供应商，请刷新 Toonflow 重试。" : "已卸载 Tela 供应商；原始 ComfyUI 供应商没有改动。",
  };
}

function buildBridgeArgs(config: ToolConfig, modelsDir: string, exe: string, workDir: string, ffmpegDir: string, bridgePath: string, logFile: string) {
  return [
    bridgePath,
    "--port", String(config.port),
    "--exe", exe,
    "--models", modelsDir,
    "--ffmpeg", ffmpegDir,
    "--text-quant", config.textQuant,
    "--spark", config.sparkEnabled ? "on" : "off",
    "--log", logFile,
    "--work", workDir,
  ];
}

async function startTela(config: ToolConfig, cwd: string) {
  const exe = resolveTelaExe(config, cwd);
  const modelsDir = resolveModelsDir(config, cwd);
  const models = checkModels(modelsDir, config.textQuant);
  if (!models.ok) throw new Error(`Tela 所需模型不齐，缺少：${models.missing.join("；")}。模型根目录：${modelsDir}。`);
  const ffmpegDir = resolveFfmpegDir(config, cwd);
  const runtimeDir = runtimeRoot();
  await mkdir(runtimeDir, { recursive: true });
  const logFile = logPath(runtimeDir);
  const workDir = path.join(runtimeDir, "work");
  const bridgePath = path.join(runtimeDir, "tela-cli-bridge.mjs");
  await mkdir(workDir, { recursive: true });

  let state = await readState(runtimeDir);
  const ownedAlive = !!state && isTelaProcessAlive(state.pid);
  if (ownedAlive && state!.port !== config.port) {
    throw new Error(`本插件启动的 Tela 服务仍在端口 ${state!.port} 运行（PID ${state!.pid}）。请先调用 telaStop，再以新端口 ${config.port} 启动。`);
  }

  let probe = await probeTela(config.port);
  if (probe.reachable && isTelaHealth(probe.health)) {
    if (probe.ready) {
      return {
        started: false,
        alreadyRunning: true,
        owned: ownedAlive,
        pid: ownedAlive ? state!.pid : null,
        port: config.port,
        baseUrl: probe.baseUrl,
        health: probe.health,
        logFile,
        message: ownedAlive ? "Tela 服务已在运行且就绪。" : "端口上已有另一个 Tela 服务就绪但在本插件外启动；直接使用它，telaStop 不会结束它。",
      };
    }
  } else if (probe.reachable) {
    throw new Error(`端口 ${config.port} 被另一个不响应 Tela 健康检查的服务占用。请修改插件设置里的端口，或先停止占用它的程序。`);
  }

  if (!ownedAlive) {
    if (state) await unlink(statePath(runtimeDir)).catch(() => {});
    await writeFile(bridgePath, bridgeSource(path.basename(models.files.lora!)), "utf8");
    const args = buildBridgeArgs(config, modelsDir, exe, workDir, ffmpegDir, bridgePath, logFile);
    const env: Record<string, string | undefined> = { ...process.env };
    env.TELA_MODELS = modelsDir;

    await appendFile(logFile, `\n[${new Date().toISOString()}] starting Tela CLI compatibility bridge: ${process.execPath} ${args.join(" ")}\n`, "utf8");
    const logFd = openSync(logFile, "a");
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(process.execPath, args, {
        cwd: runtimeDir,
        env,
        detached: true,
        windowsHide: true,
        stdio: ["ignore", logFd, logFd],
      });
    } finally {
      closeSync(logFd);
    }
    if (!child.pid) throw new Error(`无法启动 Tela 本地服务桥。请查看日志：${logFile}`);
    let exitCode: number | null | undefined;
    let spawnError: Error | null = null;
    child.once("error", error => { spawnError = error; });
    child.once("exit", code => { exitCode = code; });
    child.unref();

    const newState = { pid: child.pid, port: config.port, startedAt: new Date().toISOString(), exe, implementation: "tela-cli-bridge" };
    await writeFile(statePath(runtimeDir), JSON.stringify(newState, null, 2), "utf8");
    state = newState as any;
  }

  const startedAt = Date.now();
  const timeoutMs = 180_000;
  let last = probe;
  while (Date.now() - startedAt < timeoutMs) {
    await sleep(800);
    if (!isTelaProcessAlive(state!.pid)) {
      await unlink(statePath(runtimeDir)).catch(() => {});
      const log = await readLogTail(runtimeDir, 40);
      throw new Error(`Tela 本地服务桥启动后退出（PID ${state!.pid}）。请检查插件设置和日志：${logFile}\n${log}`);
    }
    last = await probeTela(config.port);
    if (last.reachable && isTelaHealth(last.health) && last.ready) {
      return {
        started: true,
        alreadyRunning: false,
        owned: true,
        pid: state!.pid,
        port: config.port,
        baseUrl: last.baseUrl,
        health: last.health,
        elapsedMs: Date.now() - startedAt,
        models: { dit: path.basename(models.files.dit!), ref2vDit: path.basename(models.files.ref2vDit!), text: path.basename(models.files.textEncoder!), lora: models.files.lora, pikaLora: models.files.pikaLora },
        implementation: "tela-cli-bridge",
        logFile,
        message: "Tela 本地服务桥已启动。每个视频任务会用官方 Tela CLI 按需加载对应模型并串行执行，首个任务需要额外的冷加载时间；可在 Toonflow 视频节点里选择 Tela 供应商，FL2VA 与 Ref2VA 的 LoRA、采样器与时间步按每次请求分别设置。",
      };
    }
  }
  const log = await readLogTail(runtimeDir, 30);
  throw new Error(`Tela 服务在 ${Math.round(timeoutMs / 1000)} 秒内未完成加载，进程仍在运行（PID ${state!.pid}）。稍后可用 telaStatus 查看，或查看日志：${logFile}\n${log}`);
}

async function stopTela() {
  const runtimeDir = runtimeRoot();
  const state = await readState(runtimeDir);
  if (!state) return { stopped: false, message: "没有由本插件启动的 Tela 服务记录。" };
  if (!isTelaProcessAlive(state.pid)) {
    await unlink(statePath(runtimeDir)).catch(() => {});
    return { stopped: false, alreadyExited: true, pid: state.pid, message: "本插件启动的 Tela 进程已不在运行，已清理旧状态。" };
  }
  let graceful = false;
  try {
    const response = await fetch(`http://127.0.0.1:${state.port}/__bridge/shutdown`, { method: "POST", signal: AbortSignal.timeout(3000) });
    graceful = response.ok;
    await response.body?.cancel();
  } catch {
    // 服务桥可能尚未开始监听或已无响应，下面按 PID 做兜底停止。
  }
  if (!graceful) {
    try {
      process.kill(state.pid, "SIGTERM");
    } catch (error: any) {
      throw new Error(`无法停止 Tela 本地服务桥 PID ${state.pid}：${error?.message ?? error}`);
    }
  }
  for (let attempt = 0; attempt < 32; attempt += 1) {
    await sleep(250);
    if (!isTelaProcessAlive(state.pid)) break;
  }
  if (isTelaProcessAlive(state.pid)) {
    try { process.kill(state.pid, "SIGKILL"); } catch { /* 已退出或系统拒绝 */ }
    await sleep(500);
  }
  const stillAlive = isTelaProcessAlive(state.pid);
  if (stillAlive) throw new Error(`Tela 本地服务桥 PID ${state.pid} 在 SIGKILL 后仍在运行；请手动检查。`);
  await unlink(statePath(runtimeDir)).catch(() => {});
  return { stopped: true, pid: state.pid, port: state.port, graceful, message: "已停止本插件启动的 Tela 本地服务桥及其当前生成进程。Toonflow 中的 Tela 供应商仍然保留，重新生成前需要再次 telaStart。" };
}

function zSchema(schema: any) {
  return z.toJSONSchema(schema, { io: "input", target: "draft-07" });
}

function toolDef(name: string, label: string, description: string, parameters: any, execute: (args: any, signal?: AbortSignal) => Promise<any>) {
  return {
    name,
    label,
    description,
    parameters,
    executionMode: "sequential",
    async execute(_id: string, params: any, signal?: AbortSignal) {
      const result = await execute(params ?? {}, signal);
      return { content: [{ type: "text", text: text(result) }], details: result };
    },
  };
}

async function collectStatus(config: ToolConfig, cwd: string) {
  const issues: string[] = [];
  const result: any = {
    ok: false,
    config: { port: config.port, textQuant: config.textQuant, sparkEnabled: config.sparkEnabled },
    tela: { found: false, exe: null, error: null },
    models: null,
    ffmpeg: { found: false, dir: null, error: null },
    server: null,
    provider: null,
    runtimeDir: runtimeRoot(),
    nextActions: issues,
  };

  let exe: string | null = null;
  try { exe = resolveTelaExe(config, cwd); result.tela = { found: true, exe, error: null }; }
  catch (error: any) { result.tela = { found: false, exe: null, error: error?.message ?? String(error) }; issues.push("安装 Tela，或在 Toonflow 的工具设置里填写「Tela 可执行文件」路径。"); }

  let modelsDir: string | null = null;
  try { modelsDir = resolveModelsDir(config, cwd); }
  catch (error: any) {
    result.models = { ok: false, dir: null, missing: [], error: error?.message ?? String(error) };
    issues.push("在 Toonflow 的工具设置里填写「模型目录」，或把模型放到默认目录。");
  }
  if (modelsDir) {
    const models = checkModels(modelsDir, config.textQuant);
    result.models = { ...models, error: null };
    if (!models.ok) {
      issues.push(`补齐缺少的模型文件（当前 text=${config.textQuant}）。如已下载了另一种文本编码器，可在工具设置里切换文本编码器量化。`);
    }
  }

  try { result.ffmpeg = { found: true, dir: resolveFfmpegDir(config, cwd), error: null }; }
  catch (error: any) { result.ffmpeg = { found: false, dir: null, error: error?.message ?? String(error) }; issues.push("在 Toonflow 的工具设置里填写「FFmpeg 所在目录」。"); }

  const runtimeDir = runtimeRoot();
  const state = await readState(runtimeDir);
  const ownedAlive = state ? isTelaProcessAlive(state.pid) : false;
  const probe = await probeTela(config.port);
  const server: any = {
    port: config.port,
    baseUrl: probe.baseUrl,
    running: probe.reachable && isTelaHealth(probe.health),
    ready: probe.reachable && isTelaHealth(probe.health) && probe.ready,
    owned: ownedAlive && state?.port === config.port,
    pid: ownedAlive && state?.port === config.port ? state?.pid : null,
    portOccupied: probe.reachable && !isTelaHealth(probe.health),
    health: probe.health ?? null,
    healthStatus: probe.healthStatus,
    readyStatus: probe.readyStatus,
  };
  if (ownedAlive && state!.port !== config.port) {
    server.ownedProcessOnOtherPort = { pid: state!.pid, port: state!.port };
    issues.push(`本插件启动的 Tela 仍在旧端口 ${state!.port} 运行。先调用 telaStop，再按配置端口 ${config.port} 启动。`);
  }
  result.server = server;
  if (!server.ready) {
    if (server.portOccupied) issues.push(`端口 ${config.port} 被别的服务占用，请更换端口或停止占用者。`);
    else if (!server.running) issues.push("调用 telaStart 启动本地 Tela 服务并加载模型。");
    else issues.push("Tela 进程已启动但仍在加载模型；稍等片刻后再次 telaStatus。");
  }

  try {
    const api = await discoverToonflowApi();
    if (!api) {
      result.provider = { installed: false, apiPort: null, error: "没有找到 Toonflow 的媒体供应商接口；请确认 Toonflow 桌面应用在运行。" };
      issues.push("打开 Toonflow 桌面端后重试。");
    } else {
      const listing = await providerStatus(api.apiPort);
      const meta = listing.meta;
      result.provider = meta ? {
        installed: true,
        apiPort: api.apiPort,
        fileName: meta.fileName,
        id: meta.id,
        label: meta.label,
        version: meta.version,
        revision: meta.revision,
        loadError: meta.loadError ?? "",
      } : { installed: false, apiPort: api.apiPort, error: null };
      if (!meta) issues.push("调用 telaInstall 把内置的 Tela 媒体供应商安装到 Toonflow。");
      else if (meta.loadError) issues.push(`Tela 供应商加载报错：${meta.loadError}`);
      else if (meta.id !== providerId) issues.push(`telaLocalH3.ts 已被另一个供应商使用（id=${meta.id}），请先处理文件名冲突。`);
    }
  } catch (error: any) {
    result.provider = { installed: false, apiPort: null, error: error?.message ?? String(error) };
    issues.push("暂时无法读取 Toonflow 媒体供应商列表，稍后重试。");
  }

  result.ok = result.tela.found && !!result.models?.ok && result.ffmpeg.found && server.ready &&
    !!result.provider?.installed && !result.provider?.loadError && result.provider?.id === providerId;
  result.modelCenter = await modelServiceOverview(config, cwd);
  if (result.ok) {
    issues.length = 0;
 result.message = "Tela 服务已就绪，Toonflow 的 Tela 供应商也已安装。可以在视频节点选择 Turbo8、Ref2VA Pika6，或独立可选的 Singularity V3、AnyFlow2 4步并生成视频。";
  }
  return result;
}

async function controlModels(config: ToolConfig, cwd: string, params: any) {
  const action = String(params?.action ?? "status");
  if (action === "status") return modelServiceOverview(config, cwd);
  if (action === "stop") return stopModelService(config);
  if (!["start", "download", "missing", "pause", "resume", "cancel", "verify"].includes(action)) {
    throw new Error(`不支持模型中心操作：${action}`);
  }
  if ((action === "download" || action === "verify") && !params?.itemId) {
    throw new Error(action === "download"
      ? "action=download 需要 itemId；可先用 action=status 查看目录和缺失项。"
      : "action=verify 需要 itemId。");
  }
  if (["pause", "resume", "cancel"].includes(action) && !params?.taskId) {
    throw new Error(`action=${action} 需要 taskId；可先用 action=status 查看任务。`);
  }
  const requestedSource = params?.source === "hfmirror" || params?.source === "modelscope" ? params.source : null;
  let source = requestedSource ?? "modelscope";
  let started = false;
  let service: any;
  if (action === "start") {
    service = await ensureModelService(config, cwd);
    return summarizeModelService(service);
  }
  const overview = await modelServiceOverview(config, cwd);
  if (overview.running) service = await modelRequest(config.modelPort, "GET", "/api/status");
  else { service = await ensureModelService(config, cwd); started = true; }
  const port = config.modelPort;
  let changed: any = null;
  let message = "";
  if (action === "download") {
    const item = (service.items as any[] | undefined)?.find(entry => entry.id === params.itemId);
    if (!item) throw new Error(`模型中心没有这个模型：${params.itemId}`);
    const available = (item.sources ?? []).map((entry: any) => entry.id);
    source = requestedSource ?? available[0] ?? source;
    if (!available.includes(source)) throw new Error(`模型 ${params.itemId} 不支持下载源 ${source}；可用：${available.join("、") || "无"}`);
    changed = await modelRequest(port, "POST", "/api/downloads", { itemId: params.itemId, source });
    message = `已创建下载任务 ${changed.task.id}，后台会断点续传并校验 SHA-256。`;
  } else if (action === "missing") {
    changed = await modelRequest(port, "POST", "/api/downloads/missing", { source });
 message = changed.started?.length ? `已为 ${changed.started.length} 个缺失的必需模型创建下载任务。` : "当前配置所需的模型已经齐全，没有新下载。可选文本编码器 INT8、Singularity V3 与 AnyFlow2 LoRA 不会自动下载。";
  } else if (action === "pause" || action === "resume" || action === "cancel") {
    changed = await modelRequest(port, "POST", `/api/downloads/${encodeURIComponent(params.taskId)}/${action}`, {});
    message = action === "pause" ? "已暂停，断点保留。" : action === "resume" ? "已继续下载。" : "已取消，未完成缓存已清除。";
  } else if (action === "verify") {
    changed = await modelRequest(port, "POST", "/api/verify", { itemId: params.itemId });
    message = `已开始校验 ${params.itemId}，完成后会更新状态。`;
  }
  const status = await modelRequest(port, "GET", "/api/status");
  return { ...summarizeModelService(status), serviceStarted: started, changedTask: changed?.task ? { id: changed.task.id, itemId: changed.task.itemId, status: changed.task.status } : undefined, message };
}

function makeTools(config: ToolConfig, cwd: string) {
  const empty = { type: "object", properties: {}, additionalProperties: false };
  return [
    toolDef("telaStatus", "检查 Tela 与 Toonflow 供应商", "检查本机 Tela 可执行文件、模型文件、FFmpeg、Tela 服务端口和 Toonflow 里 Tela 媒体供应商的安装/加载状态。只读，不启动服务也不改设置。先调用它决定下一步；ok=true 表示可以在 Toonflow 视频节点中用 Tela 生成。", empty, async () => collectStatus(config, cwd)),

 toolDef("telaInstall", "安装/更新 Tela 供应商", "把内置的 Toonflow 媒体供应商（标签「本地 Tela · MiniMax H3（Turbo8 / Ref2VA / V3）」，模型 Turbo8、Ref2VA Pika6 与独立可选的 Singularity V3、AnyFlow2 4步）校验后安装到 Toonflow。必需模型包括 FL2VA、Ref2VA Pika6 底座与 Pika LoRA 等；可选底座 Singularity V3 和可选 AnyFlow2 LoRA 未下载时不阻塞旧模型安装。已安装时仅在源码变化时用 revision 安全更新；不会修改原有 ComfyUI 供应商。无需也不代表服务已启动。", empty, async () => installProvider(config, cwd)),

 toolDef("telaStart", "启动 Tela 服务", "启动本插件自带的本地兼容服务桥，仅监听 127.0.0.1 的配置端口，默认 18765。Tela v0.6.1 的 HTTP serve 在参考图请求上有内部锁错误，因此服务桥把每个视频任务交给官方 Tela CLI render 串行执行，不修改 Tela 安装。生成请求的 model 可在 FL2VA、Ref2VA Pika6 与独立可选的 Ref2VA Singularity V3、AnyFlow2 4步间切换；每个模型按配方设置 LoRA、采样器与时间步。可选模型缺文件时只拒绝该请求，不影响旧模型启动；每个任务按需加载模型，首个任务可能多等数十秒。Ref2VA Pika6 可在参考图片之外接受 1 个 MP4 参考视频和/或 1 段参考音频（协议 v2）；只提供参考视频时保留原声，提供独立音频时生成新音轨。V3 与 AnyFlow2 4步当前只接受参考图片；AnyFlow2 实验配方仅开放已实测的 480p、16:9、4 秒，其他参数会被拒绝。服务在工具调用结束后继续运行；已在运行时直接返回现有状态。", empty, async () => startTela(config, cwd)),

    toolDef("telaStop", "停止本插件启动的 Tela 服务", "只停止由本插件通过 telaStart 启动并记录在 ~/.telaForToonflow/server.json 里的本地服务桥及其当前 Tela CLI 任务；不会结束其他程序或其他 Tela 实例。停止服务不会卸载 Toonflow 里的 Tela 供应商。", empty, async () => stopTela()),

    toolDef("telaUninstall", "卸载 Tela 供应商", "只从 Toonflow 删除本插件安装的 telaLocalH3.ts 供应商文件（按 revision 安全删除）；不会删除其他供应商，也不会删除 Tela 程序、模型或服务。卸载后若还要使用，需再次 telaInstall。", empty, async () => uninstallProvider()),

    toolDef("telaLogs", "查看 Tela 服务日志", "读取本插件启动 Tela 服务时写入的日志末尾（~/.telaForToonflow/tela-server.log），用于排查启动失败、模型加载或生成报错。不修改任何内容。", zSchema(z.object({ lines: z.number().int().min(1).max(400).default(80).describe("要读取的日志末尾行数，默认 80，最多 400") })), async (params) => {
      const count = Math.max(1, Math.min(400, Number(params?.lines ?? 80) || 80));
      const content = await readLogTail(runtimeRoot(), count);
      return { lines: count, logFile: logPath(runtimeRoot()), text: content || "暂无日志文件或日志为空。" };
    }),

    toolDef("telaModels", "Tela 模型中心：补模型与看下载", "管理独立的 Tela 模型中心后台（默认 http://127.0.0.1:18766，仅本机监听）。画布中的「Tela 模型中心」节点是它的图形界面，可查看全部模型、进度、用按钮下载、暂停、续传和校验文件；工具侧 action=status 只读查看，action=start 启动（节点界面也需要后台运行），action=stop 停止并保留下载断点，action=missing 按当前插件配置一键补齐全部缺失必需模型，action=download 需 itemId 并可选 source=modelscope|hfmirror，action=pause/resume/cancel 需 taskId，action=verify 需 itemId 校验已安装文件的 SHA-256。下载后台不因对话结束而停止；可选择 ModelScope 或 HF-Mirror，文件写入 .part，完成后校验 SHA-256 再转正。下载会占满磁盘和网络，开始前确认模型根目录及剩余空间；不要自动重下已经完整的模型。", zSchema(z.object({
      action: z.enum(["status", "start", "stop", "missing", "download", "pause", "resume", "cancel", "verify"]).default("status").describe("操作：status/start/stop 管理服务；missing/download/pause/resume/cancel/verify 管理模型和下载任务。"),
 itemId: z.string().max(100).optional().describe("模型 id：fl2vInt8、ref2vInt8、singularityV3Int8、textNvfp4、textInt8、videoVae、audioVae、turbo8Fl2v、pikaRef2v、anyflow2Ref2v。download/verify 时必填。"),
      taskId: z.string().max(160).optional().describe("下载任务 id，例如 download-ref2vInt8；pause/resume/cancel 时必填。"),
 source: z.enum(["modelscope", "hfmirror"]).optional().describe("下载源；不填时使用该模型支持的首个来源。Singularity V3 与 AnyFlow2 当前只支持 hfmirror（hf-mirror.com）。"),
    })), async (params) => controlModels(config, cwd, params)),
  ];
}

const plugin = {
  validateConfig,
  createTools(context: any) {
    const config = validateConfig(context?.config ?? {});
    const cwd = typeof context?.cwd === "string" && context.cwd ? context.cwd : process.cwd();
    return makeTools(config, cwd);
  },
};

export default plugin;
