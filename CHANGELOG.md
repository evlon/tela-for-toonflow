# Changelog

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
