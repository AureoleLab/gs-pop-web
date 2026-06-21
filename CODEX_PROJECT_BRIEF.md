# CODEX_PROJECT_BRIEF.md

> Project context for Codex. Put this file in the repository root and tell Codex: **Read `CODEX_PROJECT_BRIEF.md` before making changes.**  
> Recommended project name: `gs-pop-web`  
> Current planning version: 2026-06-16

---

## 0. Project Mission

We are building a **Web-based 3D Gaussian Splatting interactive POP-like particle system**.

The product should let users:

1. Load and render 3D Gaussian Splatting assets in the browser.
2. Convert a 3DGS model into a particle-like point/attribute system.
3. Interactively deform, explode, reassemble, brush, attract, repel, scan, dissolve, and recolor the 3DGS model.
4. Use a TouchDesigner POP-inspired workflow:
   - point attributes
   - GPU simulation
   - node graph
   - real-time parameter editing
   - presets
   - interactive viewport
5. Keep the system shippable as a real Web application, not just a one-off demo.

The core product idea is:

```txt
3DGS asset
→ BaseSplatTable
→ GPU particle state textures
→ POP-like graph compiled into GPU passes
→ render as Gaussian splats / hybrid dynamic splats / points / sprites / trails
→ interactive Web editor
```

---

## 1. Starting Principle

Do **not** start by writing a custom 3DGS renderer from scratch.

Start with a practical route:

```txt
Vite + React + TypeScript
Three.js scene runtime
@sparkjsdev/spark for baseline 3DGS rendering
WebGL2 ping-pong GPU simulation for particles
POP-like graph runtime
Node editor UI later
```

The most important engineering strategy:

```txt
First make a stable 3DGS viewer.
Then make an independent GPU particle simulator.
Then bridge 3DGS splat data into the particle simulator.
Then bridge particle state back into splat/point rendering.
Then add the node graph and editor.
```

This avoids building everything at once.

---

## 2. Required Tech Stack

Use:

```txt
Package manager: pnpm
Build tool: Vite
Language: TypeScript strict mode
UI: React
3D engine: Three.js
3DGS runtime: @sparkjsdev/spark
GPU simulation: WebGL2 ping-pong render targets
State management: Zustand or Jotai
Tests: Vitest
Browser smoke tests: Playwright
Node graph UI later: Rete.js or React Flow
```

Initial recommendation:

```txt
Use Zustand for app/runtime state.
Use React Flow only if a simpler graph UI is needed.
Use Rete.js if the visual programming semantics become more important.
```

---

## 3. High-Level Architecture

```txt
src/
├─ app/
│  ├─ App.tsx
│  ├─ layout/
│  └─ store/
├─ scene/
│  ├─ SceneHost.tsx
│  ├─ createThreeRuntime.ts
│  ├─ cameraControls.ts
│  ├─ spark/
│  │  ├─ createSparkRenderer.ts
│  │  ├─ SplatAsset.ts
│  │  ├─ SplatLoader.ts
│  │  ├─ SplatMeshController.ts
│  │  └─ modifiers/
│  └─ renderModes/
│     ├─ RenderMode.ts
│     ├─ GaussianRenderMode.ts
│     ├─ HybridSplatRenderMode.ts
│     ├─ ParticleSpriteRenderMode.ts
│     └─ TrailRenderMode.ts
├─ pop/
│  ├─ attributes/
│  │  ├─ AttributeRegistry.ts
│  │  ├─ AttributeLayout.ts
│  │  └─ defaultAttributes.ts
│  ├─ graph/
│  │  ├─ GraphDocument.ts
│  │  ├─ GraphCompiler.ts
│  │  ├─ ExecutionPlan.ts
│  │  ├─ NodeRegistry.ts
│  │  └─ nodes/
│  ├─ gpu/
│  │  ├─ GpuContext.ts
│  │  ├─ PingPongTarget.ts
│  │  ├─ GpuPass.ts
│  │  ├─ ShaderCompiler.ts
│  │  ├─ StateTextures.ts
│  │  └─ passes/
│  └─ bridge/
│     ├─ BaseSplatTable.ts
│     ├─ SplatToParticleMapper.ts
│     ├─ StateTextureBridge.ts
│     ├─ SparkDynoBridge.ts
│     └─ PointSpriteBridge.ts
├─ editor/
│  ├─ nodeGraph/
│  ├─ panels/
│  ├─ timeline/
│  ├─ presets/
│  └─ inspector/
├─ interaction/
│  ├─ PointerBrush.ts
│  ├─ RaycasterSystem.ts
│  ├─ SelectionVolume.ts
│  ├─ AudioAnalyzer.ts
│  └─ InputRouter.ts
├─ assets/
│  ├─ AssetCache.ts
│  ├─ IndexedDbStore.ts
│  ├─ UploadManager.ts
│  └─ converters/
├─ diagnostics/
│  ├─ PerfHud.tsx
│  ├─ GpuStats.ts
│  └─ DebugViews.tsx
└─ tests/
```

