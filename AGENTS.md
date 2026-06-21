# AGENTS.md

## Project

Web-based 3D Gaussian Splatting interactive POP-like particle editor.

Long-term route:

```txt
3DGS asset -> BaseSplatTable -> GPU state textures -> POP-like graph execution plan -> Gaussian / Hybrid / Points render modes -> Web editor
```

## Required Reading

Before making project changes, read:

- `CODEX_PROJECT_BRIEF.md`
- `README.md` if present
- Any more specific `AGENTS.md`, README, package files, or scripts in the relevant subfolder

## Stack

- pnpm
- Vite
- React
- TypeScript strict mode
- Three.js
- Zustand when global state is needed
- @sparkjsdev/spark later, isolated behind adapters
- WebGL2 ping-pong GPU simulation later
- Vitest
- Playwright

## Commands

- `pnpm install`
- `pnpm dev`
- `pnpm build`
- `pnpm test`
- `pnpm test:e2e`

## Coding Rules

- Keep TypeScript strict.
- Do not write a complete custom 3DGS renderer from scratch.
- Do not update particles one-by-one on the CPU during animation.
- Spark integration must be encapsulated behind adapter modules.
- Do not depend on undocumented private Spark internals unless isolated in one adapter with clear comments.
- All GPU/Three.js resources must expose and use cleanup/dispose paths.
- Every major feature needs either a unit test or browser smoke test.
- Prefer small vertical slices over broad unverified rewrites.
- Add TODO comments only when they are actionable and tied to a future phase.

## Architecture Rules

- App shell and global UI state go in `src/app`.
- Scene code goes in `src/scene`.
- Render mode abstractions go in `src/scene/renderModes`.
- POP graph, particle attributes, bridges, and GPU placeholders go in `src/pop`.
- Interaction input code goes in `src/interaction`.
- Asset loading/caching code goes in `src/assets`.
- Diagnostics code goes in `src/diagnostics`.

## Prohibited In Phase 0

- Do not implement real 3DGS rendering.
- Do not deeply integrate `@sparkjsdev/spark`.
- Do not implement GPU particle simulation.
- Do not implement a full POP graph runtime.
- Do not implement a node graph UI.
- Do not write CPU per-particle animation loops.
- Do not rely on Spark private fields.

## Spark Adapter Rules

- Phase 1 Spark code must stay concentrated in `src/scene/spark`.
- React components and `SceneHost` may call high-level adapter/controller methods only.
- Do not spread `SplatMesh`, `SparkRenderer`, Dyno, or Spark file parser details through app UI code.
- Loading a new splat must dispose the old mesh and revoke local object URLs.
- Demo asset loading must fail gracefully when `public/demo-splats/demo.spz` is absent.
- Hybrid/Dyno experiments must stay inside Spark adapter or render-mode bridge modules.
- If Spark public APIs cannot expose external GPU state textures or stable splat index mapping, report `unsupported` and keep `ParticleSpriteRenderMode` working.

## Old File Modification Rules

- Non-destructive compatible modifications may proceed directly and must be summarized at the end.
- Deleting, replacing, reorganizing, or otherwise destructive changes to old files require explaining the reason, impact, and plan before proceeding.
- Do not delete or reorganize unrelated folders.

## Acceptance Rule

A task is not complete unless:

- `pnpm build` passes.
- `pnpm test` passes.
- Related smoke tests pass or are added.
- TypeScript strict mode has no errors.
- New public interfaces are documented or clearly named.
- Any GPU/Three.js resource has cleanup/dispose.
- Known limitations are written in README or docs.

## Workspace Guide

This is a general Codex workspace for experiments, local tools, generated outputs, and project folders.

## How To Work Here

- Inspect the relevant subfolder before making changes.
- Prefer existing project instructions when a subfolder has its own `AGENTS.md`, README, package files, or scripts.
- Keep generated outputs inside a task-specific folder under `outputs/` unless the user asks for another location.
- Do not treat unrelated folders as part of the current task.
- Do not delete or reorganize existing files unless the user explicitly asks.

## Common Areas

- `outputs/` stores generated artifacts and task workspaces.
- `obsidian-codex-audit/` stores downloaded repositories used for Obsidian/Codex skill review.
- `start-obsidian-codex.ps1` starts Codex in the configured Obsidian vault.

## Verification

When editing code or documents, run the smallest useful check available in the relevant subfolder. If no check exists, summarize what was inspected manually.
