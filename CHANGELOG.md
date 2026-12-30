# Changelog

## 1.5.0-dev.10 与 Tela 接缝续拍 1.0.0 — 2026-12-30

- Add a bounded latent-continuation service to the local tool bridge. The only recipe is `tela-seam-fl2va-turbo8-v1`: FL2VA generates a 39-frame base latent, continues from its tail for 56 frames, then decodes both latents once into a 56-frame, 24 fps, 864×480 MP4 with Tela audio. Requests accept only the recipe, two prompts and two seeds. Unknown fields, missing model inputs and unsupported values fail before generation. Seam jobs share the bridge's serialized generation slot and reject submission while another task is active or queued.
- Add the independent native Toonflow node 「Tela 接缝续拍」. It exposes the two prompts and seeds, reports real phases, saves the final MP4 into the current project and publishes it to its video output port. It does not expose command-line flags, model selection, arbitrary frame counts or audio injection.
- Preserve the last successful video preview when a running job is cancelled. Earlier builds cleared `videoPath` on cancellation although the old file remained. The fix was verified in the installed node after interrupting the first generation phase: the previous project record, file and preview survived a refresh while the job record reported cancellation.
- Verified one full native-node run on RTX 5060 Ti 16GB with Windows 11 and Tela 0.6.1. The job completed in 109.665 seconds, including 58.94 seconds for the base, 42.74 seconds for continuation and 5.46 seconds for one continuous decode. Logs reported `extend count=1` and `frames=56 segments=2 audio=yes`; the final MP4 is 705,981 bytes with SHA-256 `6bf27f9920ad9767ceafc4cb793c3d1433cf2f60cf568c09923795eb8fd97c28`. This is a structure and integration result, not a quality claim for the generated audio or every Director workflow. See `docs/seam-runtime.md` for acceptance evidence and limits.

## Tela Studio 0.1.20 — 2026-12-29

- Fix the “采集所选” button in the canvas-node panel. A direct click handler passed the click event as the ordered-ID list, so collection failed before freezing any source with “object is not iterable”. The button now calls the collection action with no arguments; manual collection keeps the selected candidate order, and AI proposal collection still passes its explicit ordered IDs. No model, project data or export behavior changed.

## Tela Studio 0.1.19 — 2026-12-29

- Correct localized canvas output type recognition: a Chinese video label is recognized as video and Chinese audio labels are recognized as audio. English `VIDEO`/`AUDIO` types and file-extension inference were already used by the tested provider nodes. This is a follow-up to the installed 0.1.18 build below; no layout or export behavior changed.

## Tela Studio 0.1.18 — 2026-12-29

- Add an optional AI assistant to the native Studio node. It reads the current canvas snapshot and workspace material metadata through Toonflow's host-configured AI provider, then returns a structured collection proposal. The proposal can add selected finished videos and a separate audio bed; nothing is collected, reordered or exported until the user accepts it. The chosen provider/model is remembered across refreshes. The node bundles no AI model or key.
- Add episode export beside whole-film export. A target episode length splits only at clip boundaries, never inside a clip. Preview and export use the same ordered clips, and fractional cuts include the containing video frame without dropping it from both neighbouring episodes.
- Fix independent audio at episode boundaries. A short track that has naturally ended is no longer fed as an empty slice into the next episode's mix. That episode keeps its complete original clip audio instead of ending early. Export records now describe the audio actually active in each episode rather than repeating the global settings.
- Make the top export status use the sound description stored with the latest export, matching its record. Changing the timeline or mixing settings therefore cannot relabel an existing file.
- Verified in the installed Toonflow desktop node on Windows 11 with an isolated workspace. The custom gateway provider `cmcc-ict::deepseek-v4.1-flash` read the real canvas, returned an audio-only proposal, was accepted and persisted. The UI exported four MP4 files with 720/720/720/246 video frames. The first episode included the 5.184-second independent track; the other three episodes were byte-identical to the same no-independent-audio baseline and retained full 30/30/10.234-second audio. Model selection, project and export history survived a refresh. See `docs/verification.md` for measurements and limits.

## Tela Studio 0.1.12 — 2026-12-29