This structure should be created early, even if many files initially contain only interfaces, placeholders, or TODOs.

---

## 4. Core Concept: 3DGS as POP Point Data

A Gaussian splat can be treated as one point/particle with extra rendering attributes.

Base splat attributes:

```ts
export type BaseSplat = {
  id: number;
  center: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number, number];
  color: [number, number, number, number];
  opacity: number;
};
```

Particle attributes:

```ts
export type ParticleAttributes = {
  P0: [number, number, number];      // rest/original position
  P: [number, number, number];       // current simulated position
  Vel: [number, number, number];
  Force: [number, number, number];
  Age: number;
  Life: number;
  Mass: number;
  Drag: number;
  Scale: [number, number, number];
  Color: [number, number, number, number];
  Seed: number;
  GroupMask: number;
  Active: number;
};
```

GPU texture layout:

```txt
baseTex0: RGBA32F = center.xyz + opacity
baseTex1: RGBA32F = scale.xyz + activeFlag
baseTex2: RGBA32F = quaternion.xyzw
baseTex3: RGBA32F = color.rgba

stateA0/stateB0: RGBA32F = P.xyz + Age
stateA1/stateB1: RGBA32F = Vel.xyz + Life
stateA2/stateB2: RGBA32F = Force.xyz + Mass
stateA3/stateB3: RGBA32F = Color.rgb + Alpha
stateA4/stateB4: RGBA32F = Seed + GroupMask + Active + Custom
```

Index mapping:

```ts
export function indexToUv(index: number, textureWidth: number, textureHeight: number) {
  const x = index % textureWidth;
  const y = Math.floor(index / textureWidth);
  return {
    x,
    y,
    u: (x + 0.5) / textureWidth,
    v: (y + 0.5) / textureHeight,
  };
}
```

Do not run per-particle updates on the CPU during animation.

---

## 5. Render Modes

The system should support at least three render modes.

### 5.1 GaussianRenderMode

Normal 3DGS rendering.

Use this for:

```txt
photoreal model display
before/after comparison
baseline viewer
```

### 5.2 HybridSplatRenderMode

Still render Gaussian splats, but modify splat attributes using particle state.

Effect example:

```glsl
vec3 currentP = texelFetch(statePositionTex, ivec2(ix, iy), 0).xyz;
splat.center = mix(baseCenter, currentP, effectBlend);
splat.opacity *= alphaMultiplier;
splat.scale *= scaleMultiplier;
```

Use this for:

```txt
particleized Gaussian splats
explode and reassemble
brush deformation
scanline dissolve
flow-field motion
audio-reactive splat scale/color
```

### 5.3 ParticleSpriteRenderMode

Fallback and abstract mode.

Render particle state as:

```txt
THREE.Points
instanced quads
sprites
trails
lines
```

This mode must always work even if Spark dynamic modifier integration becomes blocked.

---

## 6. POP-like Graph Runtime

The visual graph should eventually compile into GPU execution, not a CPU particle loop.

Node categories:

