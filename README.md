# GS POP Web

Web-based 3D Gaussian Splatting interactive POP-like particle editor.

Current phase: **POP Lab GPU Solver Slice**. This repository contains a strict TypeScript Vite/React app shell, a Three.js viewport with OrbitControls, a Spark adapter for baseline 3DGS asset loading, a 3DGS-to-POP data abstraction layer, a WebGL2 ping-pong particle state prototype, a formal GPU-backed particle render mode, a PLY-to-particle source path, an isolated Spark hybrid bridge capability spike, a JSON POP graph compiler, a first visual React Flow node editor, graph preset import/export, localStorage autosave, a test PLY particle demo path, one-click GS scene to POP-like particle conversion, and a POP Lab panel for testing real GPU P/V force-field motion before reconnecting large GS assets.

## Environment And Setup

Requirements:

- Node.js 20+ recommended.
- Corepack enabled, using the pinned package manager from `package.json`: `pnpm@10.26.0`.
- A WebGL2-capable browser for the viewport and Playwright smoke tests.

Fresh checkout setup:

```bash
corepack enable
corepack pnpm install
corepack pnpm dev
```

Build and tests:

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm test:e2e
```

The dev server script binds Vite to `127.0.0.1`.

## Demo Model Files

Large 3D assets are not versioned in Git. By default, do not commit `.ply`,
`.splat`, `.ksplat`, `.spz`, `.obj`, `.fbx`, `.glb`, or `.gltf` files.

To run the current PLY demo on a new machine, manually place a local model at:

```txt
public/demo-splats/test-scene.ply
```

Keep source datasets such as `D:\3DGS_PLY_sample_data` outside the repository.
The `public/demo-splats/` folder is preserved with `.gitkeep` and a local README
so the path exists after clone. If a future demo model must be versioned, prefer
Git LFS and document the exact asset size and source before enabling it.

## Remote Development Workflow

On another machine:

```bash
git clone <your-repo-url>
cd gs-pop-web
corepack enable
corepack pnpm install
corepack pnpm dev
```

Before pushing this local repository to GitHub, Gitee, or another remote, add a
remote URL yourself:

```bash
git remote add origin <your-repo-url>
git push -u origin main
```

Do not push large local test models, screenshots, build outputs, caches, or
`.env` files. The `.gitignore` keeps those out of normal `git add` flows.

## What Works Now

- Editor shell with a left visual POP node graph, center viewport, right Inspector, and bottom status bar.
- Default Chinese UI with a lightweight `src/app/i18n` dictionary and an English switchback path persisted in `localStorage`.
- Global UI background customization with color input, hex input, reset, and `localStorage` persistence. The default app/UI background is pure black `#000000`; Three.js still keeps its own clear color path independent from UI preferences.
- Blender-like activity workspace with top toolbar, separate Scene Collection/Outliner, node editor, viewport, Inspector, and status bar panes. Main panes can be resized, collapsed, maximized/restored, and reset without touching particle/solver state.
- Blender-like viewport transform helpers: Shift+P/Shift+R/Shift+S switch translate/rotate/scale Gizmos, Esc closes the active Gizmo, and Shift+F toggles the editor-only Force Field Helper. The helper appears in Scene Collection, can be selected, transformed, and edited from the Inspector.
- Scene preset panel for UI, layout, render, particle, and full-scene presets. Presets are schema-versioned JSON, stored in `localStorage`, and support save/load/delete/import/export/default reset with missing-field migration.
- Three.js runtime with WebGLRenderer, Scene, PerspectiveCamera, OrbitControls, grid, axes, cube, and sphere placeholders.
- Spark-based 3DGS viewer adapter in `src/scene/spark`.
- Demo load path for `public/demo-splats/demo.spz`; missing files report an error in the UI.
- Local file selection and drag/drop for `.spz`, `.ply`, `.splat`, `.ksplat`, and `.sog`.
- `BaseSplatTable` typed-array data model for splat centers, scales, rotations, colors, opacities, seeds, active flags, and source metadata.
- Default POP particle attributes and GPU packing hints.
- `SplatToParticleMapper` for full or deterministic sampled CPU-side particle source preparation.
- State texture layout planning for position/age, velocity/life, force/mass, color/alpha, and metadata textures.
- State texture size and ping-pong memory estimates in the Inspector.
- Spark extraction spike that uses only public `forEachSplat` capability when a compatible source is provided, otherwise reports unsupported.
- WebGL2 particle state textures backed by Three.js `WebGLRenderTarget`.
- Ping-pong GPU state update controller with init, force, integrate, and life passes.
- Procedural `ParticleSourceData` fallback for Phase 3 debug simulation.
- Debug points render mode that samples the GPU position/color textures in the vertex shader.
- Formal `ParticleSpriteRenderMode` using GPU position/color/velocity textures with no CPU per-particle frame updates.
- Render mode switch for Gaussian, Particle, Debug, and Hybrid paths.
- Particle render controls for render style (`Point` or `Gaussian Ellipsoid`), particle point size, opacity, color mode, depth write, blending, and shader-only non-accumulating Blender Force Field-like flow offsets.
- `Gaussian Ellipsoid` particle style using instanced camera-facing billboards with source color, optional source opacity/source scale, and soft Gaussian alpha falloff.
- Postshot-like Gaussian tuning controls: `Splat Scale`, `Max Opacity`, `Min Radius`, `Max Radius`, `Blur Softness`, `Gaussian Falloff`, and `Alpha Cutoff`.
- Minimal PLY splat parser for ASCII and binary little-endian vertex data.
- PLY to `BaseSplatTable` to `ParticleSourceData` loading path.
- Particle source controls for parsed PLY vs procedural fallback.
- `maxParticles` safety cap with deterministic sampled mapping for large splat tables; the default PLY demo budget is `150000`, so `test-scene.ply` maps fully.
- `SparkHybridBridge` capability spike isolated under `src/scene/spark`.
- `HybridSplatRenderMode` with `effectBlend`, `scaleMultiplier`, and `opacityMultiplier` settings.
- Hybrid Inspector controls that report Spark bridge capability, blocker, public API surface checked, and Particle fallback guidance.
- JSON `GraphDocument` schema for non-visual POP graphs.
- `NodeRegistry` with built-in source, force, simulation, and render nodes.
- `GraphCompiler` with node validation, port validation, topological sort, cycle detection, default param merge, warnings, and readable compile errors.
- `GraphExecutionPlan` summaries for source, simulation, and render settings.
- Preset graph buttons for Procedural Particle and Loaded Splat Particle workflows.
- `applyExecutionPlan` adapter that maps compiled graphs into existing particle source, GPU simulation, render mode, and particle render settings without per-frame graph traversal.
- React Flow node editor for viewing, selecting, dragging, adding, deleting, and connecting POP nodes.
- Selected node parameter editor in the Inspector, generated from `NodeDefinition` param schemas.
- Compile Graph and Compile + Apply actions for the current visual `GraphDocument`.
- Graph preset schema with JSON import/export.
- Built-in graph presets: Procedural Particles, Loaded Splat Particles, Simple Flow Demo, Model Particle Preview, Flow Particle Preview, Flow Points, and Soft Gaussian Flow.
- localStorage autosave/restore/clear for JSON-safe editor state.
- Test PLY demo controls for `/demo-splats/test-scene.ply`.
- Inspector controls for play/pause, reset, step, motion mode, gravity, attractor/radial strength, particle point size from `0` to `16`, Flow Field Type, Flow Axis, Vortex Strength, Swirl Scale, Axial Strength, Turbulence Strength, Flow Speed, Max Offset Clamp, debug flow mode, shader time readout, model transform, particle count, source/particle bounds, texture size, memory, and ready/error state.
- POP Lab source controls for `Grid`, `Sphere`, `Ring`, `Box`, and `LoadedSplat`, plus one-click validation presets for `Ring + Vortex`, `Grid + Wind`, `Sphere + Curl Rest`, and `Box + MaxDisplacement`.
- `ModelBoundPopSolverPass` behavior in the existing GPU pass stack: force texture composition reads current `P`, rest `P0`, velocity `V`, and seed; integrate updates ping-pong `P/V`; rest spring, damping, and max displacement keep particles model-bound without CPU per-particle animation.
- GS ↔ Particle conversion controls: `Convert To Particles`, `Back To GS`, transition duration, and shared particle flow settings.
- Model transform controls for position, rotation in degrees, per-axis scale, uniform scale, and reset.
- Scene Collection / Outliner list for Spark splat, Particle Cloud, Grid, Placeholder, and Camera visibility/selection.
- FPS/frame-time readout.
- Quality presets (`low`, `medium`, `high`) that coordinate pixel ratio, render scale, particle budget, point size, opacity, and flow sampling scale.
- Performance HUD readout for FPS, frame time, particle count, active quality preset, and estimated GPU state texture memory.
- Orbit/Fly navigation switch. Fly mode supports WASD movement, QE vertical movement, Shift acceleration, right-drag look, double-click PointerLock, move/look speed controls, and reset camera.
- `GS Scan To Particles` shader reveal transition with scan direction, scan width, duration, and edge softness controls. It reuses an already parsed PLY particle source instead of remapping when possible.
- `Explode To Exaggerated Flow` shader transition from normal flow into a non-accumulating exaggerated flow field, with explode strength, flow strength, duration, turbulence, and return-to-normal controls.
- `Back To Normal Flow` resets exaggerated shader offsets without touching particle state textures.
- Zustand app store skeleton.
- Strict TypeScript, Vitest, and Playwright smoke test setup.