- Fix normal full-timeline preview stopping at the boundary between two clips. The next animation frame is now scheduled before the switch guard, so playback reaches the last clip and stops at the end on its own. This and the following hardening changes are in the same standalone Studio node; the issue was found during real interaction testing, not inferred from a static read.
- Replace raw FFmpeg probe errors shown after choosing an unusable video or audio file with short, actionable messages. Keep the timeout distinction and separate corrupt/unsupported input from missing or unreadable files.
- Make failed exports readable without leaking machine paths or raw stderr: the banner now distinguishes damaged or undecodable frozen media, a missing frozen file, an unavailable encoder or filter, insufficient space and permission errors, and otherwise gives a generic next step.
- Clear the previous preview/export notice when a new export starts, so a stale cancellation or success message cannot sit beside a new progress indicator. This was found by real cancellation and long-export runs.
- Verified in the installed Toonflow desktop node on Windows 11. Real runs covered corrupt and missing frozen inputs, invalid video and audio probes, cancellation with no partial `film-` file or leftover `ffmpeg` process, recovery, and a complete 95.37-second three-clip synthetic export. The final 0.1.12 artifact was compared with the installed host copy and both hashes match. See `docs/verification.md` for measurements and limits. Pointer dragging of cards or trim handles, concurrent exports, disk-full/permission failures and artificial missing-codec/filter failures were not made acceptance claims.

## 1.5.0-dev.9 — 2026-12-29

- Align provider request validation with each recipe's declared duration, resolution and aspect ratio. Optional recipes such as AnyFlow2 and Singularity V3 no longer inherit defaults that their recipe registry does not allow. Invalid duration or resolution now fails before the provider posts a task; valid ranges and the existing protocol remain unchanged. The provider reports `1.4.0-dev.3`.
- Validate the `telaModels` action and the IDs it requires before reading or starting the model-center service. Through the installed Toonflow tool, omitting `action` still resolves to the schema default `status`, while a download request without `itemId` returns its specific error and an unknown action is rejected. Both rejections left the bridge and model-center processes unchanged.
- Verified with a direct provider-handler matrix covering four recipes and with an isolated model-center service. The matrix recorded 64 accepted and 29 rejected cases with zero failed assertions. The isolated service was unreachable on port 28766 after each direct invalid call and could still be started and stopped explicitly. The complete installed tool package and the real `telaInstall` update were also checked in Toonflow. No new GPU generation, model download or speed claim is made for this version. See `docs/verification.md` for evidence and limits.

## 1.5.0-dev.8 — 2026-12-29

- Correct the embedded model service version to 1.2.1 so the running service, model-center compatibility check and recipe readiness report agree. The AnyFlow2 recipe, provider model IDs and wire protocol are unchanged from dev.7.
- If the model-center bridge cannot be launched by relay, show the local path and keep local model readiness working instead of silently opening an external browser. Real model-center generation uses the installed Toonflow workspace node.

## 1.5.0-dev.7 — 2026-12-29

- Add the experimental, independently optional `ref2va-anyflow2-4step` recipe and provider model `h3Ref2vaAnyFlow2Step4`. It folds the AnyFlow2 Ref2VA 33B four-step LoRA at strength 1.0 into the existing INT8 Ref2VA base and samples with Euler, CFG 1.0, four steps and shift 12/3. The provider keeps its existing default models and protocol v2. Only 480p, 16:9, four seconds and image references are declared for this recipe.
- Add `anyflow2Ref2v` to model service 1.2.1 as a separate optional dependency available from HF-Mirror. Model-center node v1.0.6 lists it without counting it as a missing required model. A missing LoRA blocks only this experimental recipe.
- Verify the `anyflow2_h3_ref2va_33b_4step_bf16.safetensors` download by full-file SHA-256, then run it from a real Toonflow video node through the installed provider, bridge 0.9.0 and official Tela CLI. A two-image, four-second 480p 16:9 request completed in 44.955 seconds of bridge task time, with whole-GPU memory rising from 1154 to 14744 MiB at sampling. The resulting 864×480 H.264 / AAC 32 kHz stereo MP4 has 107 frames, lasts 4.458 seconds and is 921996 bytes. See `docs/verification.md` and `docs/recipe-registry.md` for hashes, sampled frames and limits.
- No same-seed Pika6 comparison, resolution or duration sweep, or general speedup claim is made. The sampled Toonflow clip was inspected across 16 frames and native-pixel face, hand and prop crops; its audio was measured and has a single short tactile transient amid quiet ambience. It is an optional experimental recipe, not a new default.