```txt
Source:
- SplatSource
- PointGenerator
- GridGenerator
- SphereGenerator
- ImageToPoints
- TextToPoints
- AudioInput
- PointerInput

Attribute:
- CreateAttribute
- RenameAttribute
- DeleteAttribute
- CopyAttribute
- AttributeMix
- AttributeCombine
- Remap
- Ramp
- GroupByBox
- GroupBySphere

Math:
- Add
- Subtract
- Multiply
- Divide
- Normalize
- Length
- Dot
- Cross
- Sin
- Cos
- Smoothstep
- MatrixTransform

Noise / Field:
- Noise3D
- Noise4D
- CurlNoise
- Turbulence
- Gravity
- Wind
- VortexField
- AttractorForce
- RepulsorForce
- RadialForce
- TextureField
- SDFField

Particle:
- Integrate
- Drag
- AgeLife
- KillByAge
- RespawnFromSplat
- Feedback
- CollisionPlane
- CollisionSphere

Render:
- RenderGaussian
- RenderPoints
- RenderSprites
- RenderTrails
```

Suggested node definition:

```ts
export type PopNodeDefinition = {
  type: string;
  label: string;
  category: string;
  inputs: NodePort[];
  outputs: NodePort[];
  params: ParamSchema[];
  attributesRead: string[];
  attributesWrite: string[];
  compile(ctx: CompileContext): CompiledNode;
};
```

Graph document shape:

```ts
export type GraphDocument = {
  version: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
  params?: Record<string, unknown>;
};
```

Execution plan:

```ts
export type GraphExecutionPlan = {
  statelessModifiers: CompiledModifier[];
  simulationPasses: GpuPass[];
  renderAdapters: RenderAdapter[];
  uniforms: UniformBinding[];
  resources: GpuResourceBinding[];
};
```

Separate nodes into:

```txt
Stateless nodes:
- depend on base attributes, uniforms, time, index
- can be compiled into shader modifiers

Stateful nodes:
- depend on previous frame
- require ping-pong GPU state textures
```

---

## 7. GPU Simulation Requirements

Use WebGL2 ping-pong render targets.

Core classes:

```txt
GpuContext
PingPongTarget
StateTextures
GpuPass
InitStatePass
ForcePass
IntegratePass
LifePass
DebugTextureView
```

Minimum passes:

```txt
InitStatePass:
- initialize P from P0/base center
- initialize Vel
- initialize Age/Life/Seed

ForcePass:
- gravity
- radial force
- pointer brush force
- return-to-origin spring force

IntegratePass:
- update velocity
- update position
- apply drag
- clamp dt

LifePass:
- update age
- respawn from original splat when needed
```

Basic simulation equation:

```glsl
Vel += Force / Mass * dt;
Vel *= max(0.0, 1.0 - Drag * dt);
P += Vel * dt;
```

Return-to-origin spring:

```glsl
vec3 toOrigin = P0 - P;
Force += toOrigin * springStrength;
```

Pointer brush:

```glsl
float d = distance(P, brushCenter);
float mask = smoothstep(brushRadius, brushRadius * 0.2, d);
Force += brushDirection * mask * brushStrength;
```

---

## 8. Interaction Requirements

Interactive controls:

```txt
Orbit camera
Pointer brush
Attractor / repulsor
Click explosion
Reassemble
Brush radius and strength
Pause / play / reset / step
Render mode switch
Quality switch
```

Later:

```txt
Selection box
Selection sphere
Lasso
Audio FFT uniforms
Timeline keyframes
OSC / WebSocket control
```

---

## 9. MVP Scope

The first useful demo should do this:

```txt
1. Start the web app.
2. Load a demo 3DGS asset or placeholder splat/point source.
3. Display normal 3DGS mode.
4. Switch to particle mode.
5. GPU particles move using gravity/noise/pointer force.
6. User can click "Reassemble" and particles return to original shape.
7. User can switch between Gaussian mode and Points fallback mode.
8. FPS HUD is visible.
9. Preset JSON can be saved/loaded.
```

MVP nodes:

```txt
SplatSource
PointSource
NoiseDisplace
GravityForce
PointerAttractor
Drag
Integrate
ReturnToOrigin
AgeLife
RenderGaussian
RenderPoints
```

