import * as THREE from 'three';
import { createCameraControls } from '@/scene/cameraControls';
import type { NavigationSettings } from '@/scene/cameraControls';
import { createPlaceholderScene } from '@/scene/createPlaceholderScene';
import { disposeThreeObject } from '@/scene/disposeThreeObject';
import { SparkSceneLayer } from '@/scene/spark/SparkSceneLayer';
import type { SplatAsset } from '@/scene/spark/SplatAsset';
import type { SparkLoadResult, SparkViewerQuality } from '@/scene/spark/sparkTypes';
import {
  ParticleSimulationController,
  type ParticleSimulationSettings,
  type ParticleSimulationStatus,
} from '@/pop/gpu/ParticleSimulationController';
import { createProceduralParticleSource } from '@/pop/gpu/createProceduralParticleSource';
import {
  createPopLabParticleSource,
  type PopLabSourceType,
} from '@/pop/gpu/createProceduralParticleSource';
import {
  SplatToParticleMapper,
  type ParticleBounds,
  type ParticleSourceData,
} from '@/pop/bridge/SplatToParticleMapper';
import { loadSplatTableFromAsset } from '@/pop/bridge/SplatTableLoader';
import { ParticleDebugRenderMode } from '@/scene/renderModes/ParticleDebugRenderMode';
import {
  ParticleSpriteRenderMode,
  type ParticleSpriteRenderSettings,
} from '@/scene/renderModes/ParticleSpriteRenderMode';
import {
  HybridSplatRenderMode,
  type HybridSplatRenderSettings,
} from '@/scene/renderModes/HybridSplatRenderMode';
import type { RenderModeId } from '@/scene/renderModes/RenderMode';
import type { HybridBridgeStatus } from '@/scene/spark/SparkHybridBridge';
import {
  isSceneObjectVisible,
  type ModelTransformState,
  type SceneCollectionObjectId,
  type SceneCollectionState,
} from '@/scene/sceneControls';
import {
  ViewportTransformGizmo,
  applyModelTransform as applyTransformToObject,
  type ViewportTransformUpdate,
} from '@/scene/ViewportTransformGizmo';
import type { ViewportEditorState } from '@/interaction/ViewportGizmoState';
import type { RenderDomainState } from '@/scene/renderDomains';

type FrameStats = {
  fps: number;
  frameTimeMs: number;
};

type CreateThreeRuntimeOptions = {
  host: HTMLElement;
  onFrame?: (stats: FrameStats) => void;
  onSimulationStatus?: (status: ParticleSimulationStatus) => void;
  onParticleSourceStatus?: (status: ParticleRuntimeSourceStatus) => void;
  onHybridStatus?: (status: HybridBridgeStatus) => void;
  onViewportTransformUpdate?: (update: ViewportTransformUpdate) => void;
};

export type ThreeRuntime = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  loadSplatAsset: (asset: SplatAsset) => Promise<SparkLoadResult>;
  clearSplatAsset: () => void;
  applyQuality: (quality: SparkViewerQuality) => void;
  setNavigationSettings: (settings: Partial<NavigationSettings>) => void;
  resetCamera: () => void;
  setParticleSimulationSettings: (settings: Partial<ParticleSimulationSettings>) => void;
  setParticleRenderSettings: (settings: Partial<ParticleSpriteRenderSettings>) => void;
  setModelTransform: (transform: ModelTransformState) => void;
  setSceneCollection: (collection: SceneCollectionState) => void;
  setViewportEditorState: (state: ViewportEditorState) => void;
  setRenderDomains: (state: RenderDomainState) => void;
  setHybridRenderSettings: (settings: Partial<HybridSplatRenderSettings>) => void;
  setRenderMode: (mode: RenderModeId) => void;
  useSplatAssetAsParticleSource: (asset: SplatAsset, maxParticles: number) => Promise<void>;
  resetParticleSourceToProcedural: () => void;
  setPopLabParticleSource: (sourceType: PopLabSourceType, particleCount: number) => void;
  resetParticleSimulation: () => void;
  stepParticleSimulation: (deltaTime?: number) => void;
  dispose: () => void;
};

const DEFAULT_DEBUG_PARTICLE_COUNT = 12_000;