## Tela Studio 0.1.8 — 2026-12-29

- Add the independent Toonflow-native canvas node **Tela 成片**. It arranges already finished videos on one main track, trims selected clips, keeps or mutes each clip's original audio, mixes at most one independent audio track, and exports a new H.264 / AAC MP4 through Toonflow's own FFmpeg bridge. It does not start Tela, dispatch generation or manage model weights.
- Add a single-workspace project record under `assets/<nodeId>/studio/project.json`, frozen video and audio snapshots, stable clip version digests, per-clip import and export integration, and a `Tela 成片` video output that points to the latest successful export. Each export is saved as a new `film-<exportId>.mp4` rather than overwriting an older finished film.
- Detect changed workspace materials without altering existing clips. **保留旧版** ignores only that observed digest and reminds again when the content changes. **确认替换新版** moves the selected clip to a new immutable snapshot while retaining previous snapshots for traceability and rollback. Race checks reject a replacement whose source changed again before confirmation.
- Verified on Windows 11 with an isolated real Toonflow workspace: two finished clips were trimmed, ordered through the node inspector, previewed, mixed with per-clip original audio and one independent bed, and exported as an 864×480, 24 fps MP4 with a 9.434-second container timeline. The video stream contains 226 frames at 9.416667 seconds and the AAC stream lasts 9.434 seconds. Decoded footage aligned with the frozen source at the trim point; decoded AAC matched the pre-encode reference mix at correlation 0.999763. Repeated export from the same frozen inputs produced byte-identical MP4s.
- Exercise the update flow end to end: keep an old version, replace with a new digest, switch back to the original digest, and inspect the on-disk snapshots. Add `telaStudio/verified-studio.png` as a real window capture. Card pointer-drag reordering, trim-handle pointer drag, simultaneous update offers for several changed sources and parallel renders are not claimed as verified; the inspector move buttons, trim nudge buttons and one export at a time are the tested paths. Detailed evidence and limits live in `docs/verification.md`.

## 1.5.0-dev.6 — 2026-12-28

- Typed bridge protocol v2 accepts reference video and separate audio inputs for Ref2VA Pika6: up to one MP4 (64 MB) and one audio file (32 MB) per task, with signature checks and clear validation failures. Reference video alone keeps its original audio (`--audio forced`); an independent audio reference generates a new soundtrack (`--audio generate`). Singularity V3 remains image-only.
- Add a Toonflow video reference picker for Pika6 and preserve the image, video and audio roles in the task manifest. Existing nodes remain image-reference nodes by default; no existing provider or canvas node is modified during install.
- Exercise both new input paths from real Toonflow video nodes through the bridge and Tela CLI: a two-image plus reference-video clip and a two-image plus separate-audio clip. Both produced playable 864×480 videos with audio. See the verification record and input-contract notes for evidence, visual observations and limits.
- Record real durations, peak whole-GPU memory and per-input SHA-256 in the task manifest. Timings are single-sample observations on an RTX 5060 Ti 16GB, not performance guarantees. Only the two input combinations above were rendered; simultaneous video plus independent audio and non-MP4 video remain unverified.

## 1.5.0-dev.5 — 2026-12-28

- Add the `ref2va-singularity-v3` recipe and provider model `h3Ref2vaSingularityV3` as an independently optional INT8 Ref2VA base. It uses Euler at 25 steps, CFG 1.0 and shift 6/3, with no LoRA parameters and Tela's default timesteps.
- Mark V3 as optional in model-center service 1.2.0. A missing V3 checkpoint does not block either required recipe or count toward missing required downloads. Give each catalog item its own download sources so V3 uses HF-Mirror while shared models keep ModelScope as their default.
- Update model-center node v1.0.5 to show required-recipe readiness separately from optional V3 readiness. Required models, optional V3 and the optional INT8 text encoder now have distinct labels.
- Fix typed bridge v0.8.0 forwarding of reference images, its knots command-line representation and zero-LoRA recipes. V3 runs with `--lora none` and no `--knots` argument.
- Make `telaInstall` stop and start the bridge owned by this plugin after a provider update so the new bridge and recipes take effect without changing unrelated processes or removing user nodes.
- Run all three models end-to-end from Toonflow on the RTX 5060 Ti 16GB. E1 FL2VA and E2 Pika6 completed again on the updated path; V3 completed its first Toonflow render in 188.4 seconds. See the verification record for outputs, visual observations, audio measurements and remaining coverage limits.