Not implemented yet: working Spark-driven dynamic Gaussian splat deformation, shader graph generation, custom per-node GPU pass scheduling, final particle rendering art direction, or CPU-side particle animation.

## GS To Particle Flow Demo

Use this when you want the current GS/PLY scene to become a POP-like particle flow scene without physical forces:

1. Start the app with `pnpm dev`.
2. Click `Load Test PLY`, or choose `D:\3dgsOS\public\demo-splats\test-scene.ply`.
3. Wait for the asset status to become loaded, then click `Convert To Particles`.
4. The app requests the loaded PLY as `parsed-ply`, applies the `Flow Particle Preview` graph, sets `maxParticles=150000`, switches to Particle mode, keeps `Motion mode=Static model`, and hides the Spark/GS object after the transition.
5. Confirm Particle Source shows `Source=parsed-ply`, `Mapping=full`, particle count close to the splat count, and matching source/particle bounds.
6. Set `Flow Strength=0` to verify the particle cloud snaps back to the original model shape.
7. Adjust `Particle Point Size` from `0` to `16`. The default is `0.45`, and the shader uses a fine screen-space scale so it reads as dense small particles rather than large round discs.
8. Raise `Flow Strength` back to about `0.035` for a visible but stable bbox-relative directed vortex. `Flow Field Type=vortexTurbulence`, `Flow Axis=Y`, `Flow Speed=0.45`, `Vortex Strength=0.012`, `Turbulence Strength=0.002`, and `Max Offset Clamp=0.02` are the default preview values.
9. Switch `Flow Debug Mode` to `Exaggerated` when you need to prove the shader time/uniform/gl_Position path is working; it uses an intentionally large sine-wave displacement.
10. Click `Back To GS` to return to Gaussian/Spark display. The shared Model Transform remains applied to both GS and Particle Cloud, so switching modes should not jump position, rotation, or scale.