---

## 10. Phase Plan

### Phase 0: Bootstrap

Goal:

```txt
A running Vite + React + TypeScript project with Three.js canvas, FPS HUD, tests, and clean architecture folders.
```

Tasks:

```txt
BOOT-001 Create Vite React TypeScript project
BOOT-002 Configure pnpm
BOOT-003 Configure TypeScript strict mode
BOOT-004 Configure Vitest
BOOT-005 Configure Playwright
BOOT-006 Create SceneHost with Three.js renderer/camera/scene
BOOT-007 Add OrbitControls
BOOT-008 Add FPS HUD
BOOT-009 Add AGENTS.md
BOOT-010 Add architecture placeholders
```

Acceptance:

```txt
pnpm install works
pnpm dev works
pnpm build works
pnpm test works
pnpm test:e2e works
Canvas is visible
No console errors in smoke test
```

### Phase 1: 3DGS Viewer

Goal:

```txt
Load and render a 3DGS asset in the browser.
```

Tasks:

```txt
GS-001 Install and integrate @sparkjsdev/spark
GS-002 Create SparkRenderer lifecycle wrapper
GS-003 Create SplatMeshController
GS-004 Create SplatAsset type
GS-005 Support demo URL loading
GS-006 Support drag/drop local file loading
GS-007 Add loading/error states
GS-008 Add cleanup/dispose logic
```

Acceptance:

```txt
Demo splat renders
Camera controls work
Drag/drop attempts to load supported splat files
Switching assets releases old resources
Browser smoke test passes
```

### Phase 2: BaseSplatTable and Data Mapping

Goal:

```txt
Represent 3DGS data as particle source data.
```

Tasks:

```txt
DATA-001 Create BaseSplatTable interface
DATA-002 Create attribute texture layout
DATA-003 Implement indexToUv mapping
DATA-004 Implement procedural test data generator
DATA-005 Implement SplatToParticleMapper
DATA-006 Add debug view for base textures
DATA-007 Spike Spark/PackedSplats data extraction
DATA-008 If extraction is blocked, implement independent PLY parser fallback later
```

Acceptance:

```txt
Can create base textures from procedural or parsed splat data
Index mapping unit tests pass
Debug texture view works
No animation-loop CPU particle updates
```

### Phase 3: GPU Particle Core

Goal:

```txt
GPU-simulated particles using ping-pong render targets.
```

Tasks:

```txt
GPU-001 Create GpuPass abstraction
GPU-002 Create PingPongTarget
GPU-003 Create StateTextures
GPU-004 Create InitStatePass
GPU-005 Create ForcePass
GPU-006 Create IntegratePass
GPU-007 Create LifePass
GPU-008 Create DebugTextureView
```

Acceptance:

```txt
100k particles update on GPU
Position texture changes every frame
Pause/play/reset/step work
No per-particle CPU update
```

### Phase 4: Points Fallback Render

Goal:

```txt
Render GPU state textures as particles with THREE.Points.
```

Tasks:

```txt
RENDER-001 Create RenderMode interface
RENDER-002 Create ParticleSpriteRenderMode
RENDER-003 Read state texture in vertex shader
RENDER-004 Support color and point size uniforms
RENDER-005 Add render mode switcher
```

Acceptance:

```txt
GPU particles visible as points
Particle motion follows state texture
Render mode can switch without leaking resources
```

### Phase 5: Spark Hybrid Bridge Spike

Goal:

```txt
Try to drive Spark splat rendering from GPU state textures.
```

Tasks:

```txt
BRIDGE-001 Create StateTextureBridge
BRIDGE-002 Create SparkDynoBridge abstraction
BRIDGE-003 Try external sampler2D uniform binding
BRIDGE-004 Implement effectBlend if feasible
BRIDGE-005 If blocked, document limitation and keep Points fallback working
```

Acceptance:

```txt
effectBlend slider either modifies Gaussian splats or documented fallback is active
No private Spark internals unless isolated in SparkDynoBridge
Points fallback always works
```

### Phase 6: Graph Runtime

Goal:

```txt
JSON graph compiles into an execution plan.
```

Tasks:

```txt
GRAPH-001 Create GraphDocument schema
GRAPH-002 Create NodeDefinition interface
GRAPH-003 Create NodeRegistry
GRAPH-004 Create AttributeRegistry
GRAPH-005 Create GraphCompiler
GRAPH-006 Implement cycle detection
GRAPH-007 Implement port type checking
GRAPH-008 Implement basic nodes
```

Acceptance:

```txt
Valid graph compiles
Invalid graph gives readable errors
Unit tests cover graph compiler
Graph can drive the particle passes
```

### Phase 7: Node Editor UI

Goal:

```txt
Create a visual editor for POP-like graph authoring.
```

Tasks:

```txt
EDITOR-001 Integrate Rete.js or React Flow
EDITOR-002 Node palette
EDITOR-003 Node creation/deletion/connection
EDITOR-004 Inspector panel
EDITOR-005 Graph JSON sync
EDITOR-006 Compile error display
EDITOR-007 Preset save/load
```

Acceptance:

```txt
User can create and connect nodes
Changing node params updates runtime
Preset reload gives same graph
```

---

## 11. First Milestone: What Codex Should Build First

For the first task, Codex should **not** implement the full particle system.

Build:

```txt
Vite + React + TypeScript app
Three.js SceneHost
OrbitControls
FPS HUD
Project folder structure
Core TypeScript interfaces
AGENTS.md
Vitest setup
Playwright smoke test
Placeholder panels for:
- viewport
- left node graph area
- right inspector
- bottom status bar
```

Do not yet implement:

```txt
Full 3DGS dynamic modifier
Full POP graph compiler
Full node editor
Full GPU simulation
Audio
Timeline
Trails
```

The first deliverable should be a clean shell that future tasks can safely extend.

---

## 12. Suggested AGENTS.md Content

Create this file at the repository root:

```md
# AGENTS.md

## Project

Web-based 3D Gaussian Splatting interactive POP-like particle editor.

## Required reading

Before making changes, read:

- CODEX_PROJECT_BRIEF.md
- README.md if present

## Stack

- pnpm
- Vite
- React
- TypeScript strict mode
- Three.js
- @sparkjsdev/spark
- WebGL2 ping-pong GPU simulation
- Vitest
- Playwright

## Commands

- pnpm install
- pnpm dev
- pnpm build
- pnpm test
- pnpm test:e2e

## Coding rules

- Keep TypeScript strict.
- Do not update particles on the CPU per frame.
- Encapsulate Spark integration behind adapters.
- Do not depend on undocumented private Spark internals unless isolated in one adapter with comments.
- All GPU resources must expose dispose/cleanup.
- Every major feature needs either a unit test or browser smoke test.
- Prefer small vertical slices over large unverified rewrites.
- Keep demo assets small.
- Add TODO comments only when they are actionable and tied to a future phase.

## Architecture rules

- Scene code goes in src/scene.
- POP graph and particle simulation code goes in src/pop.
- UI/editor code goes in src/editor.
- Interaction input code goes in src/interaction.
- Diagnostics code goes in src/diagnostics.
- Asset loading/caching code goes in src/assets.

## Acceptance rule

A task is not complete unless:

- pnpm build passes
- pnpm test passes
- related smoke test passes or is added
- no obvious GPU/resource leak is introduced
- README or docs are updated when behavior changes
```

---

## 13. Initial Codex Prompt

Use this as the first prompt to Codex.