## 1.5.0-dev.3 — 2026-12-28

- Derive required model files from verified recipes instead of a second hard-coded list, and expose per-recipe dependency readiness with explicit missing, unverified, preparing and blocked states.
- Show recipe readiness separately from file installation in the model-center canvas node v1.0.4; installed-but-unchecked files no longer count as a ready recipe.
- Correct the typed bridge's knots array and first-frame request forwarding found by the contract review. No real GPU regression is claimed for this development version yet.
- Mark the provider transport as 1.3.0-dev.3 so Toonflow can distinguish the typed-task client from the previous video API client through its installed revision metadata.
- Resolve the provider readme's Ref2VA measurement marker during builds; the marker had remained in the published 1.4.2 artifact. Generate the provider `models` list as a JSON literal at build time because Toonflow rejects computed arrays during provider validation.
- Correct the provider readme's cancellation route to the typed bridge's `DELETE /v1/tasks/{id}` endpoint.
- Installed the development tool and node in the local Toonflow and confirmed through its MCP that model-center service 1.1.0 returns both recipes with per-dependency blockers. Real installed files without a current SHA-256 record correctly show as unverified; no canvas screenshot review or real-weight render is claimed for this version.

## 1.5.0-dev.2 — 2026-12-28

- Replace the permissive legacy bridge request with typed `POST /v1/tasks` protocol v1. Unknown fields, wrong protocol versions, unsupported recipe inputs and invalid values are rejected instead of silently ignored.
- Make every accepted task resolve its checkpoint, LoRA stack, sampler and schedule from the recipe registry. Persist the effective CLI arguments, recipe revision, seed, prompt and input hashes, output hash, timings, whole-GPU VRAM samples, exit reason and per-job CLI log beside the output.
- Keep CLI execution serial and isolated per job. Legacy untyped submission now fails with HTTP 410; legacy read, content and cancel endpoints remain available under `/v1/videos/{id}` while the provider uses `/v1/tasks/{id}`.
- Verified with the bundled Bun runtime and a deterministic fake CLI: 50 protocol checks passed. No real GPU generation is claimed by that contract check.

## 1.5.0-dev.1 — 2026-12-28

- Add the v1 Tela recipe registry under `src/recipes.ts`. The verified FL2VA Turbo8 and Ref2VA Pika6 recipes now generate both the provider model metadata and its complete per-request sampling payload.
- Keep the legacy provider metadata and both runtime request payloads equivalent to 1.4.2 in an offline contract check. No local Tela inference is claimed by that check.

## 1.4.2 — 2026-12-28

- Prepare the public MIT-licensed repository under `evlon/tela-for-toonflow`.
- Refresh plugin author and repository metadata, replace machine-specific notes in the canvas node readme, and rebuild both prebuilt artifacts. Runtime behavior is unchanged from 1.4.0 / node 1.0.2.

## Tool 1.4.0 / Node 1.0.2 — 2026-12-28

- Add a local model center backend, `telaModels` management tools, download resume/pause/cancel, SHA-256 verification, and a companion Toonflow canvas node.
- Widen the canvas node to 460 px with an inline skeleton width and allow labels and footer text to wrap.

## 1.3.1 — 2026-12-28

- Record real FL2VA Turbo8 and Ref2VA Pika6 outputs from Toonflow.
- Switch Pika LoRA application to `fold` for the INT8 Ref2VA checkpoint.

## 1.3.0 — 2026-12-28

- Add Ref2VA image-reference mode with up to 16 images and `<Picture N>` prompt references.
- Use a local CLI compatibility bridge for image-reference jobs after Tela v0.6.1 HTTP serve hit an internal shared-ledger assertion.

## Earlier

- Initial local FL2VA Turbo8 provider, tool status/install/start/stop/log helpers, and native-audio video models.
