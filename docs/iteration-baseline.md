# Iteration Baseline — W0.1

Recorded 2026-12-28 before the adapter refactor. This is the starting fingerprint and the evaluation freeze, not a new GPU acceptance run.

## Source and shipped artifacts

| Item | Baseline |
|---|---|
| Repository | `sfumato-ai/tela-for-toonflow` |
| Branch / HEAD | `main` / `530d5ccc63338a8ce28f3726cda3217e8c5813c8` |
| Package version | `1.4.2` |
| Working tree | Clean at capture |
| Tool artifact | `build/telaForToonflow.tool.js`, 143,085 bytes, SHA-256 `82c06718f66246f3aed9f363ee9229f0968307c6e79ed9e24deb466ee129ab2a` |
| Canvas node artifact | `build/telaModelCenter.umd.js`, 248,565 bytes, SHA-256 `c7c1d7c1f17e2f95dbbf0d9932feb3b5ad4c62500ba4ea8cdb4244636c1dfefe` |
| Engine | sfumato tela `0.6.1`, ABI v5, Windows executable 140,993,024 bytes, SHA-256 `418a19c7157a9e28ea664f2d8a79aefaff6ae3cd304a47a73f932b72c0674746` |

The baseline is a single Windows 11 host with an NVIDIA GeForce RTX 5060 Ti 16 GB, a 16 GB VRAM budget, INT8 DiT, NVFP4A8 text, Spark on, automatic VRAM strategy and one CLI process per video job. Those are the baseline reference points; other GPUs and memory budgets need their own records.

## Current product surface

- The actual video provider registers two profiles: FL2VA Turbo8 and Ref2VA Pika6.
- Ref2VA exposes reference-image input, a text prompt and generated audio through the current Toonflow node. It does not expose typed reference audio, video-guided motion, seed, multi-LoRA stacks or native timeline options.
- The model-center UI shows five customer-facing model labels while its installation facts contain seven entries. Its fixed port also ignores a customized video port. These are existing W0.3/W0.4 findings, not Tela limits.
- The bridge is an allow-list over the CLI. Unsupported options are ignored rather than surfaced. Its generated schema and transport must be made typed and honest before asking the UI to expose more features.

## Historical evidence carried into v1.4.2

`docs/verification.md` describes real v1.4.0/v1.0.2 runs. v1.4.2 changed metadata and documentation, not the execution path. The numbers below are provenance, not a fresh pass for the current artifact.

| Historical path | Request | Observed | Peak VRAM |
|---|---|---|---:|
| FL2VA Turbo8 | 480p, 16:9, 4 s, generated audio | 864x480, 24 fps, 107 frames, 4.458 s, H.264 + AAC; bridge wall 68.1 s including 20.0 s cold load | 13.41 GiB |
| Ref2VA Pika6 | 480p, 16:9, 4 s, two references | First smoke 57.0 s; second prompt 65.1 s with warm text cache, cold ready 8.7 s and text 6.0 s | 13.43 GiB |

Those are sample-level checks on a short clip, not a premium motion, audio-fidelity or identity-parity claim. W0.5 must run a fresh full Toonflow flow against the published v1.4.2 artifacts.

## Frozen evaluation set

The lab keeps exact prompts, reference copies, hashes and seeds outside the repository; private project images are not published. Every case uses 480p, 16:9, 864x480, 107 frames at 24 fps, 4 s duration, generated audio and the baseline profile unless the experiment explicitly names another profile. Seeds are fixed for lab CLI comparisons. The production provider still draws a random seed at this baseline, so exposing reproducible seed passthrough is a W0.2 acceptance item rather than a hidden UI change.

| Case | Path under test | Frozen input | Purpose |
|---|---|---|---|
| E1 | FL2VA Turbo8 | Existing 条1 lens-card prompt, SHA-256 `fb86aba416b893bd3a3201e79bcf6436148c46e24b1b7f26aaddf3b03db12947`; seed `2026122801` | Guard the established text-to-AV path while new recipes are added |
| E2 | Ref2VA Pika6 | The accurate Chen + old battery prompt, SHA-256 `958a4e3e3cbef7f76128b485f2eb38c53a8d201385a1c6813acde038790f7cff`; two frozen references; seed `2026122802` | Stable framing, small hand motion, no dialogue; current quality reference for V3 and new speed profiles |
| E3 | Ref2VA Pika6 | Held-out prompt added before V3 testing: the indicator lamp lights and Chen speaks one short Chinese line; SHA-256 `e5d7bdf6c52b7f4bdbd0265d363205167a32158dedff02556ce2bfb21212e740`; same two frozen references; seed `2026122803` | Stress hand action, prop interaction, brief dialogue and lip shape; not tuned after seeing V3 results |

Reference digests:

- Chen portrait: 1,012,454 bytes, SHA-256 `2ea3ed75b0de54b6ad50958e5dd48dd13d66e27c818391263520eb1aaea7768c`.
- Old battery board: 1,123,318 bytes, SHA-256 `7fcdb08f4b0f078a3a517246518400cdc077aaaaa3b7e91013ffe98034f8451e`.

E1 to E3 are regression/decision cases, not a replacement for the full public verification archive. V3 also receives the same model-card checks, full decode, frame and audio checks, and new runtime evidence summarized separately.

## Open risks at baseline

1. A random production seed prevents native reproducible A/B; fix belongs in the typed W0.2 protocol.
2. The bridge discards unknown options, so static CLI support cannot be presented as adapter support.
3. Model-center readiness and downloads are not yet one catalog source of truth.
4. No fresh v1.4.2 GPU pass or V3 runtime evidence exists yet. Static checkpoint compatibility is not runtime proof.

Machine-readable lab provenance: `.scratch/tela-iteration/baseline.json`. The public repository never gets user-specific absolute paths, credentials or private reference assets.
