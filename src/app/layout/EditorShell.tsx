import { type CSSProperties, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { PerfHud } from '@/diagnostics/PerfHud';
import { NodeGraphEditor } from '@/editor/nodeGraph';
import { SceneHost } from '@/scene/SceneHost';
import { useAppStore } from '@/app/store/useAppStore';
import {
  createDemoSplatAsset,
  createTestPlySplatAsset,
  createLocalSplatAsset,
  TEST_PLY_SPLAT_URL,
} from '@/scene/spark/SplatAsset';
import { SPARK_SUPPORTED_EXTENSIONS } from '@/scene/spark/sparkTypes';
import { createUnsupportedSparkExtractorResult } from '@/pop/bridge/SparkSplatDataExtractor';
import { textureSizeForParticleCount } from '@/pop/bridge/SplatToParticleMapper';
import {
  createParticleStateTextureLayout,
  estimateParticleStateMemoryBytes,
  formatMemorySize,
} from '@/pop/gpu/StateTextures';
import { createDefaultNodeRegistry } from '@/pop/graph/NodeRegistry';
import {
  builtinGraphPresets,
  flowParticlePreviewGraph,
  loadedSplatParticleGraph,
  modelParticlePreviewGraph,
  proceduralParticleGraph,
} from '@/pop/graph/presets/defaultGraphs';
import type { GraphDocument, GraphParamValue } from '@/pop/graph/GraphDocument';
import {
  createGraphPresetFromDocument,
  graphPresetMetadata,
  type GraphPreset,
} from '@/pop/graph/presets/GraphPreset';
import {
  parseGraphPreset,
  serializeGraphPreset,
} from '@/pop/graph/presets/GraphPresetSerializer';
import {
  clearProjectSnapshot,
  createProjectSnapshot,
  loadProjectSnapshot,
  saveProjectSnapshot,
} from '@/app/persistence/projectPersistence';
import type { Vec3State } from '@/scene/sceneControls';
import type { ForceFieldType } from '@/interaction/ViewportGizmoState';
import {
  createBackToGsRenderSettings,
  createConvertToParticlesRenderSettings,
} from '@/scene/transitions/GsParticleTransitionController';
import type { ParticleBounds } from '@/pop/bridge/SplatToParticleMapper';
import {
  DEFAULT_LOCALE,
  localeNames,
  translate,
  type Locale,
  type MessageKey,
} from '@/app/i18n/locales';
import {
  DEFAULT_UI_BACKGROUND,
  createDefaultUiPreferences,
  loadUiPreferences,
  normalizeHexColor,
  saveUiPreferences,
  type UiPreferences,
} from '@/app/preferences/uiPreferences';
import {
  loadWorkspaceLayout,
  resetWorkspaceLayout,
  saveWorkspaceLayout,
  type WorkspaceLayoutState,
  type WorkspacePanelId,
} from '@/app/layout/workspaceLayout';
import {
  createDefaultPreset,
  createScenePreset,
  deleteScenePreset,
  loadScenePresets,
  parseScenePresetJson,
  saveScenePresets,
  serializeScenePreset,
  upsertScenePreset,
  type ScenePreset,
  type ScenePresetType,
} from '@/editor/presets/ScenePreset';

const PARTICLE_MAX_CAP = 300_000;

export function EditorShell() {
  const currentPhase = useAppStore((state) => state.currentPhase);
  const activeRenderMode = useAppStore((state) => state.activeRenderMode);
  const isPlaying = useAppStore((state) => state.isPlaying);
  const selectedNodeId = useAppStore((state) => state.selectedNodeId);
  const currentSplatAsset = useAppStore((state) => state.currentSplatAsset);
  const currentSplatCount = useAppStore((state) => state.currentSplatCount);
  const viewerQuality = useAppStore((state) => state.viewerQuality);
  const navigation = useAppStore((state) => state.navigation);
  const gpuSimulation = useAppStore((state) => state.gpuSimulation);
  const popLab = useAppStore((state) => state.popLab);
  const particleRenderSettings = useAppStore((state) => state.particleRenderSettings);
  const particleSource = useAppStore((state) => state.particleSource);
  const gsParticleTransition = useAppStore((state) => state.gsParticleTransition);
  const modelTransform = useAppStore((state) => state.modelTransform);
  const sceneCollection = useAppStore((state) => state.sceneCollection);
  const viewportEditor = useAppStore((state) => state.viewportEditor);
  const hybridBridge = useAppStore((state) => state.hybridBridge);
  const popGraph = useAppStore((state) => state.popGraph);
  const currentGraphDocument = useAppStore((state) => state.currentGraphDocument);
  const lastPresetMetadata = useAppStore((state) => state.lastPresetMetadata);
  const setActiveRenderMode = useAppStore((state) => state.setActiveRenderMode);
  const setSplatAsset = useAppStore((state) => state.setSplatAsset);
  const setViewerQuality = useAppStore((state) => state.setViewerQuality);
  const applyQualityPreset = useAppStore((state) => state.applyQualityPreset);
  const setNavigation = useAppStore((state) => state.setNavigation);
  const requestCameraReset = useAppStore((state) => state.requestCameraReset);
  const setSelectedNodeId = useAppStore((state) => state.setSelectedNodeId);
  const setGpuSimulationPlaying = useAppStore((state) => state.setGpuSimulationPlaying);
  const requestGpuSimulationReset = useAppStore((state) => state.requestGpuSimulationReset);
  const requestGpuSimulationStep = useAppStore((state) => state.requestGpuSimulationStep);
  const setGpuSimulationForces = useAppStore((state) => state.setGpuSimulationForces);
  const setGpuSimulationDrag = useAppStore((state) => state.setGpuSimulationDrag);
  const setGpuSimulationMotionMode = useAppStore((state) => state.setGpuSimulationMotionMode);
  const setPopLabSettings = useAppStore((state) => state.setPopLabSettings);
  const requestApplyPopLab = useAppStore((state) => state.requestApplyPopLab);
  const setParticleRenderSettings = useAppStore((state) => state.setParticleRenderSettings);
  const setGsParticleTransition = useAppStore((state) => state.setGsParticleTransition);
  const startGsToParticleTransition = useAppStore((state) => state.startGsToParticleTransition);
  const startParticleToGsTransition = useAppStore((state) => state.startParticleToGsTransition);
  const updateGsParticleTransitionProgress = useAppStore((state) => state.updateGsParticleTransitionProgress);
  const finishGsParticleTransition = useAppStore((state) => state.finishGsParticleTransition);
  const setModelTransform = useAppStore((state) => state.setModelTransform);
  const updateModelTransformVector = useAppStore((state) => state.updateModelTransformVector);
  const setModelUniformScale = useAppStore((state) => state.setModelUniformScale);
  const resetModelTransform = useAppStore((state) => state.resetModelTransform);
  const setSceneCollection = useAppStore((state) => state.setSceneCollection);
  const selectSceneObject = useAppStore((state) => state.selectSceneObject);
  const setSceneObjectVisible = useAppStore((state) => state.setSceneObjectVisible);
  const setTransformMode = useAppStore((state) => state.setTransformMode);
  const toggleTransformMode = useAppStore((state) => state.toggleTransformMode);
  const toggleForceHelperVisible = useAppStore((state) => state.toggleForceHelperVisible);
  const setForceHelperVisible = useAppStore((state) => state.setForceHelperVisible);
  const setForceField = useAppStore((state) => state.setForceField);
  const setForceFieldType = useAppStore((state) => state.setForceFieldType);
  const updateForceFieldTransformVector = useAppStore((state) => state.updateForceFieldTransformVector);
  const setViewportEditorState = useAppStore((state) => state.setViewportEditorState);
  const requestUseLoadedSplatAsParticles = useAppStore((state) => state.requestUseLoadedSplatAsParticles);
  const requestResetParticlesToProcedural = useAppStore((state) => state.requestResetParticlesToProcedural);
  const setParticleSourceMaxParticles = useAppStore((state) => state.setParticleSourceMaxParticles);
  const setHybridBridgeSettings = useAppStore((state) => state.setHybridBridgeSettings);
  const setPopGraphRuntimeStatus = useAppStore((state) => state.setPopGraphRuntimeStatus);
  const setCurrentGraphDocument = useAppStore((state) => state.setCurrentGraphDocument);
  const setLastPresetMetadata = useAppStore((state) => state.setLastPresetMetadata);
  const updateGraphNodeParams = useAppStore((state) => state.updateGraphNodeParams);
  const compileGraph = useAppStore((state) => state.compileGraph);
  const applyGraphPlan = useAppStore((state) => state.applyGraphPlan);
  const [presetStatus, setPresetStatus] = useState('No preset imported or exported yet.');
  const [persistenceStatus, setPersistenceStatus] = useState('Autosave waiting for changes.');
  const [demoStatus, setDemoStatus] = useState('Test PLY demo is ready when /demo-splats/test-scene.ply exists.');
  const [flowTimeSeconds, setFlowTimeSeconds] = useState(0);
  const [scanDuration, setScanDuration] = useState(1.6);
  const [explodeDuration, setExplodeDuration] = useState(1.2);
  const [uiPreferences, setUiPreferences] = useState<UiPreferences>(() =>
    typeof localStorage === 'undefined' ? createDefaultUiPreferences() : loadUiPreferences(),
  );
  const [workspaceLayout, setWorkspaceLayout] = useState<WorkspaceLayoutState>(() =>
    typeof localStorage === 'undefined' ? resetWorkspaceLayout() : loadWorkspaceLayout(),
  );
  const [scenePresets, setScenePresets] = useState<readonly ScenePreset[]>(() =>
    typeof localStorage === 'undefined' ? [] : loadScenePresets(),
  );
  const [activeScenePresetId, setActiveScenePresetId] = useState('');
  const [scenePresetName, setScenePresetName] = useState('Full Scene Preset');
  const [scenePresetType, setScenePresetType] = useState<ScenePresetType>('full');
  const [scenePresetStatus, setScenePresetStatus] = useState('Preset panel is ready.');
  const scenePresetImportInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const lastAutosavePayloadRef = useRef('');
  const scanAnimationRef = useRef(0);
  const explodeAnimationRef = useRef(0);
  const plannedParticleCount = Math.min(currentSplatCount ?? 0, particleSource.maxParticles);
  const plannedTextureSize = textureSizeForParticleCount(plannedParticleCount);
  const plannedStateLayout = createParticleStateTextureLayout(plannedParticleCount, plannedTextureSize);
  const plannedMemory = formatMemorySize(estimateParticleStateMemoryBytes(plannedStateLayout));
  const plannedMappingMode = currentSplatCount && currentSplatCount > particleSource.maxParticles ? 'sampled' : 'full';
  const sparkExtraction = createUnsupportedSparkExtractorResult(
    currentSplatAsset
      ? 'Spark viewer is loaded through an isolated scene adapter; app UI does not receive a public SplatMesh handle. Use future parser fallback or explicit extractor handoff.'
      : 'No splat asset selected yet.',
  );
  const nodeRegistry = createDefaultNodeRegistry();
  const selectedGraphNode = currentGraphDocument.nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedNodeDefinition = selectedGraphNode ? nodeRegistry.get(selectedGraphNode.type) : undefined;
  const locale = uiPreferences.locale;
  const t = (key: MessageKey) => translate(locale, key);

  useEffect(() => {
    const colors = createUiColorVars(uiPreferences.backgroundColor);
    saveUiPreferences(uiPreferences);
    for (const [key, value] of Object.entries(colors)) {
      document.documentElement.style.setProperty(key, value);
    }
    document.documentElement.lang = uiPreferences.locale === 'zh' ? 'zh-CN' : 'en';
  }, [uiPreferences]);

  useEffect(() => {
    saveWorkspaceLayout(workspaceLayout);
  }, [workspaceLayout]);

  useEffect(() => {
    saveScenePresets(scenePresets);
  }, [scenePresets]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        event.preventDefault();
        setTransformMode('none');
        return;
      }

      if (!event.shiftKey) {
        return;
      }

      if (event.code === 'KeyP') {
        event.preventDefault();
        toggleTransformMode('translate');
        return;
      }

      if (event.code === 'KeyR') {
        event.preventDefault();
        toggleTransformMode('rotate');
        return;
      }

      if (event.code === 'KeyS') {
        event.preventDefault();
        toggleTransformMode('scale');
        return;
      }

      if (event.code === 'KeyF') {
        event.preventDefault();
        toggleForceHelperVisible();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setTransformMode, toggleForceHelperVisible, toggleTransformMode]);

  const handleFile = (file: File | undefined) => {
    if (!file) {
      return;
    }

    try {
      setSplatAsset(createLocalSplatAsset(file));
    } catch (error) {
      console.warn(error instanceof Error ? error.message : 'Unsupported splat file.');
    }
  };

  const applyPopLabPreset = (preset: 'ringVortex' | 'gridWind' | 'sphereCurlRest' | 'boxMaxDisplacement') => {
    setActiveRenderMode('particle');
    setSceneObjectVisible('particle-cloud', true);
    setSceneObjectVisible('grid', true);
    setSceneObjectVisible('placeholder', false);
    setSceneObjectVisible('spark-splat', false);
    setParticleRenderSettings({
      flowStrength: 0,
      noiseAmplitude: 0,
      debugFlowMode: 'off',
      flowFieldType: 'none',
      transitionProgress: 1,
      pointSize: preset === 'gridWind' ? 1.15 : 0.85,
      opacity: 0.82,
      renderStyle: 'point',
    });

    if (preset === 'ringVortex') {
      requestApplyPopLab({ sourceType: 'ring', particleCount: 18_000 });
      setGpuSimulationMotionMode('simulate');
      setGpuSimulationPlaying(true);
      setGpuSimulationDrag(0.08);
      setGpuSimulationForces({
        gravityStrength: 0,
        radialStrength: 0,
        wind: [0, 0, 0],
        vortexStrength: 1.65,
        vortexAxis: 'y',
        curlStrength: 0,
        turbulenceStrength: 0,
        restSpringStrength: 0.65,
        dampingStrength: 0.12,
        maxDisplacement: 1.15,
      });
      setDemoStatus('POP Lab Ring + Vortex: true GPU P/V solver is running around Y axis.');
      return;
    }

    if (preset === 'gridWind') {
      requestApplyPopLab({ sourceType: 'grid', particleCount: 16_384 });
      setGpuSimulationMotionMode('simulate');
      setGpuSimulationPlaying(true);
      setGpuSimulationDrag(0.04);
      setGpuSimulationForces({
        gravityStrength: 0,
        radialStrength: 0,
        wind: [0.95, 0, 0.12],
        vortexStrength: 0,
        curlStrength: 0,
        turbulenceStrength: 0.015,
        restSpringStrength: 0.28,
        dampingStrength: 0.08,
        maxDisplacement: 1.25,
      });
      setDemoStatus('POP Lab Grid + Wind: directional wind force writes velocity on the GPU.');
      return;
    }

    if (preset === 'sphereCurlRest') {
      requestApplyPopLab({ sourceType: 'sphere', particleCount: 20_000 });
      setGpuSimulationMotionMode('simulate');
      setGpuSimulationPlaying(true);
      setGpuSimulationDrag(0.02);
      setGpuSimulationForces({
        gravityStrength: 0,
        radialStrength: 0,
        wind: [0, 0, 0],
        vortexStrength: 0.18,
        vortexAxis: 'y',
        curlStrength: 0.72,
        turbulenceStrength: 0.035,
        restSpringStrength: 0.95,
        dampingStrength: 0.18,
        maxDisplacement: 0.9,
      });
      setDemoStatus('POP Lab Sphere + CurlNoise + Rest: continuous bounded flow, not shader offset.');
      return;
    }

    requestApplyPopLab({ sourceType: 'box', particleCount: 17_576 });
    setGpuSimulationMotionMode('simulate');
    setGpuSimulationPlaying(true);
    setGpuSimulationDrag(0.03);
    setGpuSimulationForces({
      gravityStrength: 0,
      radialStrength: 0,
      wind: [0.18, 0.08, 0],
      vortexStrength: 0.55,
      vortexAxis: 'z',
      curlStrength: 0.45,
      turbulenceStrength: 0.22,
      restSpringStrength: 0.25,
      dampingStrength: 0.12,
      maxDisplacement: 0.55,
    });
    setDemoStatus('POP Lab Box + MaxDisplacement: particles are clamped near P0 by the integrate pass.');
  };

  useEffect(() => {
    return useAppStore.subscribe((state) => {
      try {
        const payload = {
          currentGraphDocument: state.currentGraphDocument,
          selectedNodeId: state.selectedNodeId,
          activeRenderMode: state.activeRenderMode,
          particleRenderSettings: state.particleRenderSettings,
          gsParticleTransition: state.gsParticleTransition,
          simulation: {
            isPlaying: state.gpuSimulation.isPlaying,
            gravityStrength: state.gpuSimulation.gravityStrength,
            radialStrength: state.gpuSimulation.radialStrength,
            drag: state.gpuSimulation.drag,
            motionMode: state.gpuSimulation.motionMode,
          },
          modelTransform: state.modelTransform,
          sceneCollection: state.sceneCollection,
          viewportEditor: state.viewportEditor,
          navigation: state.navigation,
          lastPreset: state.lastPresetMetadata,
        };
        const serializedPayload = JSON.stringify(payload);

        if (serializedPayload === lastAutosavePayloadRef.current) {
          return;
        }

        lastAutosavePayloadRef.current = serializedPayload;
        saveProjectSnapshot(createProjectSnapshot(payload));
        setPersistenceStatus(`Autosaved ${new Date().toLocaleTimeString()}.`);
      } catch (error) {
        setPersistenceStatus(error instanceof Error ? error.message : 'Autosave failed.');
      }
    });
  }, []);

  useEffect(
    () => () => {
      window.cancelAnimationFrame(scanAnimationRef.current);
      window.cancelAnimationFrame(explodeAnimationRef.current);
    },
    [],
  );

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setFlowTimeSeconds(performance.now() / 1000);
    }, 250);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (!gsParticleTransition.isTransitioning) {
      return;
    }

    let frameId = 0;
    let startTime = performance.now();
    const initialMode = gsParticleTransition.mode;
    const durationMs = Math.max(gsParticleTransition.duration, 0.01) * 1000;

    const tick = (time: number) => {
      const ratio = Math.min(1, Math.max(0, (time - startTime) / durationMs));
      const progress = initialMode === 'toParticle' ? ratio : 1 - ratio;
      updateGsParticleTransitionProgress(progress);
      setParticleRenderSettings({ transitionProgress: progress });

      if (ratio >= 1) {
        if (initialMode === 'toGs') {
          finishGsParticleTransition('gs');
          setActiveRenderMode('gaussian');
          setSceneObjectVisible('spark-splat', true);
          setSceneObjectVisible('particle-cloud', false);
          setParticleRenderSettings(createBackToGsRenderSettings());
        } else {
          finishGsParticleTransition('particle');
          setActiveRenderMode('particle');
          setSceneObjectVisible('spark-splat', false);
          setSceneObjectVisible('particle-cloud', true);
          setParticleRenderSettings({ transitionProgress: 1 });
        }
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame((time) => {
      startTime = time;
      tick(time);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [
    finishGsParticleTransition,
    gsParticleTransition.duration,
    gsParticleTransition.isTransitioning,
    gsParticleTransition.mode,
    setActiveRenderMode,
    setParticleRenderSettings,
    setSceneObjectVisible,
    updateGsParticleTransitionProgress,
  ]);

  const applyGraphPreset = (document: GraphDocument, preset?: GraphPreset) => {
    setCurrentGraphDocument(document);
    setLastPresetMetadata(preset ? graphPresetMetadata(preset) : null);
    useAppStore.getState().compileGraph();
    useAppStore.getState().applyGraphPlan();
  };

  const exportGraphPreset = () => {
    try {
      const preset = createGraphPresetFromDocument(currentGraphDocument, {
        name: currentGraphDocument.name ?? 'Custom Graph Preset',
        description: 'Exported from GS POP Web.',
        tags: ['exported'],
      });
      const blob = new Blob([serializeGraphPreset(preset)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${preset.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setLastPresetMetadata(graphPresetMetadata(preset));
      setPresetStatus(`Exported ${preset.name}.`);
    } catch (error) {
      setPresetStatus(error instanceof Error ? error.message : 'Preset export failed.');
    }
  };

  const importGraphPreset = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith('.json')) {
      setPresetStatus('Import failed: only .json graph presets are accepted.');
      return;
    }

    const result = parseGraphPreset(await file.text());

    if (!result.ok) {
      setPresetStatus(`Import failed: ${result.errors.join('; ')}`);
      return;
    }

    setCurrentGraphDocument(result.preset.graphDocument);
    setLastPresetMetadata(graphPresetMetadata(result.preset));
    setPresetStatus(`Imported ${result.preset.name}.`);
  };

  const restoreLastSession = () => {
    try {
      const snapshot = loadProjectSnapshot();

      if (!snapshot) {
        setPersistenceStatus('No saved session found.');
        return;
      }

      setCurrentGraphDocument(snapshot.currentGraphDocument);
      setLastPresetMetadata(snapshot.lastPreset);
      setActiveRenderMode(snapshot.activeRenderMode);
      setSelectedNodeId(snapshot.selectedNodeId);
      setParticleRenderSettings(snapshot.particleRenderSettings);
      setGpuSimulationPlaying(snapshot.simulation.isPlaying);
      setGpuSimulationForces({
        gravityStrength: snapshot.simulation.gravityStrength,
        radialStrength: snapshot.simulation.radialStrength,
      });
      setGpuSimulationDrag(snapshot.simulation.drag);
      setGpuSimulationMotionMode(snapshot.simulation.motionMode ?? 'staticModel');
      if (snapshot.modelTransform) {
        setModelTransform(snapshot.modelTransform);
      }
      if (snapshot.sceneCollection) {
        setSceneCollection(snapshot.sceneCollection);
      }
      if (snapshot.viewportEditor) {
        setViewportEditorState(snapshot.viewportEditor);
      }
      if (snapshot.navigation) {
        setNavigation(snapshot.navigation);
      }
      setPersistenceStatus(`Restored session from ${new Date(snapshot.savedAt).toLocaleString()}.`);
    } catch (error) {
      setPersistenceStatus(error instanceof Error ? error.message : 'Restore failed.');
    }
  };

  const clearSavedSession = () => {
    clearProjectSnapshot();
    setPersistenceStatus('Saved session cleared.');
  };

  const loadTestPly = async () => {
    try {
      const response = await fetch(TEST_PLY_SPLAT_URL, { method: 'HEAD' });

      if (!response.ok) {
        setDemoStatus(`Test PLY not found at ${TEST_PLY_SPLAT_URL}. Place test-scene.ply there and retry.`);
        return false;
      }

      setSplatAsset(createTestPlySplatAsset());
      setDemoStatus('Test PLY selected. Use loaded splat as particles after it is ready.');
      return true;
    } catch (error) {
      setDemoStatus(error instanceof Error ? error.message : 'Unable to check test PLY.');
      return false;
    }
  };

  const runPlyParticleDemo = async () => {
    const hasTestPly = await loadTestPly();
    const preset = builtinGraphPresets.find((item) => item.id === 'builtin-model-particle-preview');

    if (preset) {
      applyGraphPreset(hasTestPly ? preset.graphDocument : proceduralParticleGraph, preset);
    } else {
      applyGraphPreset(hasTestPly ? modelParticlePreviewGraph : proceduralParticleGraph);
    }

    setParticleSourceMaxParticles(150_000);
    setActiveRenderMode('particle');
    setGpuSimulationPlaying(true);
    setGpuSimulationMotionMode('staticModel');
    setGpuSimulationForces({ gravityStrength: 0, radialStrength: 0 });
    setGpuSimulationDrag(0);
    setParticleRenderSettings({
      ...createConvertToParticlesRenderSettings(),
    });

    if (hasTestPly) {
      useAppStore.getState().requestUseLoadedSplatAsParticles();
      setDemoStatus('Running Model Particle Preview with maxParticles=150000. test-scene.ply should use full mapping.');
    } else {
      useAppStore.getState().requestResetParticlesToProcedural();
      setDemoStatus('Test PLY missing; running procedural fallback in static preview mode.');
    }
  };

  const convertToParticles = () => {
    const sourceGraph = currentSplatAsset ? flowParticlePreviewGraph : proceduralParticleGraph;
    const preset = builtinGraphPresets.find((item) => item.id === 'builtin-flow-particle-preview');

    applyGraphPreset(sourceGraph, preset);
    setParticleSourceMaxParticles(150_000);
    setGpuSimulationPlaying(true);
    setGpuSimulationMotionMode('staticModel');
    setGpuSimulationForces({ gravityStrength: 0, radialStrength: 0 });
    setGpuSimulationDrag(0);
    setParticleRenderSettings({
      ...createConvertToParticlesRenderSettings(),
      transitionProgress: 0,
    });
    setSceneObjectVisible('spark-splat', true);
    setSceneObjectVisible('particle-cloud', true);
    setActiveRenderMode('particle');

    if (currentSplatAsset) {
      requestUseLoadedSplatAsParticles();
      setDemoStatus('Converting loaded GS/PLY source to particle flow preview.');
    } else {
      requestResetParticlesToProcedural();
      setDemoStatus('No loaded PLY yet; converting procedural fallback to particle flow preview.');
    }

    startGsToParticleTransition(gsParticleTransition.duration);
  };

  const gsScanToParticles = () => {
    window.cancelAnimationFrame(scanAnimationRef.current);
    const hasReadyParsedSource = particleSource.sourceType === 'parsed-ply' && particleSource.status === 'ready';

    if (!hasReadyParsedSource) {
      const sourceGraph = currentSplatAsset ? modelParticlePreviewGraph : proceduralParticleGraph;
      const preset = builtinGraphPresets.find((item) => item.id === 'builtin-model-particle-preview');
      applyGraphPreset(sourceGraph, preset);
    }
    setGpuSimulationPlaying(true);
    setGpuSimulationMotionMode('staticModel');
    setGpuSimulationForces({ gravityStrength: 0, radialStrength: 0 });
    setGpuSimulationDrag(0);
    setParticleRenderSettings({
      pointSize: particleRenderSettings.pointSize,
      opacity: particleRenderSettings.opacity,
      flowStrength: 0,
      noiseAmplitude: 0,
      transitionProgress: 1,
      debugFlowMode: 'off',
      scanEnabled: true,
      scanProgress: 0,
      explodeProgress: 0,
      explodeStrength: 0,
    });
    setSceneObjectVisible('spark-splat', true);
    setSceneObjectVisible('particle-cloud', true);
    setActiveRenderMode('particle');

    if (hasReadyParsedSource) {
      setDemoStatus('GS Scan To Particles: reusing current parsed PLY particle source.');
    } else if (currentSplatAsset) {
      requestUseLoadedSplatAsParticles();
      setDemoStatus('GS Scan To Particles: scanning loaded GS/PLY into aligned particles.');
    } else {
      requestResetParticlesToProcedural();
      setDemoStatus('GS Scan To Particles: no PLY loaded, using procedural fallback.');
    }

    const durationMs = Math.max(scanDuration, 0.1) * 1000;
    let startTime = 0;
    const tick = (time: number) => {
      if (startTime === 0) {
        startTime = time;
      }
      const progress = Math.min(1, (time - startTime) / durationMs);
      setParticleRenderSettings({ scanProgress: progress });

      if (progress < 1) {
        scanAnimationRef.current = window.requestAnimationFrame(tick);
        return;
      }

      setSceneObjectVisible('spark-splat', false);
      setParticleRenderSettings({ scanEnabled: false, scanProgress: 1, flowStrength: 0.035, noiseAmplitude: 0.035, debugFlowMode: 'normal' });
    };
    scanAnimationRef.current = window.requestAnimationFrame(tick);
  };

  const backToGs = () => {
    window.cancelAnimationFrame(scanAnimationRef.current);
    window.cancelAnimationFrame(explodeAnimationRef.current);
    setGpuSimulationMotionMode('staticModel');
    setGpuSimulationForces({ gravityStrength: 0, radialStrength: 0 });
    setGpuSimulationDrag(0);
    setParticleRenderSettings({
      transitionProgress: 1,
      flowStrength: particleRenderSettings.flowStrength,
      noiseAmplitude: particleRenderSettings.noiseAmplitude,
      scanEnabled: false,
      scanProgress: 1,
      explodeProgress: 0,
      explodeStrength: 0,
    });
    setSceneObjectVisible('spark-splat', true);
    setSceneObjectVisible('particle-cloud', true);
    setActiveRenderMode('particle');
    setDemoStatus('Returning to Gaussian/Spark view.');
    startParticleToGsTransition(gsParticleTransition.duration);
  };

  const explodeToExaggeratedFlow = () => {
    window.cancelAnimationFrame(explodeAnimationRef.current);
    setActiveRenderMode('particle');
    setSceneObjectVisible('particle-cloud', true);
    setSceneObjectVisible('spark-splat', false);
    setGpuSimulationMotionMode('staticModel');
    setGpuSimulationForces({ gravityStrength: 0, radialStrength: 0 });
    setGpuSimulationDrag(0);
    setParticleRenderSettings({
      scanEnabled: false,
      scanProgress: 1,
      debugFlowMode: 'exaggerated',
      flowStrength: Math.max(particleRenderSettings.flowStrength, 0.05),
      noiseAmplitude: Math.max(particleRenderSettings.flowStrength, 0.05),
      explodeProgress: 0,
      explodeStrength: Math.max(particleRenderSettings.explodeStrength, 0.22),
    });
    setDemoStatus('Explode To Exaggerated Flow: shader-only non-accumulating offset active.');

    const durationMs = Math.max(explodeDuration, 0.1) * 1000;
    let startTime = 0;
    const tick = (time: number) => {
      if (startTime === 0) {
        startTime = time;
      }
      const progress = Math.min(1, (time - startTime) / durationMs);
      setParticleRenderSettings({ explodeProgress: progress });

      if (progress < 1) {
        explodeAnimationRef.current = window.requestAnimationFrame(tick);
      }
    };
    explodeAnimationRef.current = window.requestAnimationFrame(tick);
  };

  const backToNormalFlow = () => {
    window.cancelAnimationFrame(explodeAnimationRef.current);
    setParticleRenderSettings({
      debugFlowMode: 'normal',
      flowFieldType: 'vortexTurbulence',
      flowAxis: particleRenderSettings.flowAxis === 'x' || particleRenderSettings.flowAxis === 'z' ? particleRenderSettings.flowAxis : 'y',
      vortexStrength: 0.012,
      swirlScale: 4,
      axialStrength: 0.004,
      turbulenceStrength: 0.002,
      maxOffsetClamp: 0.02,
      explodeProgress: 0,
      explodeStrength: 0,
      flowStrength: Math.min(Math.max(particleRenderSettings.flowStrength, 0.035), 0.08),
      noiseAmplitude: Math.min(Math.max(particleRenderSettings.flowStrength, 0.035), 0.08),
      scanEnabled: false,
      scanProgress: 1,
    });
    setDemoStatus('Back To Normal Flow: exaggerated shader offset disabled.');
  };

  const applyVortexFlowLook = () => {
    setActiveRenderMode('particle');
    setSceneObjectVisible('particle-cloud', true);
    setGpuSimulationMotionMode('staticModel');
    setGpuSimulationForces({ gravityStrength: 0, radialStrength: 0 });
    setGpuSimulationDrag(0);
    setParticleRenderSettings({
      renderStyle: 'point',
      pointSize: Math.max(particleRenderSettings.pointSize, 0.35),
      flowFieldType: 'vortexTurbulence',
      flowAxis: 'y',
      flowStrength: 0.035,
      flowSpeed: 0.45,
      vortexStrength: 0.012,
      swirlScale: 4,
      axialStrength: 0.004,
      turbulenceStrength: 0.002,
      maxOffsetClamp: 0.02,
      debugFlowMode: 'normal',
      scanEnabled: false,
      scanProgress: 1,
      explodeProgress: 0,
      explodeStrength: 0,
      noiseSpeed: 0.45,
      noiseScale: particleRenderSettings.noiseScale,
    });
    setDemoStatus('Applied Vortex Flow Look: directed vortex plus subtle turbulence, static GPU state.');
  };

  const handleParamChange = (name: string, value: GraphParamValue) => {
    if (!selectedGraphNode) {
      return;
    }

    updateGraphNodeParams(selectedGraphNode.id, { [name]: value });
    setPopGraphRuntimeStatus({
      compileStatus: 'idle',
      errors: [],
      warnings: [],
      summary: null,
      compileResult: null,
      latestPlan: null,
    });
  };

  const selectedSceneObject =
    sceneCollection.objects.find((object) => object.id === sceneCollection.selectedObjectId) ??
    sceneCollection.objects[0];

  const renderVec3Inputs = (
    label: string,
    key: 'position' | 'rotationDegrees' | 'scale',
    value: Vec3State,
    step: number,
  ) => (
    <div className="transform-row">
      <span>{label}</span>
      {(['x', 'y', 'z'] as const).map((axis) => (
        <label key={`${key}-${axis}`} className="axis-input">
          <span>{axis.toUpperCase()}</span>
          <input
            type="number"
            step={step}
            value={value[axis]}
            onChange={(event) => updateModelTransformVector(key, axis, Number(event.currentTarget.value))}
          />
        </label>
      ))}
    </div>
  );

  const renderForceFieldVec3Inputs = (
    label: string,
    key: 'position' | 'rotationDegrees' | 'scale',
    value: Vec3State,
    step: number,
  ) => (
    <div className="transform-row">
      <span>{label}</span>
      {(['x', 'y', 'z'] as const).map((axis) => (
        <label key={`force-${key}-${axis}`} className="axis-input">
          <span>{axis.toUpperCase()}</span>
          <input
            type="number"
            step={step}
            value={value[axis]}
            onChange={(event) => updateForceFieldTransformVector(key, axis, Number(event.currentTarget.value))}
            data-testid={`force-field-${key}-${axis}`}
          />
        </label>
      ))}
    </div>
  );

  const updateLocale = (nextLocale: Locale) => {
    setUiPreferences((preferences) => ({ ...preferences, locale: nextLocale }));
  };

  const updateBackgroundColor = (backgroundColor: string) => {
    setUiPreferences((preferences) => ({
      ...preferences,
      backgroundColor: normalizeHexColor(backgroundColor, preferences.backgroundColor),
    }));
  };

  const resetBackgroundColor = () => {
    setUiPreferences((preferences) => ({ ...preferences, backgroundColor: DEFAULT_UI_BACKGROUND }));
  };

  const togglePanelCollapsed = (panelId: WorkspacePanelId) => {
    setWorkspaceLayout((layout) => ({
      ...layout,
      panels: {
        ...layout.panels,
        [panelId]: {
          collapsed: !layout.panels[panelId].collapsed,
        },
      },
    }));
  };

  const togglePanelMaximized = (panelId: WorkspacePanelId) => {
    setWorkspaceLayout((layout) => ({
      ...layout,
      maximizedPanel: layout.maximizedPanel === panelId ? null : panelId,
    }));
  };

  const beginResize = (
    event: ReactPointerEvent,
    key: 'leftWidth' | 'inspectorWidth' | 'topHeight' | 'statusHeight',
  ) => {
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const startValue = workspaceLayout[key];

    const handleMove = (moveEvent: PointerEvent) => {
      const delta =
        key === 'inspectorWidth'
          ? startX - moveEvent.clientX
          : key === 'leftWidth'
            ? moveEvent.clientX - startX
            : key === 'statusHeight'
              ? startY - moveEvent.clientY
              : moveEvent.clientY - startY;

      setWorkspaceLayout((layout) => ({
        ...layout,
        [key]: startValue + delta,
      }));
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const createPresetPayload = (type: ScenePresetType) => {
    const ui = type === 'ui' || type === 'full' ? uiPreferences : undefined;
    const layout = type === 'layout' || type === 'full' ? workspaceLayout : undefined;
    const render =
      type === 'render' || type === 'full'
        ? {
            activeRenderMode,
            particleRenderSettings,
          }
        : undefined;
    const particle =
      type === 'particle' || type === 'full'
        ? {
            particleRenderSettings,
            simulation: gpuSimulation,
            graphDocument: currentGraphDocument,
          }
        : undefined;

    return createScenePreset({
      name: scenePresetName.trim() || `${type} preset`,
      type,
      ui,
      layout,
      render,
      particle,
      modelTransform: type === 'full' ? modelTransform : undefined,
      sceneCollection: type === 'full' ? sceneCollection : undefined,
      viewportEditor: type === 'full' || type === 'layout' ? viewportEditor : undefined,
    });
  };

  const saveScenePreset = () => {
    const preset = createPresetPayload(scenePresetType);
    setScenePresets((presets) => upsertScenePreset(presets, preset));
    setActiveScenePresetId(preset.id);
    setScenePresetStatus(`${preset.name} saved.`);
  };

  const applyScenePreset = (preset: ScenePreset) => {
    if (preset.ui) {
      setUiPreferences((preferences) => ({
        ...preferences,
        ...preset.ui,
        locale: preset.ui?.locale ?? preferences.locale,
        backgroundColor: normalizeHexColor(preset.ui?.backgroundColor, preferences.backgroundColor),
      }));
    }

    if (preset.layout) {
      setWorkspaceLayout(preset.layout);
    }

    if (preset.render) {
      setActiveRenderMode(preset.render.activeRenderMode);
      setParticleRenderSettings(preset.render.particleRenderSettings);
    }

    if (preset.particle) {
      setParticleRenderSettings(preset.particle.particleRenderSettings);
      setGpuSimulationPlaying(preset.particle.simulation.isPlaying ?? gpuSimulation.isPlaying);
      setGpuSimulationForces({
        gravityStrength: preset.particle.simulation.gravityStrength ?? gpuSimulation.gravityStrength,
        radialStrength: preset.particle.simulation.radialStrength ?? gpuSimulation.radialStrength,
        wind: preset.particle.simulation.wind ?? gpuSimulation.wind,
        vortexStrength: preset.particle.simulation.vortexStrength ?? gpuSimulation.vortexStrength,
        vortexAxis: preset.particle.simulation.vortexAxis ?? gpuSimulation.vortexAxis,
        curlStrength: preset.particle.simulation.curlStrength ?? gpuSimulation.curlStrength,
        turbulenceStrength: preset.particle.simulation.turbulenceStrength ?? gpuSimulation.turbulenceStrength,
        restSpringStrength: preset.particle.simulation.restSpringStrength ?? gpuSimulation.restSpringStrength,
        dampingStrength: preset.particle.simulation.dampingStrength ?? gpuSimulation.dampingStrength,
        maxDisplacement: preset.particle.simulation.maxDisplacement ?? gpuSimulation.maxDisplacement,
      });
      setGpuSimulationDrag(preset.particle.simulation.drag ?? gpuSimulation.drag);
      setGpuSimulationMotionMode(preset.particle.simulation.motionMode ?? gpuSimulation.motionMode);

      if (preset.particle.graphDocument) {
        setCurrentGraphDocument(preset.particle.graphDocument);
      }
    }

    if (preset.modelTransform) {
      setModelTransform(preset.modelTransform);
    }

    if (preset.sceneCollection) {
      setSceneCollection(preset.sceneCollection);
    }

    if (preset.viewportEditor) {
      setViewportEditorState(preset.viewportEditor);
    }

    setActiveScenePresetId(preset.id);
    setScenePresetStatus(`${preset.name} loaded.`);
  };

  const loadSelectedScenePreset = () => {
    const preset = scenePresets.find((item) => item.id === activeScenePresetId);

    if (!preset) {
      setScenePresetStatus('No preset selected.');
      return;
    }

    applyScenePreset(preset);
  };

  const removeSelectedScenePreset = () => {
    if (!activeScenePresetId) {
      setScenePresetStatus('No preset selected.');
      return;
    }

    setScenePresets((presets) => deleteScenePreset(presets, activeScenePresetId));
    setActiveScenePresetId('');
    setScenePresetStatus('Preset deleted.');
  };

  const exportSelectedScenePreset = () => {
    const preset = scenePresets.find((item) => item.id === activeScenePresetId);

    if (!preset) {
      setScenePresetStatus('No preset selected.');
      return;
    }

    const blob = new Blob([serializeScenePreset(preset)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${preset.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.scene-preset.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setScenePresetStatus(`${preset.name} exported.`);
  };

  const importScenePreset = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    const result = parseScenePresetJson(await file.text());

    if (!result.ok) {
      setScenePresetStatus(`Import failed: ${result.error}`);
      return;
    }

    setScenePresets((presets) => upsertScenePreset(presets, result.preset));
    setActiveScenePresetId(result.preset.id);
    setScenePresetStatus(`${result.preset.name} imported.`);
  };

  const restoreDefaultScenePreset = () => {
    const preset = createDefaultPreset();
    setScenePresets((presets) => upsertScenePreset(presets, preset));
    applyScenePreset(preset);
    setScenePresetStatus('Default preset restored.');
  };

  const shellStyle = {
    '--left-width': `${workspaceLayout.panels.nodes.collapsed ? 46 : workspaceLayout.leftWidth}px`,
    '--inspector-width': `${workspaceLayout.panels.inspector.collapsed ? 46 : workspaceLayout.inspectorWidth}px`,
    '--top-height': `${workspaceLayout.panels.outliner.collapsed ? 46 : workspaceLayout.topHeight}px`,
    '--status-height': `${workspaceLayout.panels.status.collapsed ? 34 : workspaceLayout.statusHeight}px`,
    ...createUiColorVars(uiPreferences.backgroundColor),
  } as CSSProperties;

  return (
    <div
      className={`editor-shell ${workspaceLayout.maximizedPanel ? 'has-maximized-panel' : ''}`}
      data-maximized-panel={workspaceLayout.maximizedPanel ?? ''}
      style={shellStyle}
    >
      <header className="top-toolbar" data-testid="top-toolbar">
        <strong>{t('appTitle')}</strong>
        <label className="toolbar-control">
          <span>{t('language')}</span>
          <select
            aria-label={t('language')}
            value={locale}
            onChange={(event) => updateLocale(event.currentTarget.value as Locale)}
          >
            {([DEFAULT_LOCALE, 'en'] as const).map((item) => (
              <option key={item} value={item}>
                {localeNames[item]}
              </option>
            ))}
          </select>
        </label>
        <label className="toolbar-control color-control" data-testid="ui-background-control">
          <span>{t('backgroundColor')}</span>
          <input
            aria-label={t('backgroundColor')}
            type="color"
            value={uiPreferences.backgroundColor}
            onChange={(event) => updateBackgroundColor(event.currentTarget.value)}
          />
          <input
            aria-label={`${t('backgroundColor')} hex`}
            type="text"
            value={uiPreferences.backgroundColor}
            onChange={(event) => updateBackgroundColor(event.currentTarget.value)}
          />
          <button type="button" onClick={resetBackgroundColor}>
            {t('reset')}
          </button>
        </label>
        <button type="button" onClick={() => setWorkspaceLayout(resetWorkspaceLayout())}>
          {t('resetLayout')}
        </button>
      </header>

      <div className="workspace-area">
        <aside
          className={`workspace-column left-column ${workspaceLayout.maximizedPanel && !['outliner', 'nodes'].includes(workspaceLayout.maximizedPanel) ? 'is-hidden-by-maximize' : ''}`}
        >
          <section
            className={`panel activity-panel ${workspaceLayout.panels.outliner.collapsed ? 'is-collapsed' : ''} ${workspaceLayout.maximizedPanel === 'outliner' ? 'is-maximized' : ''}`}
            data-testid="scene-outliner"
          >
            <header className="panel-header">
              <span>{t('outliner')}</span>
              <span className="panel-actions">
                <button type="button" title={t('collapse')} onClick={() => togglePanelCollapsed('outliner')}>
                  {workspaceLayout.panels.outliner.collapsed ? '+' : '-'}
                </button>
                <button type="button" title={t('maximize')} onClick={() => togglePanelMaximized('outliner')}>
                  {workspaceLayout.maximizedPanel === 'outliner' ? '[]' : '[ ]'}
                </button>
              </span>
            </header>
            <div className="panel-body">
              <div className="outliner-list">
                {sceneCollection.objects.map((object) => (
                  <button
                    type="button"
                    className={`outliner-row ${sceneCollection.selectedObjectId === object.id ? 'is-selected' : ''}`}
                    key={object.id}
                    onClick={() => selectSceneObject(object.id)}
                    disabled={!object.selectable}
                  >
                    <input
                      type="checkbox"
                      checked={object.visible}
                      onChange={(event) => {
                        event.stopPropagation();
                        setSceneObjectVisible(object.id, event.currentTarget.checked);
                      }}
                      onClick={(event) => event.stopPropagation()}
                    />
                    <span>{object.name}</span>
                    <small>{object.type}</small>
                  </button>
                ))}
              </div>
              <dl className="asset-status">
                <div>
                  <dt>{t('active')}</dt>
                  <dd>{selectedSceneObject?.name ?? t('none')}</dd>
                </div>
              </dl>
            </div>
          </section>
          <div
            className="splitter horizontal"
            data-testid="outliner-node-resizer"
            onPointerDown={(event) => beginResize(event, 'topHeight')}
          />
          <section
            className={`panel panel-left activity-panel ${workspaceLayout.panels.nodes.collapsed ? 'is-collapsed' : ''} ${workspaceLayout.maximizedPanel === 'nodes' ? 'is-maximized' : ''}`}
            data-testid="node-graph-panel"
          >
            <header className="panel-header">
              <span>{t('nodeGraph')}</span>
              <span className="panel-actions">
                <button type="button" title={t('collapse')} onClick={() => togglePanelCollapsed('nodes')}>
                  {workspaceLayout.panels.nodes.collapsed ? '+' : '-'}
                </button>
                <button type="button" title={t('maximize')} onClick={() => togglePanelMaximized('nodes')}>
                  {workspaceLayout.maximizedPanel === 'nodes' ? '[]' : '[ ]'}
                </button>
              </span>
            </header>
            <div className="panel-body node-graph-panel-body">
              <NodeGraphEditor />
            </div>
          </section>
        </aside>

        <div
          className="splitter vertical"
          data-testid="left-workspace-resizer"
          onPointerDown={(event) => beginResize(event, 'leftWidth')}
        />

        <main
          className={`viewport-region activity-panel ${workspaceLayout.panels.viewport.collapsed ? 'is-collapsed' : ''} ${workspaceLayout.maximizedPanel === 'viewport' ? 'is-maximized' : ''} ${workspaceLayout.maximizedPanel && workspaceLayout.maximizedPanel !== 'viewport' ? 'is-hidden-by-maximize' : ''}`}
          data-testid="viewport-region"
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(event) => {
            event.preventDefault();
            handleFile(event.dataTransfer.files[0]);
          }}
        >
          <header className="panel-header viewport-header">
            <span>{t('viewport')}</span>
            <span className="panel-actions">
              <button type="button" title={t('collapse')} onClick={() => togglePanelCollapsed('viewport')}>
                {workspaceLayout.panels.viewport.collapsed ? '+' : '-'}
              </button>
              <button type="button" title={t('maximize')} onClick={() => togglePanelMaximized('viewport')}>
                {workspaceLayout.maximizedPanel === 'viewport' ? '[]' : '[ ]'}
              </button>
            </span>
          </header>
          <div className="viewport-content">
            <SceneHost />
            <div className="viewport-label">{t('placeholderViewport')}</div>
            <div className="viewport-shortcuts" data-testid="viewport-shortcut-hints">
              <span data-testid="gizmo-mode-readout">
                Gizmo: {viewportEditor.transformMode}
              </span>
              <span>
                Shift+P Position / Shift+R Rotate / Shift+S Scale / Shift+F Force Field / Esc Close Gizmo
              </span>
            </div>
          </div>
        </main>

        <div
          className="splitter vertical"
          data-testid="inspector-workspace-resizer"
          onPointerDown={(event) => beginResize(event, 'inspectorWidth')}
        />

        <aside
          className={`panel panel-right activity-panel ${workspaceLayout.panels.inspector.collapsed ? 'is-collapsed' : ''} ${workspaceLayout.maximizedPanel === 'inspector' ? 'is-maximized' : ''} ${workspaceLayout.maximizedPanel && workspaceLayout.maximizedPanel !== 'inspector' ? 'is-hidden-by-maximize' : ''}`}
          data-testid="inspector-panel"
        >
          <header className="panel-header">
            <span>{t('inspector')}</span>
            <span className="panel-actions">
              <button type="button" title={t('collapse')} onClick={() => togglePanelCollapsed('inspector')}>
                {workspaceLayout.panels.inspector.collapsed ? '+' : '-'}
              </button>
              <button type="button" title={t('maximize')} onClick={() => togglePanelMaximized('inspector')}>
                {workspaceLayout.maximizedPanel === 'inspector' ? '[]' : '[ ]'}
              </button>
            </span>
          </header>
          <div className="panel-body inspector-stack">
          <p>{t('selectedNodeLabel')}: {selectedNodeId ?? t('none')}</p>
          <section className="viewer-controls" data-testid="viewport-gizmo-controls">
            <h2>{t('viewportGizmo')}</h2>
            <dl className="asset-status">
              <div>
                <dt>{t('selectedObject')}</dt>
                <dd>{selectedSceneObject?.type ?? t('none')}</dd>
              </div>
              <div>
                <dt>{t('gizmoMode')}</dt>
                <dd data-testid="inspector-gizmo-mode">{viewportEditor.transformMode}</dd>
              </div>
              <div>
                <dt>{t('forceFieldHelper')}</dt>
                <dd>{viewportEditor.forceHelperVisible ? t('active') : t('none')}</dd>
              </div>
            </dl>
            <div className="toolbar-buttons">
              <button type="button" onClick={() => toggleTransformMode('translate')} data-testid="gizmo-translate-button">
                Position
              </button>
              <button type="button" onClick={() => toggleTransformMode('rotate')} data-testid="gizmo-rotate-button">
                Rotate
              </button>
              <button type="button" onClick={() => toggleTransformMode('scale')} data-testid="gizmo-scale-button">
                Scale
              </button>
              <button type="button" onClick={() => setTransformMode('none')} data-testid="gizmo-close-button">
                Esc
              </button>
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                checked={viewportEditor.forceHelperVisible}
                onChange={(event) => setForceHelperVisible(event.currentTarget.checked)}
                data-testid="force-helper-toggle"
              />
              <span>Shift+F Force Field Helper</span>
            </label>
          </section>
          <section className="viewer-controls" data-testid="force-field-controls">
            <h2>{t('forceFieldHelper')}</h2>
            <label className="quality-row">
              <span>{t('type')}</span>
              <select
                value={viewportEditor.forceField.type}
                onChange={(event) => setForceFieldType(event.currentTarget.value as ForceFieldType)}
                data-testid="force-field-type"
              >
                <option value="wind">wind</option>
                <option value="vortex">vortex</option>
                <option value="turbulence">turbulence</option>
                <option value="generic">generic</option>
              </select>
            </label>
            {renderForceFieldVec3Inputs(t('position'), 'position', viewportEditor.forceField.position, 0.05)}
            {renderForceFieldVec3Inputs(t('rotation'), 'rotationDegrees', viewportEditor.forceField.rotationDegrees, 1)}
            {renderForceFieldVec3Inputs(t('scale'), 'scale', viewportEditor.forceField.scale, 0.05)}
            <label className="quality-row">
              <span>{t('radius')}</span>
              <input
                type="number"
                min="0.05"
                step="0.05"
                value={viewportEditor.forceField.radius}
                onChange={(event) => setForceField({ radius: Number(event.currentTarget.value) })}
                data-testid="force-field-radius"
              />
            </label>
            <label className="quality-row">
              <span>{t('strength')}</span>
              <input
                type="number"
                step="0.05"
                value={viewportEditor.forceField.strength}
                onChange={(event) => setForceField({ strength: Number(event.currentTarget.value) })}
                data-testid="force-field-strength"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setForceHelperVisible(true);
                selectSceneObject('force-field');
              }}
              data-testid="select-force-field-button"
            >
              Select Force Field
            </button>
          </section>
          <section className="viewer-controls" data-testid="selected-node-params">
            <h2>{t('selectedNode')}</h2>
            {selectedGraphNode && selectedNodeDefinition ? (
              <>
                <dl className="asset-status">
                  <div>
                    <dt>ID</dt>
                    <dd>{selectedGraphNode.id}</dd>
                  </div>
                  <div>
                    <dt>{t('type')}</dt>
                    <dd>{selectedGraphNode.type}</dd>
                  </div>
                </dl>
                {selectedNodeDefinition.params.length > 0 ? (
                  selectedNodeDefinition.params.map((param) => {
                    const value = selectedGraphNode.params?.[param.name] ?? param.defaultValue;

                    if (param.dataType === 'boolean') {
                      return (
                        <label className="check-row" key={param.name}>
                          <input
                            type="checkbox"
                            checked={Boolean(value)}
                            onChange={(event) => handleParamChange(param.name, event.currentTarget.checked)}
                          />
                          <span>{param.name}</span>
                        </label>
                      );
                    }

                    if (param.dataType === 'select') {
                      return (
                        <label className="quality-row" key={param.name}>
                          <span>{param.name}</span>
                          <select
                            value={String(value ?? '')}
                            onChange={(event) => handleParamChange(param.name, event.currentTarget.value)}
                          >
                            {(param.options ?? []).map((option) => (
                              <option value={option} key={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    }

                    return (
                      <label className="quality-row" key={param.name}>
                        <span>{param.name}</span>
                        <input
                          type={param.dataType === 'number' ? 'number' : 'text'}
                          min={param.min}
                          max={param.max}
                          step={param.dataType === 'number' ? '0.01' : undefined}
                          value={String(value ?? '')}
                          onChange={(event) =>
                            handleParamChange(
                              param.name,
                              param.dataType === 'number'
                                ? Number(event.currentTarget.value)
                                : event.currentTarget.value,
                            )
                          }
                        />
                      </label>
                    );
                  })
                ) : (
                  <p className="file-hint">{t('noEditableParams')}</p>
                )}
              </>
            ) : (
              <p className="file-hint">{t('selectNodeHint')}</p>
            )}
          </section>
          <section className="viewer-controls" data-testid="model-transform-controls">
            <h2>{t('modelTransform')}</h2>
            {renderVec3Inputs(t('position'), 'position', modelTransform.position, 0.05)}
            {renderVec3Inputs(t('rotation'), 'rotationDegrees', modelTransform.rotationDegrees, 1)}
            {renderVec3Inputs(t('scale'), 'scale', modelTransform.scale, 0.05)}
            <label className="quality-row">
              <span>{t('uniformScale')}</span>
              <input
                type="number"
                min="0"
                max="20"
                step="0.05"
                value={modelTransform.uniformScale}
                onChange={(event) => setModelUniformScale(Number(event.currentTarget.value))}
              />
            </label>
            <button type="button" onClick={resetModelTransform}>
              {t('resetTransform')}
            </button>
          </section>
          <label className="quality-row" data-testid="render-mode-switch">
            <span>{t('renderMode')}</span>
            <select
              value={activeRenderMode}
              onChange={(event) => setActiveRenderMode(event.currentTarget.value as typeof activeRenderMode)}
            >
              <option value="gaussian">Gaussian</option>
              <option value="particle">Particle</option>
              <option value="debug">Debug</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </label>
          <section className="viewer-controls" data-testid="navigation-controls">
            <h2>{t('navigation')}</h2>
            <label className="quality-row">
              <span>{t('orbitFly')}</span>
              <select
                value={navigation.mode}
                onChange={(event) => setNavigation({ mode: event.currentTarget.value as typeof navigation.mode })}
              >
                <option value="orbit">Orbit</option>
                <option value="fly">Fly</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Move speed</span>
              <input
                type="number"
                min="0.1"
                max="40"
                step="0.1"
                value={navigation.moveSpeed}
                onChange={(event) => setNavigation({ moveSpeed: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Look speed</span>
              <input
                type="number"
                min="0.0005"
                max="0.02"
                step="0.0005"
                value={navigation.lookSpeed}
                onChange={(event) => setNavigation({ lookSpeed: Number(event.currentTarget.value) })}
              />
            </label>
            <button type="button" onClick={requestCameraReset}>
              Reset camera
            </button>
            <p className="file-hint">Fly: WASD, QE, Shift, right-drag or double-click PointerLock.</p>
          </section>
          <section className="viewer-controls" data-testid="splat-viewer-controls">
            <h2>3DGS Viewer</h2>
            <dl className="asset-status">
              <div>
                <dt>Asset</dt>
                <dd>{currentSplatAsset?.name ?? 'none'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{currentSplatAsset?.status ?? 'idle'}</dd>
              </div>
              <div>
                <dt>Splats</dt>
                <dd>{currentSplatCount ?? 'unknown'}</dd>
              </div>
            </dl>
            {currentSplatAsset?.error ? (
              <p className="asset-error" role="status">
                {currentSplatAsset.error}
              </p>
            ) : null}
            <button type="button" onClick={() => setSplatAsset(createDemoSplatAsset())}>
              Load Demo
            </button>
            <button type="button" onClick={loadTestPly}>
              Load Test PLY
            </button>
            <button type="button" onClick={runPlyParticleDemo}>
              Run PLY Particle Demo
            </button>
            <section className="inline-control-group" data-testid="gs-particle-transition">
              <h3>GS ↔ Particle Conversion</h3>
              <div className="button-row two-up">
                <button type="button" onClick={convertToParticles}>
                  Convert To Particles
                </button>
                <button type="button" onClick={backToGs}>
                  Back To GS
                </button>
              </div>
              <div className="button-row two-up">
                <button type="button" onClick={gsScanToParticles}>
                  GS Scan To Particles
                </button>
                <button type="button" onClick={explodeToExaggeratedFlow}>
                  Explode To Exaggerated Flow
                </button>
              </div>
              <button type="button" onClick={backToNormalFlow}>
                Back To Normal Flow
              </button>
              <dl className="asset-status">
                <div>
                  <dt>Mode</dt>
                  <dd>{gsParticleTransition.mode}</dd>
                </div>
                <div>
                  <dt>Progress</dt>
                  <dd>{gsParticleTransition.progress.toFixed(2)}</dd>
                </div>
              </dl>
              <label className="quality-row">
                <span>Transition Duration</span>
                <input
                  type="number"
                  min="0.1"
                  max="5"
                  step="0.1"
                  value={gsParticleTransition.duration}
                  onChange={(event) =>
                    setGsParticleTransition({ duration: Number(event.currentTarget.value) })
                  }
                />
              </label>
              <label className="quality-row">
                <span>Scan duration</span>
                <input
                  type="number"
                  min="0.1"
                  max="6"
                  step="0.1"
                  value={scanDuration}
                  onChange={(event) => setScanDuration(Number(event.currentTarget.value))}
                />
              </label>
              <label className="quality-row">
                <span>Explode duration</span>
                <input
                  type="number"
                  min="0.1"
                  max="6"
                  step="0.1"
                  value={explodeDuration}
                  onChange={(event) => setExplodeDuration(Number(event.currentTarget.value))}
                />
              </label>
            </section>
            <label className="file-picker">
              <span>Choose Splat</span>
              <input
                data-testid="splat-file-input"
                type="file"
                accept={SPARK_SUPPORTED_EXTENSIONS.map((extension) => `.${extension}`).join(',')}
                onChange={(event) => handleFile(event.currentTarget.files?.[0])}
              />
            </label>
            <p className="file-hint">
              Supports {SPARK_SUPPORTED_EXTENSIONS.map((extension) => `.${extension}`).join(', ')}
            </p>
            <p className="file-hint">{demoStatus}</p>
            <label className="quality-row" data-testid="quality-preset-control">
              <span>Quality preset</span>
              <select
                value={viewerQuality.preset}
                onChange={(event) => applyQualityPreset(event.currentTarget.value as typeof viewerQuality.preset)}
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Pixel ratio</span>
              <input
                type="number"
                min="0.5"
                max="2"
                step="0.25"
                value={viewerQuality.pixelRatio}
                onChange={(event) => setViewerQuality({ pixelRatio: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Render scale</span>
              <input
                type="number"
                min="0.25"
                max="1"
                step="0.25"
                value={viewerQuality.renderScale}
                onChange={(event) => setViewerQuality({ renderScale: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={viewerQuality.showGrid}
                onChange={(event) => setViewerQuality({ showGrid: event.currentTarget.checked })}
              />
              <span>Show grid</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={viewerQuality.showPlaceholder}
                onChange={(event) => setViewerQuality({ showPlaceholder: event.currentTarget.checked })}
              />
              <span>Show placeholder</span>
            </label>
          </section>
          <section className="viewer-controls" data-testid="particle-source-debug">
            <h2>BaseSplat / Particle Source</h2>
            <dl className="asset-status">
              <div>
                <dt>Source</dt>
                <dd>{particleSource.sourceType}</dd>
              </div>
              <div>
                <dt>Parser</dt>
                <dd>{particleSource.status}</dd>
              </div>
              <div>
                <dt>Extractor</dt>
                <dd>{sparkExtraction.supported ? 'supported' : 'unsupported'}</dd>
              </div>
              <div>
                <dt>BaseSplat count</dt>
                <dd>{particleSource.splatCount ?? sparkExtraction.table?.count ?? 'none'}</dd>
              </div>
              <div>
                <dt>Mapping</dt>
                <dd>{particleSource.mappingMode ?? plannedMappingMode}</dd>
              </div>
              <div>
                <dt>Particles</dt>
                <dd>{particleSource.particleCount || plannedParticleCount}</dd>
              </div>
              <div>
                <dt>State texture</dt>
                <dd>
                  {plannedTextureSize.width} x {plannedTextureSize.height}
                </dd>
              </div>
              <div>
                <dt>State memory</dt>
                <dd>{plannedMemory}</dd>
              </div>
              <div>
                <dt>Source bounds</dt>
                <dd>{formatBounds(particleSource.sourceBounds)}</dd>
              </div>
              <div>
                <dt>Particle bounds</dt>
                <dd>{formatBounds(particleSource.particleBounds)}</dd>
              </div>
            </dl>
            <label className="quality-row">
              <span>Particle Count / Max Particles</span>
              <input
                type="number"
                min="1000"
                max={PARTICLE_MAX_CAP}
                step="1000"
                value={particleSource.maxParticles}
                onChange={(event) => setParticleSourceMaxParticles(Number(event.currentTarget.value))}
              />
            </label>
            <div className="button-row two-up">
              <button type="button" onClick={requestUseLoadedSplatAsParticles}>
                Use loaded splat as particles
              </button>
              <button type="button" onClick={requestResetParticlesToProcedural}>
                Reset to procedural
              </button>
            </div>
            <p className="file-hint">{particleSource.message}</p>
            <p className="file-hint">{sparkExtraction.reason}</p>
          </section>
          <section className="viewer-controls" data-testid="pop-lab">
            <h2>POP Lab</h2>
            <div className="button-row two-up">
              <button type="button" onClick={() => applyPopLabPreset('ringVortex')}>
                Ring + Vortex
              </button>
              <button type="button" onClick={() => applyPopLabPreset('gridWind')}>
                Grid + Wind
              </button>
              <button type="button" onClick={() => applyPopLabPreset('sphereCurlRest')}>
                Sphere + Curl Rest
              </button>
              <button type="button" onClick={() => applyPopLabPreset('boxMaxDisplacement')}>
                Box + MaxDisplacement
              </button>
            </div>
            <label className="quality-row">
              <span>Source Node</span>
              <select
                value={popLab.sourceType}
                onChange={(event) =>
                  setPopLabSettings({
                    sourceType: event.currentTarget.value as typeof popLab.sourceType,
                  })
                }
              >
                <option value="grid">Grid</option>
                <option value="sphere">Sphere</option>
                <option value="ring">Ring</option>
                <option value="box">Box</option>
                <option value="loadedSplat">LoadedSplat</option>
              </select>
            </label>
            <label className="quality-row">
              <span>POP Lab Particles</span>
              <input
                type="number"
                min="1000"
                max={PARTICLE_MAX_CAP}
                step="1000"
                value={popLab.particleCount}
                onChange={(event) => setPopLabSettings({ particleCount: Number(event.currentTarget.value) })}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setActiveRenderMode('particle');
                setParticleRenderSettings({
                  flowStrength: 0,
                  noiseAmplitude: 0,
                  debugFlowMode: 'off',
                  flowFieldType: 'none',
                  transitionProgress: 1,
                });
                requestApplyPopLab();
              }}
            >
              Apply Source To Solver
            </button>
            <dl className="asset-status">
              <div>
                <dt>P0</dt>
                <dd>initial position texture</dd>
              </div>
              <div>
                <dt>P / V</dt>
                <dd>ping-pong GPU state</dd>
              </div>
              <div>
                <dt>Solver</dt>
                <dd>ModelBoundPopSolverPass</dd>
              </div>
            </dl>
          </section>
          <section className="viewer-controls" data-testid="gpu-simulation-debug">
            <h2>GPU Simulation</h2>
            <dl className="asset-status">
              <div>
                <dt>Status</dt>
                <dd>{gpuSimulation.isReady ? 'ready' : 'not ready'}</dd>
              </div>
              <div>
                <dt>Particles</dt>
                <dd>{gpuSimulation.particleCount}</dd>
              </div>
              <div>
                <dt>Texture</dt>
                <dd>
                  {gpuSimulation.textureWidth} x {gpuSimulation.textureHeight}
                </dd>
              </div>
              <div>
                <dt>Memory</dt>
                <dd>{gpuSimulation.memoryEstimate}</dd>
              </div>
            </dl>
            {gpuSimulation.lastError ? (
              <p className="asset-error" role="status">
                {gpuSimulation.lastError}
              </p>
            ) : null}
            <div className="button-row">
              <button type="button" onClick={() => setGpuSimulationPlaying(!gpuSimulation.isPlaying)}>
                {gpuSimulation.isPlaying ? 'Pause' : 'Play'}
              </button>
              <button type="button" onClick={requestGpuSimulationReset}>
                Reset
              </button>
              <button type="button" onClick={requestGpuSimulationStep}>
                Step
              </button>
            </div>
            <label className="quality-row">
              <span>Motion mode</span>
              <select
                value={gpuSimulation.motionMode}
                onChange={(event) =>
                  setGpuSimulationMotionMode(event.currentTarget.value as typeof gpuSimulation.motionMode)
                }
              >
                <option value="staticModel">Static model</option>
                <option value="simulate">Simulate</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Gravity</span>
              <input
                type="number"
                min="-2"
                max="2"
                step="0.05"
                value={gpuSimulation.gravityStrength}
                onChange={(event) =>
                  setGpuSimulationForces({ gravityStrength: Number(event.currentTarget.value) })
                }
              />
            </label>
            <label className="quality-row">
              <span>Attractor / radial</span>
              <input
                type="number"
                min="-4"
                max="4"
                step="0.05"
                value={gpuSimulation.radialStrength}
                onChange={(event) =>
                  setGpuSimulationForces({ radialStrength: Number(event.currentTarget.value) })
                }
              />
            </label>
            <label className="quality-row">
              <span>Drag</span>
              <input
                type="number"
                min="0"
                max="4"
                step="0.01"
                value={gpuSimulation.drag}
                onChange={(event) => setGpuSimulationDrag(Number(event.currentTarget.value))}
              />
            </label>
            <label className="quality-row">
              <span>Wind X</span>
              <input
                type="number"
                min="-4"
                max="4"
                step="0.01"
                value={gpuSimulation.wind[0]}
                onChange={(event) =>
                  setGpuSimulationForces({
                    wind: [Number(event.currentTarget.value), gpuSimulation.wind[1], gpuSimulation.wind[2]],
                  })
                }
              />
            </label>
            <label className="quality-row">
              <span>Wind Y</span>
              <input
                type="number"
                min="-4"
                max="4"
                step="0.01"
                value={gpuSimulation.wind[1]}
                onChange={(event) =>
                  setGpuSimulationForces({
                    wind: [gpuSimulation.wind[0], Number(event.currentTarget.value), gpuSimulation.wind[2]],
                  })
                }
              />
            </label>
            <label className="quality-row">
              <span>Wind Z</span>
              <input
                type="number"
                min="-4"
                max="4"
                step="0.01"
                value={gpuSimulation.wind[2]}
                onChange={(event) =>
                  setGpuSimulationForces({
                    wind: [gpuSimulation.wind[0], gpuSimulation.wind[1], Number(event.currentTarget.value)],
                  })
                }
              />
            </label>
            <label className="quality-row">
              <span>Vortex Axis</span>
              <select
                value={gpuSimulation.vortexAxis}
                onChange={(event) =>
                  setGpuSimulationForces({ vortexAxis: event.currentTarget.value as typeof gpuSimulation.vortexAxis })
                }
              >
                <option value="x">X</option>
                <option value="y">Y</option>
                <option value="z">Z</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Vortex Force</span>
              <input
                type="number"
                min="-4"
                max="4"
                step="0.01"
                value={gpuSimulation.vortexStrength}
                onChange={(event) => setGpuSimulationForces({ vortexStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>CurlNoise Force</span>
              <input
                type="number"
                min="0"
                max="4"
                step="0.01"
                value={gpuSimulation.curlStrength}
                onChange={(event) => setGpuSimulationForces({ curlStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Turbulence Force</span>
              <input
                type="number"
                min="0"
                max="4"
                step="0.01"
                value={gpuSimulation.turbulenceStrength}
                onChange={(event) => setGpuSimulationForces({ turbulenceStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>RestSpring</span>
              <input
                type="number"
                min="0"
                max="8"
                step="0.01"
                value={gpuSimulation.restSpringStrength}
                onChange={(event) => setGpuSimulationForces({ restSpringStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Damping Constraint</span>
              <input
                type="number"
                min="0"
                max="8"
                step="0.01"
                value={gpuSimulation.dampingStrength}
                onChange={(event) => setGpuSimulationForces({ dampingStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>MaxDisplacement</span>
              <input
                type="number"
                min="0"
                max="8"
                step="0.01"
                value={gpuSimulation.maxDisplacement}
                onChange={(event) => setGpuSimulationForces({ maxDisplacement: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Render Style</span>
              <select
                value={particleRenderSettings.renderStyle}
                onChange={(event) =>
                  setParticleRenderSettings({
                    renderStyle: event.currentTarget.value as typeof particleRenderSettings.renderStyle,
                  })
                }
              >
                <option value="point">Point</option>
                <option value="gaussianEllipsoid">Gaussian Ellipsoid</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Particle Point Size</span>
              <input
                type="number"
                min="0"
                max="16"
                step="0.05"
                value={particleRenderSettings.pointSize}
                onChange={(event) =>
                  setParticleRenderSettings({ pointSize: Number(event.currentTarget.value) })
                }
              />
            </label>
            <section className="inline-control-group" data-testid="gaussian-ellipsoid-controls">
              <h3>Gaussian Ellipsoid</h3>
              <label className="quality-row">
                <span>Ellipsoid Size</span>
                <input
                  type="number"
                  min="0"
                  max="8"
                  step="0.05"
                  value={particleRenderSettings.ellipsoidSize}
                  onChange={(event) => setParticleRenderSettings({ ellipsoidSize: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="quality-row">
                <span>Splat Scale</span>
                <input
                  type="number"
                  min="0"
                  max="12"
                  step="0.05"
                  value={particleRenderSettings.splatScale}
                  onChange={(event) => setParticleRenderSettings({ splatScale: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="quality-row">
                <span>Max Opacity</span>
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  value={particleRenderSettings.maxOpacity}
                  onChange={(event) => setParticleRenderSettings({ maxOpacity: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="quality-row">
                <span>Min Radius</span>
                <input
                  type="number"
                  min="0"
                  max="64"
                  step="0.05"
                  value={particleRenderSettings.minRadius}
                  onChange={(event) => setParticleRenderSettings({ minRadius: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="quality-row">
                <span>Max Radius</span>
                <input
                  type="number"
                  min="0"
                  max="128"
                  step="0.5"
                  value={particleRenderSettings.maxRadius}
                  onChange={(event) => setParticleRenderSettings({ maxRadius: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="quality-row">
                <span>Blur Softness</span>
                <input
                  type="number"
                  min="0.001"
                  max="12"
                  step="0.05"
                  value={particleRenderSettings.blurSoftness}
                  onChange={(event) =>
                    setParticleRenderSettings({
                      blurSoftness: Number(event.currentTarget.value),
                      gaussianFalloff: Number(event.currentTarget.value),
                    })
                  }
                />
              </label>
              <label className="quality-row">
                <span>Gaussian Falloff</span>
                <input
                  type="number"
                  min="0.001"
                  max="12"
                  step="0.05"
                  value={particleRenderSettings.gaussianFalloff}
                  onChange={(event) => setParticleRenderSettings({ gaussianFalloff: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="quality-row">
                <span>Alpha Cutoff</span>
                <input
                  type="number"
                  min="0"
                  max="0.5"
                  step="0.001"
                  value={particleRenderSettings.alphaCutoff}
                  onChange={(event) => setParticleRenderSettings({ alphaCutoff: Number(event.currentTarget.value) })}
                />
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={particleRenderSettings.useSourceOpacity}
                  onChange={(event) => setParticleRenderSettings({ useSourceOpacity: event.currentTarget.checked })}
                />
                <span>Use Source Opacity</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={particleRenderSettings.useSourceScale}
                  onChange={(event) => setParticleRenderSettings({ useSourceScale: event.currentTarget.checked })}
                />
                <span>Use Source Scale</span>
              </label>
            </section>
            <button type="button" onClick={applyVortexFlowLook}>
              Apply Vortex Flow Look
            </button>
            <label className="quality-row">
              <span>Flow Field Type</span>
              <select
                value={particleRenderSettings.flowFieldType}
                onChange={(event) =>
                  setParticleRenderSettings({
                    flowFieldType: event.currentTarget.value as typeof particleRenderSettings.flowFieldType,
                  })
                }
              >
                <option value="none">None</option>
                <option value="wave">Wave</option>
                <option value="vortex">Vortex</option>
                <option value="vortexTurbulence">Vortex + Turbulence</option>
                <option value="turbulence">Turbulence</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Flow Axis</span>
              <select
                value={particleRenderSettings.flowAxis}
                onChange={(event) =>
                  setParticleRenderSettings({
                    flowAxis: event.currentTarget.value as typeof particleRenderSettings.flowAxis,
                    flowDirection: event.currentTarget.value as typeof particleRenderSettings.flowDirection,
                    waveAxis: event.currentTarget.value as typeof particleRenderSettings.waveAxis,
                  })
                }
              >
                <option value="x">X</option>
                <option value="y">Y</option>
                <option value="z">Z</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Flow Strength / Rotation Speed</span>
              <input
                type="number"
                min="-0.15"
                max="0.15"
                step="0.001"
                value={particleRenderSettings.flowStrength}
                onChange={(event) =>
                  setParticleRenderSettings({
                    flowStrength: Number(event.currentTarget.value),
                    noiseAmplitude: Number(event.currentTarget.value),
                  })
                }
              />
            </label>
            <label className="quality-row">
              <span>Flow Speed</span>
              <input
                type="number"
                min="0"
                max="3"
                step="0.01"
                value={particleRenderSettings.flowSpeed}
                onChange={(event) =>
                  setParticleRenderSettings({
                    flowSpeed: Number(event.currentTarget.value),
                    noiseSpeed: Number(event.currentTarget.value),
                  })
                }
              />
            </label>
            <label className="quality-row">
              <span>Vortex Strength</span>
              <input
                type="number"
                min="0"
                max="0.08"
                step="0.001"
                value={particleRenderSettings.vortexStrength}
                onChange={(event) => setParticleRenderSettings({ vortexStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Swirl Scale</span>
              <input
                type="number"
                min="0.1"
                max="16"
                step="0.1"
                value={particleRenderSettings.swirlScale}
                onChange={(event) => setParticleRenderSettings({ swirlScale: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Axial Strength</span>
              <input
                type="number"
                min="0"
                max="0.04"
                step="0.001"
                value={particleRenderSettings.axialStrength}
                onChange={(event) => setParticleRenderSettings({ axialStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Turbulence Strength</span>
              <input
                type="number"
                min="0"
                max="0.04"
                step="0.001"
                value={particleRenderSettings.turbulenceStrength}
                onChange={(event) => setParticleRenderSettings({ turbulenceStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Max Offset Clamp</span>
              <input
                type="number"
                min="0"
                max="0.2"
                step="0.001"
                value={particleRenderSettings.maxOffsetClamp}
                onChange={(event) => setParticleRenderSettings({ maxOffsetClamp: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Flow Debug Mode</span>
              <select
                value={particleRenderSettings.debugFlowMode}
                onChange={(event) =>
                  setParticleRenderSettings({
                    debugFlowMode: event.currentTarget.value as typeof particleRenderSettings.debugFlowMode,
                  })
                }
              >
                <option value="off">Off</option>
                <option value="normal">Normal</option>
                <option value="exaggerated">Exaggerated</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Scan Direction</span>
              <select
                value={particleRenderSettings.scanDirection}
                onChange={(event) =>
                  setParticleRenderSettings({
                    scanDirection: event.currentTarget.value as typeof particleRenderSettings.scanDirection,
                  })
                }
              >
                <option value="x">X</option>
                <option value="y">Y</option>
                <option value="z">Z</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Scan Width</span>
              <input
                type="number"
                min="0.01"
                max="0.5"
                step="0.01"
                value={particleRenderSettings.scanWidth}
                onChange={(event) => setParticleRenderSettings({ scanWidth: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Edge Softness</span>
              <input
                type="number"
                min="0.001"
                max="0.5"
                step="0.01"
                value={particleRenderSettings.scanEdgeSoftness}
                onChange={(event) => setParticleRenderSettings({ scanEdgeSoftness: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Explode Strength</span>
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={particleRenderSettings.explodeStrength}
                onChange={(event) => setParticleRenderSettings({ explodeStrength: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="quality-row">
              <span>Turbulence</span>
              <input
                type="number"
                min="0"
                max="8"
                step="0.1"
                value={particleRenderSettings.explodeTurbulence}
                onChange={(event) => setParticleRenderSettings({ explodeTurbulence: Number(event.currentTarget.value) })}
              />
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={particleRenderSettings.returnToNormal}
                onChange={(event) => setParticleRenderSettings({ returnToNormal: event.currentTarget.checked })}
              />
              <span>Return to normal</span>
            </label>
            <dl className="asset-status flow-debug-readout" data-testid="flow-debug-readout">
              <div>
                <dt>Shader time</dt>
                <dd>{flowTimeSeconds.toFixed(2)}s</dd>
              </div>
              <div>
                <dt>Flow strength</dt>
                <dd>{particleRenderSettings.flowStrength.toFixed(3)}</dd>
              </div>
              <div>
                <dt>Flow field</dt>
                <dd>{particleRenderSettings.flowFieldType}</dd>
              </div>
              <div>
                <dt>Flow axis</dt>
                <dd>{particleRenderSettings.flowAxis.toUpperCase()}</dd>
              </div>
              <div>
                <dt>Render style</dt>
                <dd>{particleRenderSettings.renderStyle}</dd>
              </div>
              <div>
                <dt>Flow speed</dt>
                <dd>{particleRenderSettings.flowSpeed.toFixed(2)}</dd>
              </div>
              <div>
                <dt>Flow scale</dt>
                <dd>{particleRenderSettings.flowScale.toFixed(2)}</dd>
              </div>
              <div>
                <dt>Transition progress</dt>
                <dd>{particleRenderSettings.transitionProgress.toFixed(2)}</dd>
              </div>
              <div>
                <dt>Debug flow mode</dt>
                <dd>{particleRenderSettings.debugFlowMode}</dd>
              </div>
              <div>
                <dt>Scan</dt>
                <dd>{particleRenderSettings.scanEnabled ? particleRenderSettings.scanProgress.toFixed(2) : 'off'}</dd>
              </div>
              <div>
                <dt>Explode</dt>
                <dd>{particleRenderSettings.explodeProgress.toFixed(2)}</dd>
              </div>
            </dl>
            <label className="quality-row">
              <span>Opacity</span>
              <input
                type="number"
                min="0"
                max="1"
                step="0.05"
                value={particleRenderSettings.opacity}
                onChange={(event) =>
                  setParticleRenderSettings({ opacity: Number(event.currentTarget.value) })
                }
              />
            </label>
            <label className="quality-row">
              <span>Color mode</span>
              <select
                value={particleRenderSettings.colorMode}
                onChange={(event) =>
                  setParticleRenderSettings({
                    colorMode: event.currentTarget.value as typeof particleRenderSettings.colorMode,
                  })
                }
              >
                <option value="sourceColor">Source color</option>
                <option value="velocity">Velocity</option>
                <option value="age">Age</option>
              </select>
            </label>
            <label className="quality-row">
              <span>Blending</span>
              <select
                value={particleRenderSettings.blending}
                onChange={(event) =>
                  setParticleRenderSettings({
                    blending: event.currentTarget.value as typeof particleRenderSettings.blending,
                  })
                }
              >
                <option value="normal">Normal</option>
                <option value="additive">Additive</option>
              </select>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={particleRenderSettings.depthWrite}
                onChange={(event) =>
                  setParticleRenderSettings({ depthWrite: event.currentTarget.checked })
                }
              />
              <span>Depth write</span>
            </label>
          </section>
          <section className="viewer-controls" data-testid="hybrid-bridge-controls">
            <h2>Hybrid Bridge</h2>
            <dl className="asset-status">
              <div>
                <dt>Status</dt>
                <dd>{hybridBridge.status}</dd>
              </div>
              <div>
                <dt>Particle state</dt>
                <dd>{hybridBridge.hasParticleState ? 'bound' : 'none'}</dd>
              </div>
              <div>
                <dt>Fallback</dt>
                <dd>{hybridBridge.fallbackMode}</dd>
              </div>
            </dl>
            {hybridBridge.lastError ? (
              <p className="asset-error" role="status">
                {hybridBridge.lastError}
              </p>
            ) : null}
            <label className="quality-row">
              <span>Effect blend</span>
              <input
                type="number"
                min="0"
                max="1"
                step="0.05"
                value={hybridBridge.effectBlend}
                onChange={(event) =>
                  setHybridBridgeSettings({ effectBlend: Number(event.currentTarget.value) })
                }
              />
            </label>
            <label className="quality-row">
              <span>Scale</span>
              <input
                type="number"
                min="0"
                max="8"
                step="0.05"
                value={hybridBridge.scaleMultiplier}
                onChange={(event) =>
                  setHybridBridgeSettings({ scaleMultiplier: Number(event.currentTarget.value) })
                }
              />
            </label>
            <label className="quality-row">
              <span>Opacity</span>
              <input
                type="number"
                min="0"
                max="4"
                step="0.05"
                value={hybridBridge.opacityMultiplier}
                onChange={(event) =>
                  setHybridBridgeSettings({ opacityMultiplier: Number(event.currentTarget.value) })
                }
              />
            </label>
            <p className="file-hint">{hybridBridge.message}</p>
            {hybridBridge.blocker ? <p className="file-hint">{hybridBridge.blocker}</p> : null}
            <p className="file-hint">
              Public API checked: {hybridBridge.publicApiUsed.length > 0 ? hybridBridge.publicApiUsed.join(', ') : 'pending'}
            </p>
            <p className="file-hint">Fallback hint: switch to Particle mode for GPU state texture rendering.</p>
          </section>
          <section className="viewer-controls" data-testid="scene-preset-panel">
            <h2>{t('presetPanel')}</h2>
            <label className="quality-row">
              <span>{t('presetName')}</span>
              <input
                type="text"
                value={scenePresetName}
                onChange={(event) => setScenePresetName(event.currentTarget.value)}
              />
            </label>
            <label className="quality-row">
              <span>{t('presetType')}</span>
              <select
                value={scenePresetType}
                onChange={(event) => setScenePresetType(event.currentTarget.value as ScenePresetType)}
              >
                <option value="ui">UI Preset</option>
                <option value="layout">Layout Preset</option>
                <option value="render">Render Preset</option>
                <option value="particle">Particle Preset</option>
                <option value="full">Full Scene Preset</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('storedPresets')}</span>
              <select
                data-testid="scene-preset-select"
                value={activeScenePresetId}
                onChange={(event) => setActiveScenePresetId(event.currentTarget.value)}
              >
                <option value="">{t('noPresets')}</option>
                {scenePresets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name} ({preset.type})
                  </option>
                ))}
              </select>
            </label>
            <div className="button-row two-up">
              <button type="button" onClick={saveScenePreset}>
                {t('savePreset')}
              </button>
              <button type="button" onClick={loadSelectedScenePreset}>
                {t('loadPreset')}
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={removeSelectedScenePreset}>
                {t('deletePreset')}
              </button>
              <button type="button" onClick={exportSelectedScenePreset}>
                {t('exportPresetJson')}
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={() => scenePresetImportInputRef.current?.click()}>
                {t('importPresetJson')}
              </button>
              <button type="button" onClick={restoreDefaultScenePreset}>
                {t('resetDefaultPreset')}
              </button>
            </div>
            <input
              ref={scenePresetImportInputRef}
              data-testid="scene-preset-import-input"
              className="hidden-input"
              type="file"
              accept="application/json,.json"
              onChange={(event) => importScenePreset(event.currentTarget.files?.[0])}
            />
            <dl className="asset-status">
              <div>
                <dt>{t('lastPreset')}</dt>
                <dd>{scenePresets.find((preset) => preset.id === activeScenePresetId)?.name ?? t('none')}</dd>
              </div>
            </dl>
            <p className="file-hint">{scenePresetStatus}</p>
          </section>
          <section className="viewer-controls" data-testid="pop-graph-runtime">
            <h2>POP Graph Runtime</h2>
            <dl className="asset-status">
              <div>
                <dt>Graph</dt>
                <dd>{popGraph.graphName}</dd>
              </div>
              <div>
                <dt>Compile</dt>
                <dd>{popGraph.compileStatus}</dd>
              </div>
              <div>
                <dt>Render</dt>
                <dd>{popGraph.summary?.renderMode ?? 'none'}</dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>{popGraph.summary?.sourceType ?? 'none'}</dd>
              </div>
            </dl>
            <div className="preset-list" data-testid="builtin-preset-list">
              {builtinGraphPresets.map((preset) => (
                <button
                  type="button"
                  key={preset.id}
                  onClick={() => applyGraphPreset(preset.graphDocument, preset)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
            <div className="button-row two-up">
              <button
                type="button"
                onClick={() =>
                  applyGraphPreset(
                    builtinGraphPresets[0]?.graphDocument ?? proceduralParticleGraph,
                    builtinGraphPresets[0],
                  )
                }
              >
                Apply Procedural Graph
              </button>
              <button
                type="button"
                onClick={() =>
                  applyGraphPreset(
                    builtinGraphPresets[1]?.graphDocument ?? loadedSplatParticleGraph,
                    builtinGraphPresets[1],
                  )
                }
              >
                Apply Loaded Splat Graph
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={exportGraphPreset}>
                Export Graph Preset
              </button>
              <button type="button" onClick={() => importInputRef.current?.click()}>
                Import Graph Preset
              </button>
            </div>
            <input
              ref={importInputRef}
              data-testid="graph-preset-import-input"
              className="hidden-input"
              type="file"
              accept="application/json,.json"
              onChange={(event) => importGraphPreset(event.currentTarget.files?.[0])}
            />
            <dl className="asset-status">
              <div>
                <dt>Preset</dt>
                <dd>{lastPresetMetadata?.name ?? 'custom/none'}</dd>
              </div>
            </dl>
            <p className="file-hint">{presetStatus}</p>
            <section className="viewer-controls nested-controls" data-testid="project-persistence-controls">
              <h2>Session Persistence</h2>
              <div className="button-row two-up">
                <button type="button" onClick={restoreLastSession}>
                  Restore Last Session
                </button>
                <button type="button" onClick={clearSavedSession}>
                  Clear Saved Session
                </button>
              </div>
              <p className="file-hint">{persistenceStatus}</p>
            </section>
            <div className="button-row two-up">
              <button type="button" onClick={compileGraph}>
                Compile Graph
              </button>
              <button type="button" onClick={applyGraphPlan}>
                Compile + Apply
              </button>
            </div>
            {popGraph.summary ? (
              <p className="file-hint">
                ExecutionPlan: {popGraph.summary.simulation}, render={popGraph.summary.renderMode}
              </p>
            ) : null}
            {popGraph.warnings.length > 0 ? (
              <p className="file-hint">
                Warnings: {popGraph.warnings.map((warning) => warning.message).join('; ')}
              </p>
            ) : null}
            {popGraph.errors.length > 0 ? (
              <p className="asset-error" role="status">
                Errors: {popGraph.errors.map((error) => error.message).join('; ')}
              </p>
            ) : null}
          </section>
        </div>
        </aside>
      </div>

      <div
        className="splitter horizontal status-splitter"
        data-testid="status-bar-resizer"
        onPointerDown={(event) => beginResize(event, 'statusHeight')}
      />
      <footer
        className={`status-bar activity-panel ${workspaceLayout.panels.status.collapsed ? 'is-collapsed' : ''} ${workspaceLayout.maximizedPanel === 'status' ? 'is-maximized' : ''} ${workspaceLayout.maximizedPanel && workspaceLayout.maximizedPanel !== 'status' ? 'is-hidden-by-maximize' : ''}`}
        data-testid="status-bar"
      >
        <div className="status-group">
          <span className="status-pill">{currentPhase}</span>
          <span className="status-pill">{activeRenderMode}</span>
          <span className="status-pill">{particleRenderSettings.renderStyle}</span>
          <span className="status-pill">{isPlaying ? t('playing') : t('paused')}</span>
        </div>
        <PerfHud />
        <span className="panel-actions status-actions">
          <button type="button" title={t('collapse')} onClick={() => togglePanelCollapsed('status')}>
            {workspaceLayout.panels.status.collapsed ? '+' : '-'}
          </button>
          <button type="button" title={t('maximize')} onClick={() => togglePanelMaximized('status')}>
            {workspaceLayout.maximizedPanel === 'status' ? '[]' : '[ ]'}
          </button>
        </span>
      </footer>
    </div>
  );
}

function formatBounds(bounds: ParticleBounds | null) {
  if (!bounds) {
    return 'none';
  }

  return `center ${formatVec3(bounds.center)} / size ${formatVec3(bounds.size)} / diag ${bounds.diagonal.toFixed(3)}`;
}

function formatVec3(value: readonly [number, number, number]) {
  return `[${value.map((item) => item.toFixed(3)).join(', ')}]`;
}

function createUiColorVars(hex: string) {
  const normalized = normalizeHexColor(hex);
  const rgb = hexToRgb(normalized);
  const light = luminance(rgb) > 0.58;
  const panelBg = light ? mixWithBlack(normalized, 0.08) : mixWithWhite(normalized, 0.04);
  const raisedBg = light ? mixWithBlack(normalized, 0.16) : mixWithWhite(normalized, 0.08);
  const controlBg = light ? mixWithBlack(normalized, 0.22) : mixWithWhite(normalized, 0.12);
  const controlHoverBg = light ? mixWithBlack(normalized, 0.3) : mixWithWhite(normalized, 0.18);
  const graphBg = light ? mixWithBlack(normalized, 0.04) : mixWithWhite(normalized, 0.02);
  const nodeBg = light ? mixWithBlack(normalized, 0.26) : mixWithWhite(normalized, 0.1);
  const textPrimary = light ? '#101418' : '#f4f7fa';
  const textSecondary = light ? '#374151' : '#aeb8c5';
  const border = light ? 'rgb(120 130 142)' : 'rgb(58 70 83)';

  return {
    '--app-bg': normalized,
    '--panel-bg': panelBg,
    '--panel-bg-raised': raisedBg,
    '--control-bg': controlBg,
    '--control-hover-bg': controlHoverBg,
    '--graph-bg': graphBg,
    '--node-bg': nodeBg,
    '--text-primary': textPrimary,
    '--text-secondary': textSecondary,
    '--border-color': border,
  };
}

function hexToRgb(hex: string) {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

function luminance({ r, g, b }: { r: number; g: number; b: number }) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function mixWithBlack(hex: string, amount: number) {
  const normalized = normalizeHexColor(hex);
  const r = Math.round(Number.parseInt(normalized.slice(1, 3), 16) * (1 - amount));
  const g = Math.round(Number.parseInt(normalized.slice(3, 5), 16) * (1 - amount));
  const b = Math.round(Number.parseInt(normalized.slice(5, 7), 16) * (1 - amount));

  return `rgb(${r} ${g} ${b})`;
}

function mixWithWhite(hex: string, amount: number) {
  const normalized = normalizeHexColor(hex);
  const r = Math.round(Number.parseInt(normalized.slice(1, 3), 16) * (1 - amount) + 255 * amount);
  const g = Math.round(Number.parseInt(normalized.slice(3, 5), 16) * (1 - amount) + 255 * amount);
  const b = Math.round(Number.parseInt(normalized.slice(5, 7), 16) * (1 - amount) + 255 * amount);

  return `rgb(${r} ${g} ${b})`;
}