This conversion is a stable visual bridge between Spark GS rendering and `ParticleSpriteRenderMode`. It does not use Spark private fields, does not mutate splat data, and does not run CPU per-particle animation. The vortex flow is a vertex-shader-only offset:

```txt
renderedPosition = statePosition + clampedVortexOffset(statePosition, seed, time) * transitionProgress
```

`flowStrength=0` or `transitionProgress=0` returns the rendered points to the original particle state. The recommended debug order is: first set `Flow Strength=0` to check model alignment and bounds, then reduce `Particle Point Size`, then use `Apply Vortex Flow Look` to reopen a small directed swirl.

## Particle Render Styles

Particle mode supports two render styles:

- `Point`: the original fine point cloud path. It renders GPU particle positions with `THREE.Points`, keeps the existing Flow Particle Field look, and uses `Particle Point Size`.
- `Gaussian Ellipsoid`: an instanced screen-facing billboard path. It samples the same GPU position/color/velocity/metadata textures, so `Flow Strength=0` keeps particles aligned to the model and `Flow Strength>0` keeps the shader-only flow.

Gaussian alpha is evaluated in the fragment shader:

```txt
alpha = exp(-r2 * falloff) * Max Opacity * sourceOpacity
```

Postshot-like controls:

- `Splat Scale`: global Gaussian radius multiplier.
- `Ellipsoid Size`: extra radius multiplier for this fallback renderer.
- `Max Opacity`: peak alpha clamp for each billboard.
- `Min Radius`: keeps tiny splats visible.
- `Max Radius`: caps oversized splats.
- `Blur Softness` / `Gaussian Falloff`: edge falloff control.
- `Alpha Cutoff`: discards very transparent edge pixels.
- `Use Source Opacity`: multiplies by PLY/source alpha.
- `Use Source Scale`: uses mapped `ParticleSourceData.Scale` from PLY `scale_0/1/2` as a radius hint.