```txt
You are starting a new repository for a Web-based 3D Gaussian Splatting interactive POP-like particle editor.

Before coding, read CODEX_PROJECT_BRIEF.md carefully. Treat it as the product and architecture source of truth.

Your first task is NOT to implement the entire 3DGS particle system. Your first task is to create a clean, extensible project foundation that later tasks can build on.

Project goal:
Build a browser-based system that can load/render 3D Gaussian Splatting assets, convert splats into GPU-simulated particle attributes, and provide a TouchDesigner POP-inspired interaction/node workflow. The long-term architecture is:
3DGS asset → BaseSplatTable → GPU state textures → POP-like graph execution plan → Gaussian/Hybrid/Points render modes → interactive Web editor.

Use this stack:
- pnpm
- Vite
- React
- TypeScript strict mode
- Three.js
- Vitest
- Playwright
- Zustand for app/runtime state if state management is needed

Do not integrate @sparkjsdev/spark yet unless it is trivial and isolated. In this first task, create the app shell, Three.js runtime, architecture folders, interfaces, tests, and project rules.

Implement the following:

1. Project setup
- Create a Vite React TypeScript app.
- Configure TypeScript strict mode.
- Configure pnpm scripts:
  - pnpm dev
  - pnpm build
  - pnpm test
  - pnpm test:e2e
- Configure Vitest.
- Configure Playwright.

2. App layout
- Create a basic editor-style layout:
  - center viewport
  - left placeholder node graph panel
  - right placeholder inspector panel
  - bottom status/performance bar
- Keep the UI minimal and functional.

3. Three.js runtime
- Implement src/scene/SceneHost.tsx.
- Create a Three.js WebGLRenderer, Scene, PerspectiveCamera, and animation loop.
- Add OrbitControls.
- Render a simple placeholder object or grid so the viewport is visibly working.
- Handle resize.
- Cleanly dispose renderer, controls, geometries, materials, and animation frame on unmount.

4. Diagnostics
- Implement an FPS HUD or bottom status readout.
- It should update during animation.
- Keep it lightweight.

5. Architecture placeholders
Create the planned folder structure and core placeholder interfaces:

- src/scene/renderModes/RenderMode.ts
- src/pop/bridge/BaseSplatTable.ts
- src/pop/attributes/AttributeRegistry.ts
- src/pop/graph/GraphDocument.ts
- src/pop/graph/NodeRegistry.ts
- src/pop/graph/GraphCompiler.ts
- src/pop/gpu/GpuPass.ts
- src/pop/gpu/PingPongTarget.ts
- src/interaction/PointerBrush.ts
- src/assets/UploadManager.ts
- src/diagnostics/PerfHud.tsx

These files should compile and contain small, well-typed interfaces/classes where appropriate. Do not overbuild them.

6. AGENTS.md
Create AGENTS.md in the repository root with:
- project purpose
- required reading
- stack
- commands
- coding rules
- architecture rules
- acceptance rule

7. Tests
- Add at least one Vitest unit test for a pure utility or interface helper.
- Add a Playwright smoke test that:
  - opens the app
  - verifies the viewport canvas exists
  - verifies the editor layout panels exist
  - fails on console errors if practical

8. Documentation
- Create or update README.md with:
  - project purpose
  - install/run/test commands
  - current milestone
  - next planned milestones

Important constraints:
- Do not implement CPU-side per-particle animation loops.
- Do not implement the full POP graph yet.
- Do not implement a full custom 3DGS renderer.
- Keep Spark-related code out of this first milestone unless isolated as a future adapter placeholder.
- Prefer clear interfaces and small vertical slices.
- All code must pass build and tests.

Acceptance criteria:
- pnpm install works.
- pnpm dev starts the app.
- pnpm build passes.
- pnpm test passes.
- pnpm test:e2e passes.
- The browser shows the editor shell with a working Three.js viewport.
- No obvious resource leaks in SceneHost cleanup.
- The project structure matches CODEX_PROJECT_BRIEF.md.
```

---

## 14. Follow-up Codex Prompts

After the first task passes, use these in order.

### Prompt A: Integrate Spark 3DGS Viewer

```txt
Read CODEX_PROJECT_BRIEF.md and the existing codebase.

Implement Phase 1: basic 3DGS rendering.

Use @sparkjsdev/spark behind an adapter layer. Do not let Spark-specific details leak across the app.

Implement:
- src/scene/spark/createSparkRenderer.ts
- src/scene/spark/SplatAsset.ts
- src/scene/spark/SplatLoader.ts
- src/scene/spark/SplatMeshController.ts
- a simple UI path to load a demo splat URL
- drag-and-drop local splat file loading if supported by the adapter
- loading/error UI states
- cleanup/dispose logic

Acceptance:
- A demo splat can render in the existing Three.js viewport.
- Camera controls still work.
- Asset switching does not leak old resources.
- Build/test/e2e pass.
- README documents supported asset path and current limitations.
```