export type ParticleRuntimeSourceStatus = {
  readonly sourceType: 'procedural' | 'parsed-ply' | 'unsupported';
  readonly status: 'ready' | 'loading' | 'unsupported' | 'error';
  readonly splatCount: number | null;
  readonly particleCount: number;
  readonly mappingMode: 'full' | 'sampled';
  readonly sourceBounds: ParticleBounds | null;
  readonly particleBounds: ParticleBounds | null;
  readonly message: string;
};

export function createThreeRuntime({
  host,
  onFrame,
  onSimulationStatus,
  onParticleSourceStatus,
  onHybridStatus,
  onViewportTransformUpdate,
}: CreateThreeRuntimeOptions): ThreeRuntime {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
  let quality: SparkViewerQuality = {
    preset: 'medium',
    pixelRatio: 1,
    renderScale: 1,
    showGrid: true,
    showPlaceholder: true,
  };
  renderer.setPixelRatio(Math.min(window.devicePixelRatio * quality.pixelRatio, 2));
  renderer.setClearColor(0x000000, 1);
  renderer.domElement.dataset.testid = 'viewport-canvas';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(4, 3, 5);

  const controls = createCameraControls(camera, renderer.domElement);
  const modelRoot = new THREE.Group();
  modelRoot.name = 'ModelTransformRoot';
  scene.add(modelRoot);
  const viewportGizmo = new ViewportTransformGizmo({
    camera,
    renderer,
    scene,
    controls,
    modelTarget: modelRoot,
    onTransformUpdate: onViewportTransformUpdate,
  });
  const placeholder = createPlaceholderScene();
  scene.add(placeholder);
  const sparkLayer = new SparkSceneLayer({ renderer, scene: modelRoot, placeholder });
  let currentRenderMode: RenderModeId = 'gaussian';
  let particleSettings: Partial<ParticleSpriteRenderSettings> = {};
  let simulationSettings: Partial<ParticleSimulationSettings> = {};
  let sceneCollection: SceneCollectionState | null = null;
  let renderDomains: RenderDomainState | null = null;
  let hasSplatAsset = false;
  let particleSimulation = new ParticleSimulationController(
    renderer,
    createProceduralParticleSource(DEFAULT_DEBUG_PARTICLE_COUNT),
  );
  let particleSprites = new ParticleSpriteRenderMode(particleSimulation, particleSettings);
  let particleDebug = new ParticleDebugRenderMode(particleSimulation);
  const hybridRenderMode = new HybridSplatRenderMode();
  hybridRenderMode.setParticleSimulation(particleSimulation);

  let animationFrame = 0;
  let lastTime = performance.now();
  let frameCount = 0;
  let fpsWindowStart = lastTime;
  let latestFps = 0;
  let lastSimulationStatusTime = 0;

  const resize = () => {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio * quality.pixelRatio, 2));
    renderer.setSize(
      Math.max(Math.floor(width * quality.renderScale), 1),
      Math.max(Math.floor(height * quality.renderScale), 1),
      false,
    );
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  const animate = (time: number) => {
    const frameTimeMs = time - lastTime;
    lastTime = time;
    frameCount += 1;

    if (time - fpsWindowStart >= 500) {
      latestFps = (frameCount * 1000) / (time - fpsWindowStart);
      frameCount = 0;
      fpsWindowStart = time;
    }

    particleSimulation.update(frameTimeMs / 1000);
    particleSprites.updateTextures();
    particleDebug.updateTextures();
    controls.update(frameTimeMs / 1000);
    applyCssViewportBackground(host, renderer, scene);
    renderer.render(scene, camera);
    onFrame?.({
      fps: latestFps,
      frameTimeMs,
    });

    if (time - lastSimulationStatusTime > 250) {
      emitSimulationStatus();
      lastSimulationStatusTime = time;
    }

    animationFrame = window.requestAnimationFrame(animate);
  };

  animationFrame = window.requestAnimationFrame(animate);

  return {
    renderer,
    scene,
    camera,
    loadSplatAsset: async (asset) => {
      const result = await sparkLayer.loadAsset(asset);
      hasSplatAsset = true;
      applySceneVisibility();
      return result;
    },
    clearSplatAsset: () => {
      hasSplatAsset = false;
      sparkLayer.clearAsset();
      applySceneVisibility();
    },
    applyQuality: (nextQuality) => {
      quality = nextQuality;
      sparkLayer.applyQuality(nextQuality);
      applySceneVisibility();
      resize();
    },
    setNavigationSettings: (settings) => {
      controls.setNavigationSettings(settings);
    },
    resetCamera: () => {
      controls.resetCamera();
    },
    setParticleSimulationSettings: (settings) => {
      simulationSettings = {
        ...simulationSettings,
        ...settings,
      };
      particleSimulation.setSettings(settings);
    },
    setParticleRenderSettings: (settings) => {
      particleSettings = {
        ...particleSettings,
        ...settings,
      };
      particleSprites.setSettings(settings);
      particleDebug.setSettings(settings);
    },
    setModelTransform: (transform) => {
      applyModelTransform(modelRoot, transform);
      viewportGizmo.setModelTransform(transform);
    },
    setSceneCollection: (collection) => {
      sceneCollection = collection;
      viewportGizmo.setSceneCollection(collection);
      applySceneVisibility();
    },
    setViewportEditorState: (state) => {
      viewportGizmo.setViewportEditor(state);
    },
    setRenderDomains: (state) => {
      renderDomains = state;
      viewportGizmo.setRenderDomains(state);
      particleSprites.setRenderDomains(state);
    },
    setHybridRenderSettings: (settings) => {
      hybridRenderMode.setSettings(settings);
      emitHybridStatus();
    },
    setRenderMode: (mode) => {
      currentRenderMode = mode;
      if (mode === 'hybrid') {
        hybridRenderMode.mount({ canvas: renderer.domElement });
      }
      applySceneVisibility();
      emitHybridStatus();
    },
    useSplatAssetAsParticleSource: async (asset, maxParticles) => {
      onParticleSourceStatus?.({
        sourceType: 'unsupported',
        status: 'loading',
        splatCount: null,
        particleCount: particleSimulation.particleCount,
        mappingMode: 'full',
        sourceBounds: particleSimulation.sourceBounds,
        particleBounds: particleSimulation.sourceBounds,
        message: `Loading ${asset.name} as particle source...`,
      });

      const result = await loadSplatTableFromAsset(asset, maxParticles);

      if (result.status !== 'ready') {
        onParticleSourceStatus?.({
          sourceType: 'unsupported',
          status: result.status,
          splatCount: null,
          particleCount: particleSimulation.particleCount,
          mappingMode: 'full',
          sourceBounds: particleSimulation.sourceBounds,
          particleBounds: particleSimulation.sourceBounds,
          message: result.message,
        });
        return;
      }

      const particleSource = new SplatToParticleMapper().map(result.table, { maxParticles });
      replaceParticleSimulation(particleSource);
      onParticleSourceStatus?.({
        sourceType: result.sourceType,
        status: 'ready',
        splatCount: result.table.count,
        particleCount: particleSource.particleCount,
        mappingMode: particleSource.mappingMode,
        sourceBounds: particleSource.bounds,
        particleBounds: particleSource.bounds,
        message: result.message,
      });
    },
    resetParticleSourceToProcedural: () => {
      const particleSource = createProceduralParticleSource(DEFAULT_DEBUG_PARTICLE_COUNT);
      replaceParticleSimulation(particleSource);
      onParticleSourceStatus?.({
        sourceType: 'procedural',
        status: 'ready',
        splatCount: null,
        particleCount: particleSource.particleCount,
        mappingMode: particleSource.mappingMode,
        sourceBounds: particleSource.bounds,
        particleBounds: particleSource.bounds,
        message: 'Using procedural fallback particle source.',
      });
    },
    setPopLabParticleSource: (sourceType, particleCount) => {
      const particleSource = createPopLabParticleSource({
        type: sourceType,
        count: Math.max(1_000, Math.min(Math.floor(particleCount), 300_000)),
      });
      replaceParticleSimulation(particleSource);
      onParticleSourceStatus?.({
        sourceType: 'procedural',
        status: 'ready',
        splatCount: null,
        particleCount: particleSource.particleCount,
        mappingMode: particleSource.mappingMode,
        sourceBounds: particleSource.bounds,
        particleBounds: particleSource.bounds,
        message: `POP Lab source: ${sourceType}.`,
      });
    },
    resetParticleSimulation: () => {
      particleSimulation.reset();
      particleSprites.updateTextures();
      particleDebug.updateTextures();
      emitSimulationStatus();
    },
    stepParticleSimulation: (deltaTime = 1 / 60) => {
      particleSimulation.step(deltaTime);
      particleSprites.updateTextures();
      particleDebug.updateTextures();
      emitSimulationStatus();
    },
    dispose: () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      controls.dispose();
      viewportGizmo.dispose();
      sparkLayer.dispose();
      syncParticleModeSceneObject(modelRoot, particleSprites.points, false);
      particleSprites.dispose();
      syncParticleModeSceneObject(modelRoot, particleDebug.points, false);
      particleDebug.dispose();
      particleSimulation.dispose();
      hybridRenderMode.dispose();
      disposeThreeObject(placeholder);
      scene.remove(placeholder);
      scene.remove(modelRoot);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };

  function syncParticleModeSceneObject(root: THREE.Object3D, object: THREE.Object3D, shouldMount: boolean) {
    if (shouldMount && object.parent !== root) {
      root.add(object);
      object.visible = true;
      return;
    }

    if (!shouldMount && object.parent === root) {
      root.remove(object);
    }

    object.visible = shouldMount;
  }

  function replaceParticleSimulation(source: ParticleSourceData) {
    syncParticleModeSceneObject(modelRoot, particleSprites.points, false);
    syncParticleModeSceneObject(modelRoot, particleDebug.points, false);
    particleSprites.dispose();
    particleDebug.dispose();
    particleSimulation.dispose();

    particleSimulation = new ParticleSimulationController(renderer, source);
    particleSimulation.setSettings(simulationSettings);
    hybridRenderMode.setParticleSimulation(particleSimulation);
    particleSprites = new ParticleSpriteRenderMode(particleSimulation, particleSettings);
    if (renderDomains) {
      particleSprites.setRenderDomains(renderDomains);
    }
    particleDebug = new ParticleDebugRenderMode(particleSimulation);
    particleDebug.setSettings(particleSettings);
    particleSprites.updateTextures();
    particleDebug.updateTextures();
    emitSimulationStatus();
    emitHybridStatus();
    applySceneVisibility();
  }

  function applySceneVisibility() {
    const showSparkForScan =
      currentRenderMode === 'particle' &&
      particleSettings.scanEnabled === true &&
      (particleSettings.scanProgress ?? 1) < 0.72;
    sparkLayer.setVisible(
      (currentRenderMode === 'gaussian' ||
        currentRenderMode === 'hybrid' ||
        showSparkForScan) &&
        collectionVisible('spark-splat'),
    );
    syncParticleModeSceneObject(
      modelRoot,
      particleSprites.points,
      currentRenderMode === 'particle' && collectionVisible('particle-cloud'),
    );
    syncParticleModeSceneObject(
      modelRoot,
      particleDebug.points,
      currentRenderMode === 'debug' && collectionVisible('particle-cloud'),
    );

    const gridVisible = collectionVisible('grid') && quality.showGrid;
    const placeholderVisible = collectionVisible('placeholder') && quality.showPlaceholder && !hasSplatAsset;
    const grid = placeholder.getObjectByName('Phase0PlaceholderGrid');
    const axes = placeholder.getObjectByName('Phase0PlaceholderAxes');
    const cube = placeholder.getObjectByName('Phase0PlaceholderCube');
    const sphere = placeholder.getObjectByName('Phase0PlaceholderSphere');

    placeholder.visible = gridVisible || placeholderVisible;

    if (grid) {
      grid.visible = gridVisible;
    }

    if (axes) {
      axes.visible = placeholderVisible;
    }

    if (cube) {
      cube.visible = placeholderVisible;
    }

    if (sphere) {
      sphere.visible = placeholderVisible;
    }
  }

  function collectionVisible(id: SceneCollectionObjectId) {
    return sceneCollection ? isSceneObjectVisible(sceneCollection, id) : true;
  }

  function applyModelTransform(target: THREE.Object3D, transform: ModelTransformState) {
    applyTransformToObject(target, transform);
    target.updateMatrixWorld();
  }

  function emitSimulationStatus() {
    onSimulationStatus?.(particleSimulation.getStatus());
  }

  function emitHybridStatus() {
    onHybridStatus?.(hybridRenderMode.getStatus());
  }
}

function applyCssViewportBackground(
  host: HTMLElement,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
) {
  const color = readCssColor(host) ?? readCssColor(document.documentElement);

  if (!color) {
    return;
  }

  renderer.setClearColor(color, 1);
  scene.background = color;
}

function readCssColor(element: HTMLElement) {
  const value = getComputedStyle(element).getPropertyValue('--app-bg').trim();
  const color = new THREE.Color();

  if (!value) {
    return null;
  }

  try {
    color.setStyle(value);
    return color;
  } catch {
    return null;
  }
}