Current Gaussian Ellipsoid is a screen-facing billboard approximation, not Spark Hybrid and not a full world-oriented anisotropic Gaussian renderer. It does not use Spark private fields.

## Flow Field Types

Flow Particle Field now uses a Blender Force Field-inspired visual offset instead of independent random snow-like jitter. The render shader keeps GPU state positions unchanged and computes:

```txt
base = statePosition
p = base - boundsCenter
axis = Flow Axis
radial = p - axis * dot(p, axis)
tangent = normalize(cross(axis, radial))
renderedPosition = base + clamp(vortex + axial + subtleTurbulence)
```

Available field types:

- `none`: no visual flow offset. `flowStrength=0` is also exactly static.
- `wave`: compatibility wave field for older presets.
- `vortex`: directed tangent swirl around the selected axis plus a small axial wave.
- `vortexTurbulence`: default; directed vortex with low-frequency turbulence detail.
- `turbulence`: low-frequency noise only, intended for comparison/debug rather than the main look.

Default vortex look:

```txt
flowFieldType = vortexTurbulence
flowAxis = y
flowStrength = 0.035
flowSpeed = 0.45
vortexStrength = 0.012
swirlScale = 4
axialStrength = 0.004
turbulenceStrength = 0.002
maxOffsetClamp = 0.02
```

`Flow Strength` is the signed vortex rotation speed: positive and negative values rotate in opposite directions, while `0` is exactly static. The vortex angle advances continuously instead of using a back-and-forth sine oscillation. `turbulenceStrength` is intentionally much smaller than `vortexStrength`, and `maxOffsetClamp` keeps normal mode within about 2% of the source bounding-box diagonal. `Apply Vortex Flow Look` restores these defaults, forces static GPU state, and disables gravity/radial/attractor/life-reset style motion. Exaggerated debug mode can exceed the normal clamp for visual verification, but it is not the default art direction.

## Performance, Navigation, Scan, And Explode Controls

Quality presets are intended for quick budget changes:

- `low`: about 60k mapped particles, lower pixel ratio/render scale, slightly larger points, lower opacity.
- `medium`: about 150k mapped particles and the default balanced preview.
- `high`: about 300k mapped particles when remapping, higher pixel ratio, smaller points, and denser flow scale.

Changing quality updates render and shader settings immediately. Particle budget changes apply to the next PLY-to-particle mapping; existing GPU textures are not recreated every frame.

Fly navigation:

1. Set `Orbit / Fly` to `Fly`.
2. Use `WASD` for forward/back/strafe, `QE` for down/up, and `Shift` to accelerate.
3. Hold right mouse and drag to look, or double-click the viewport for PointerLock.
4. Use `Move speed`, `Look speed`, and `Reset camera` from the Navigation panel.

Scan conversion:

1. Load `/demo-splats/test-scene.ply`.
2. Click `Use loaded splat as particles` once and wait for `Source=parsed-ply`, or click `GS Scan To Particles` directly.
3. `GS Scan To Particles` reveals particles across the model with `Scan Direction`, `Scan Width`, `Scan duration`, and `Edge Softness`.
4. Spark GS opacity is approximated by keeping GS visible for the early scan and hiding it near the end; the implementation does not use Spark private per-splat fields.

Exaggerated flow:

1. Start from normal Particle mode or after scan.
2. Click `Explode To Exaggerated Flow`.
3. Tune `Explode Strength`, `Flow Strength`, `Explode duration`, `Turbulence`, and `Return to normal`.
4. Click `Back To Normal Flow` to clear exaggerated offsets. This path does not enable gravity, radial/attractor forces, or life reset.

The scan and explosion effects are vertex-shader-only render offsets/alpha masks:

```txt
renderedPosition = statePosition + normalFlowOffset + exaggeratedExplodeOffset
alpha = sourceAlpha * scanRevealMask
```

The underlying GPU state position texture remains the mapped model positions unless the user explicitly switches simulation mode.