### Prompt B: GPU Particle Core

```txt
Read CODEX_PROJECT_BRIEF.md and the current code.

Implement Phase 3: WebGL2 GPU ping-pong particle core.

Create:
- GpuPass
- PingPongTarget
- StateTextures
- InitStatePass
- ForcePass
- IntegratePass
- DebugTextureView

Use fullscreen quad shader passes and Three.js WebGLRenderTarget. Do not update particle positions on the CPU per frame.

Add a demo mode with 100k particles initialized from a procedural shape and updated by gravity plus a return-to-origin spring.

Acceptance:
- Particles are simulated on GPU.
- State textures ping-pong correctly.
- Pause/play/reset works.
- Debug texture view is available.
- Build/test/e2e pass.
```

### Prompt C: Points Render Fallback

```txt
Read CODEX_PROJECT_BRIEF.md and the current code.

Implement ParticleSpriteRenderMode as the guaranteed fallback render path.

It should render particle positions from GPU state textures using a vertex shader, without CPU readback.

Acceptance:
- GPU particle state is visible as points.
- Point size/color uniforms work.
- Render mode switching works.
- Build/test/e2e pass.
```

### Prompt D: Hybrid Spark Bridge Spike

```txt
Read CODEX_PROJECT_BRIEF.md and the current code.

Create a spike for Spark dynamic splat modification from GPU particle state textures.

Goal:
- Keep normal Spark Gaussian rendering.
- Create a bridge that exposes particle state textures to a Spark/Dyno modifier if feasible.
- Implement an effectBlend slider:
  - 0 = original splat positions
  - 1 = simulated particle positions

If external sampler2D binding or dynamic splat modification is blocked, document the blocker clearly and keep ParticleSpriteRenderMode as the working fallback.

Acceptance:
- Either HybridSplatRenderMode works or the limitation is documented.
- Fallback points mode remains stable.
- No Spark private internals are used outside SparkDynoBridge.
- Build/test/e2e pass.
```

---

## 15. Risk Register

### Risk: Dynamic Spark modifier cannot read external particle state textures

Mitigation:

```txt
Keep SparkDynoBridge isolated.
Build PointSpriteBridge fallback first.
Document the exact blocker.
Do not block the whole product on this integration.
```

### Risk: GPU memory usage becomes too high

Mitigation:

```txt
Add particle budget presets:
- 50k
- 100k
- 250k
- 500k
- 1M experimental

Use RGBA16F fallback where possible.
Support reduced simulation resolution.
Disable trails/bloom on mobile.
```

### Risk: POP graph scope explodes

Mitigation:

```txt
Build graph runtime before visual editor.
Start with 10 MVP nodes only.
Every node must have a demo or test.
Use JSON graph presets before node UI.
```

### Risk: Transparent sorting artifacts in dynamic Gaussian mode

Mitigation:

```txt
Keep particle index stable.
Avoid random per-frame reshuffling.
Use Points mode for extreme explosions.
Provide quality/performance controls.
```

---

## 16. Definition of Done for Every Task

A Codex task is not done unless:

```txt
1. pnpm build passes.
2. pnpm test passes.
3. pnpm test:e2e passes if e2e is present.
4. TypeScript strict mode has no errors.
5. New public interfaces are documented.
6. Any GPU resource has cleanup/dispose.
7. Any known limitation is written in README or docs.
8. The change is a small vertical slice, not a huge unreviewable rewrite.
```

---

## 17. Immediate Next Step

Start with this:

```txt
Create the project foundation.
Do not integrate full 3DGS or particles yet.
Make the architecture compile.
Make the viewport run.
Make the tests pass.
```

Once this passes, move to:

```txt
Phase 1: Spark 3DGS viewer.
Phase 3: GPU particle core.
Phase 4: Points fallback render.
Phase 5: Hybrid Spark bridge spike.
```