## POP Lab GPU Solver Demo

Use POP Lab for current solver validation before connecting large GS assets:

1. Start the app with `pnpm dev`.
2. Switch to Particle mode if needed, then use the POP Lab buttons in the Inspector.
3. `Ring + Vortex` creates a ring source and applies tangent vortex force around the selected axis, with rest spring and max displacement keeping particles bounded.
4. `Grid + Wind` creates a flat grid and writes directional wind into GPU velocity through the force/integrate passes.
5. `Sphere + Curl Rest` combines curl noise, subtle turbulence, rest spring, damping, and max displacement so the sphere flows continuously without flying apart.
6. `Box + MaxDisplacement` intentionally pushes a box with turbulence and vortex while the integrate pass clamps particles near their original `P0`.
7. `LoadedSplat` uses the same solver path after a supported loaded PLY is mapped through `BaseSplatTable` into particle source data.

The POP Lab validation path disables the older render-shader-only flow offset by setting `flowStrength=0`, `flowFieldType=none`, and `debugFlowMode=off`. Motion comes from GPU-updated state textures:

```txt
ForcePass: P/P0/V/seed -> Force
IntegratePass: Force + V -> next V, next P
Constraint: RestSpring + Damping + MaxDisplacement
Render: ParticleSpriteRenderMode samples current P texture
```

Recent validation screenshots are saved under `debug-screenshots/` with names beginning `pop-lab-`.

## Phase 8 Presets And Demo

Graph presets use this schema:

```txt
id, name, description, version, createdAt, updatedAt,
graphDocument, tags, appCompatibilityVersion
```

The app can:

- export the current visual graph as a `.json` graph preset;
- import a `.json` graph preset with schema validation;
- reject invalid JSON without executing imported content;
- load built-in presets into the React Flow editor;
- autosave JSON-safe state to `localStorage`;
- restore or clear the last saved session.

Autosave stores only:

- `currentGraphDocument`;
- `selectedNodeId`;
- `activeRenderMode`;
- particle renderer settings, including flow strength/speed/scale/direction;
- simulation settings;
- last preset metadata.

It does not save `File`, object URLs, Three.js objects, Spark objects, GPU textures, or WebGL resources.

## UI Preferences, Workspace Layout, And Scene Presets

UI preferences are intentionally separate from POP solver and particle runtime state:

```txt
localStorage:
- gs-pop-web.uiPreferences.v1
- gs-pop-web.locale.v1
- gs-pop-web.workspaceLayout.v1
- gs-pop-web.scenePresets.v1
```

`src/app/i18n/locales.ts` contains the Chinese/English dictionary. Chinese is the default locale, and UI labels should be added there instead of scattering hard-coded translated strings through components.

`src/app/layout/workspaceLayout.ts` stores the current split-pane sizes, collapsed panes, and maximized pane. It is a UI-only layout state and should not be mixed into solver, particle, graph compiler, or Spark adapter state.

`src/editor/presets/ScenePreset.ts` defines the scene preset schema:

```txt
schemaVersion, id, name, type, createdAt, updatedAt,
ui?, layout?, render?, particle?, modelTransform?, sceneCollection?, viewportEditor?
```

Supported preset types are `ui`, `layout`, `render`, `particle`, and `full`. Imported presets are migrated through a tolerant schema path so missing optional fields fall back to defaults instead of crashing the page.

### Test PLY Demo

Current cleanTEC test source convention:

```txt
D:\3DGS_PLY_sample_data\cleanTEC\<only .ply file>
```

Current app target:

```txt
D:\3dgsOS\public\demo-splats\test-scene.ply
```

For this workspace, `D:\3DGS_PLY_sample_data\cleanTEC\97b46f3de6cd4ab7d1f87d24369a8c8d (1).ply` existed and was copied to the app target. If the directory or PLY is absent in another checkout, manually place one PLY file at the app target. Tests must not depend on this large file being present.

Older sample source:

```txt
D:\3DGS_PLY_sample_data\PLY(postshot)\cactus_splat3_30kSteps_142k_splats.ply
```

Expected app target:

```txt
D:\3dgsOS\public\demo-splats\test-scene.ply
```

Avoid the 1.5M / 2M splat files for the default demo path when iterating on low-power GPUs.

PLY demo steps:

1. Start the app with `pnpm dev`.
2. Click `Run PLY Particle Demo`.
3. The app checks `/demo-splats/test-scene.ply`.
4. If present, it loads the PLY, applies the Model Particle Preview preset, caps `maxParticles` at `150000`, switches to Particle mode, and starts static preview mode.
5. If missing, it reports the missing file and runs a procedural fallback instead.

Recommended model preview workflow:

1. Load `/demo-splats/test-scene.ply` with `Load Test PLY` or choose the file manually.
2. Click `Use loaded splat as particles`; the Particle Source panel should show `parsed-ply`, splat count, particle count, mapping mode, and max particles.
3. Apply `Model Particle Preview` or click `Run PLY Particle Demo`.
4. Use `Particle` render mode and keep `Motion mode` set to `Static model`.
5. Confirm the Particle Source panel shows `parsed-ply`, `Mapping full`, and a particle count close to the splat count for `test-scene.ply`.
6. Set `Flow Strength` to `0` to verify the point cloud keeps the original PLY/GS model silhouette and source/particle bounds remain aligned.
7. Restore the default vortex preview with `Apply Vortex Flow Look`, or use `Flow Strength=0.035`, `Flow Field Type=vortexTurbulence`, `Flow Axis=Y`, `Flow Speed=0.45`, `Vortex Strength=0.012`, and `Turbulence Strength=0.002`.
8. Adjust `Particle Point Size` from `0` to `16`; the default is `0.45` with a small shader point scale for a fine dense preview.
9. Use Model Transform to move, rotate, or scale the Spark/Particle model display without modifying `BaseSplatTable` data.
10. Use Scene Collection to select or hide Particle Cloud, Grid, or other scene objects.

`Static model` mode keeps GPU state positions at the original mapped `P0/P` values. It does not execute force, integrate, or life-reset passes, so it should not fall, explode, attract, or cycle. Flow/wave motion in `ParticleSpriteRenderMode` is a shader-only visual offset and does not mutate the underlying particle source or GPU state position.

## Phase 7 Node Editor UI

The first visual POP editor uses `@xyflow/react` as a lightweight React Flow integration. The editable graph is still the same `GraphDocument` used by Phase 6:

```txt
React Flow nodes/edges <-> GraphDocument -> GraphCompiler -> ExecutionPlan -> applyExecutionPlan
```

Current editor capabilities:

- load the Procedural Particle and Loaded Splat Particle presets into the visual graph;
- show built-in POP nodes with input/output ports;
- add nodes from a palette;
- select and delete nodes;
- drag nodes and persist positions in `GraphDocument`;
- connect ports and remove edges;
- edit selected node params from the Inspector;
- compile the graph and show success/errors/warnings;
- compile and apply the resulting `ExecutionPlan` to the current runtime.

React Flow is only used for the visual editor surface. Graph validation, execution planning, and runtime application remain in the `src/pop/graph` layer.

## Phase 6 Graph Runtime

The current POP graph runtime is JSON-first and non-visual. A graph flows through:

```txt
GraphDocument JSON -> NodeRegistry -> GraphCompiler -> GraphExecutionPlan -> applyExecutionPlan -> runtime/store settings
```

Built-in nodes:

- `SplatSource`
- `ProceduralSource`
- `GravityForce`
- `AttractorForce`
- `Drag`
- `Integrate`
- `Life`
- `RenderParticles`
- `RenderGaussian`
- `RenderHybridUnsupported`

The compiler currently targets existing runtime parameters:

- source type: procedural or loaded splat;
- max particle count;
- gravity strength;
- attractor strength;
- drag;
- initial play/pause;
- render mode;
- particle point size;
- particle opacity;
- hybrid unsupported parameters for future bridge reuse.

Graphs compile when a preset is applied. The animation loop still uses the existing GPU simulation passes and does not traverse graph nodes per frame.

## Phase 5 Hybrid Bridge Result

Spark `@sparkjsdev/spark` exposes public modifier building blocks such as `SplatMeshOptions.objectModifier`, `SplatMeshOptions.worldModifier`, `GsplatModifier`, Dyno sampler uniforms, and `splitGsplat` / `combineGsplat`. Those APIs are enough to see where a future hybrid route should plug in.

The current spike reports **unsupported** for live GPU state texture driving because the public API does not document a stable bridge that binds this app's ping-pong `WebGLRenderTarget` textures into a loaded Spark `SplatMesh` modifier while preserving a reliable splat-index to particle-index mapping. The project therefore keeps `ParticleSpriteRenderMode` as the stable GPU particle fallback.

Future routes:

- wait for Spark to expose a documented external texture modifier hook and index contract;
- add an independent splat render path for hybrid dynamics;
- keep Spark for baseline Gaussian rendering and Particle mode for dynamic effects.

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm test
pnpm test:e2e
```

## Directory Structure

```txt
src/
  app/            React app shell, layout, ErrorBoundary, global store
  scene/          Three.js runtime, controls, render mode placeholders
  scene/spark/    Spark adapter, splat asset helpers, mesh controller
  pop/            BaseSplatTable, particle mapping, attributes, graph, GPU layout placeholders
  interaction/    Pointer and input system placeholders
  assets/         Upload/cache placeholders
  diagnostics/    Perf HUD
tests/
  e2e/            Playwright smoke tests
```

## Long-Term Route

```txt
3DGS asset -> BaseSplatTable -> GPU state textures -> POP-like graph execution plan -> Gaussian / Hybrid / Points render modes -> Web editor
```

## Next Phases

1. Add shader graph generation for graph nodes that need GPU code, while keeping compile-time planning separate from per-frame simulation.
2. Add node-level GPU pass scheduling for a small subset of graph nodes.
3. Add independent parsers/loaders for SPZ/SPLAT/KSPLAT/SOG or safe public extraction routes.
4. Revisit Hybrid mode when Spark exposes a documented external texture modifier path or when an in-house splat renderer exists.

## Current Limits

- The bundled demo path is only a convention. Add a small file at `public/demo-splats/demo.spz` to make Load Demo render a model.
- The i18n pass covers the app shell and major controls, but some existing node labels, graph preset names, enum option values, and low-level debug messages remain English because they are stored as graph/runtime identifiers.
- The activity workspace is a lightweight split-pane implementation, not a full docking system with arbitrary tab dragging between regions.
- Scene presets intentionally do not serialize files, object URLs, WebGL resources, GPU textures, or loaded Spark mesh instances.
- Spark is used only through adapter modules under `src/scene/spark`.
- No Spark private fields are used.
- Hybrid bridge uses only Spark public type/API surfaces for capability detection and reports unsupported instead of accessing private fields.
- The current Spark viewer keeps `SplatMesh` isolated inside the scene adapter, so the app UI reports BaseSplat extraction as unsupported unless a public compatible source is handed to `SparkSplatDataExtractor`.
- Independent PLY parsing exists; SPZ/SPLAT/KSPLAT/SOG parsers are still future fallback tasks.
- `ParticleSpriteRenderMode` is now the formal fallback render path with Point and Gaussian Ellipsoid styles.
- `Gaussian Ellipsoid` is currently screen-facing and uses source scale only as a radius hint. It does not yet render full world-oriented anisotropic ellipsoids from PLY rotations.
- Transform Gizmo and Force Field Helper are editor overlays only. They update model/helper transforms and Inspector state, but they do not execute or alter POP solver force algorithms in this slice.
- `debug` mode is a compatibility/debug wrapper around the particle renderer.
- Parsed particle source support currently targets `.ply`; `.spz`, `.splat`, `.ksplat`, and `.sog` report unsupported and keep using procedural fallback.
- PLY parser covers common 3DGS vertex properties and uses fallback values for missing scale, rotation, color, and opacity.
- Hybrid mode is visible in the UI, but currently reports the Spark public API blocker and points users to Particle fallback.
- The visual node editor is an MVP surface, not a full TouchDesigner-style authoring environment yet.
- Graph nodes currently compile to existing runtime settings, not custom shader code.
- Node-level GPU pass scheduling is not implemented yet.
- Preset import/export is JSON-only and intentionally does not execute imported content.
- Autosave restores editor/runtime settings, not runtime resources or selected local files.
- Non-PLY formats still use unsupported/fallback behavior for particle source extraction.
- No CPU per-particle update loop exists.
- Spark GS still cannot do documented per-splat scan fading from this app's external particle state. Scan uses particle reveal plus coarse GS visibility switching.
- Large PLY files are parsed on the browser main thread today. The binary-float parser has a fast path, but an 801k-splat file can still take minutes to parse and upload depending on the machine. A worker parser/cache is the next performance step.
