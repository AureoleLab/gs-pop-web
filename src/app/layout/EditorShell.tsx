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
  parseRenderDomainPreset,
  serializeRenderDomainPreset,
  type RenderDomain,
  type RenderDomainShape,
} from '@/scene/renderDomains';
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
  labelForGraphPreset,
  labelForNodeParam,
  labelForNodeType,
  labelForOption,
  labelForSceneObject,
  labelForSceneObjectType,
  labelForScenePresetType,
  uiLabel,
} from '@/app/i18n/labels';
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
  const renderDomains = useAppStore((state) => state.renderDomains);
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
  const setRenderDomainState = useAppStore((state) => state.setRenderDomainState);
  const addRenderDomain = useAppStore((state) => state.addRenderDomain);
  const deleteSelectedRenderDomain = useAppStore((state) => state.deleteSelectedRenderDomain);
  const duplicateSelectedRenderDomain = useAppStore((state) => state.duplicateSelectedRenderDomain);
  const selectRenderDomain = useAppStore((state) => state.selectRenderDomain);
  const updateRenderDomain = useAppStore((state) => state.updateRenderDomain);
  const addSelectedRenderDomainKeyframe = useAppStore((state) => state.addSelectedRenderDomainKeyframe);
  const deleteSelectedRenderDomainKeyframe = useAppStore((state) => state.deleteSelectedRenderDomainKeyframe);
  const setRenderDomainTimeline = useAppStore((state) => state.setRenderDomainTimeline);
  const applyGaussianDomainDemoPreset = useAppStore((state) => state.applyGaussianDomainDemoPreset);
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
  const renderDomainImportInputRef = useRef<HTMLInputElement | null>(null);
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
  const selectedRenderDomain = renderDomains.domains.find((domain) => domain.id === renderDomains.selectedDomainId) ?? null;
  const renderDomainEnabledForMode =
    activeRenderMode === 'particle' && particleRenderSettings.renderStyle === 'gaussianEllipsoid';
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
    if (!renderDomains.timeline.isPlaying) {
      return;
    }

    const timer = window.setInterval(() => {
      const current = useAppStore.getState().renderDomains.timeline.currentFrame;
      setRenderDomainTimeline({ currentFrame: (current + 1) % 121 });
    }, 100);

    return () => window.clearInterval(timer);
  }, [renderDomains.timeline.isPlaying, setRenderDomainTimeline]);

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
          renderDomains: state.renderDomains,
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
      if (snapshot.renderDomains) {
        setRenderDomainState(snapshot.renderDomains);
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
      renderDomains: type === 'full' || type === 'render' ? renderDomains : undefined,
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

    if (preset.renderDomains) {
      setRenderDomainState(preset.renderDomains);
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

  const exportRenderDomainPreset = () => {
    const blob = new Blob([serializeRenderDomainPreset(renderDomains, 'Render Domain Preset')], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'render-domain-preset.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importRenderDomainPreset = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    try {
      setRenderDomainState(parseRenderDomainPreset(await file.text()));
    } catch {
      setRenderDomainState(renderDomains);
    }
  };

  const updateSelectedRenderDomain = (patch: Partial<RenderDomain>) => {
    if (selectedRenderDomain) {
      updateRenderDomain(selectedRenderDomain.id, patch);
    }
  };

  const updateSelectedDomainVec3 = (
    key: 'position' | 'rotationDegrees' | 'scale',
    axis: keyof Vec3State,
    value: number,
  ) => {
    if (!selectedRenderDomain) {
      return;
    }
    updateRenderDomain(selectedRenderDomain.id, {
      [key]: {
        ...selectedRenderDomain[key],
        [axis]: value,
      },
    } as Partial<RenderDomain>);
  };

  const updateSelectedDomainOverride = (patch: RenderDomain['renderOverride']) => {
    if (!selectedRenderDomain) {
      return;
    }
    updateRenderDomain(selectedRenderDomain.id, {
      renderOverride: {
        ...selectedRenderDomain.renderOverride,
        ...patch,
      },
    });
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
            data-testid="locale-select"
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
                    <span>{labelForSceneObject(locale, object)}</span>
                    <small>{labelForSceneObjectType(locale, object.type)}</small>
                  </button>
                ))}
              </div>
              <div className="outliner-list render-domain-outliner" data-testid="render-domain-outliner">
                <strong>Render Domains</strong>
                {renderDomains.domains.length === 0 ? (
                  <p className="file-hint">No Render Domains.</p>
                ) : null}
                {renderDomains.domains.map((domain) => (
                  <button
                    type="button"
                    className={`outliner-row ${renderDomains.selectedDomainId === domain.id ? 'is-selected' : ''}`}
                    key={domain.id}
                    onClick={() => selectRenderDomain(domain.id)}
                    data-testid={`render-domain-outliner-${domain.shape}`}
                  >
                    <input
                      type="checkbox"
                      checked={domain.visible}
                      onChange={(event) => {
                        event.stopPropagation();
                        updateRenderDomain(domain.id, { visible: event.currentTarget.checked });
                      }}
                      onClick={(event) => event.stopPropagation()}
                    />
                    <span>{domain.name}</span>
                    <small>{domain.shape} L{domain.layer} P{domain.priority}</small>
                  </button>
                ))}
              </div>
              <dl className="asset-status">
                <div>
                  <dt>{t('active')}</dt>
                  <dd>{selectedSceneObject ? labelForSceneObject(locale, selectedSceneObject) : t('none')}</dd>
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
              <NodeGraphEditor locale={locale} />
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
                {uiLabel(locale, 'gizmo')}: {labelForOption(locale, viewportEditor.transformMode)}
              </span>
              <span>{uiLabel(locale, 'viewportShortcutHint')}</span>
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
                <dd>{selectedSceneObject ? labelForSceneObjectType(locale, selectedSceneObject.type) : t('none')}</dd>
              </div>
              <div>
                <dt>{t('gizmoMode')}</dt>
                <dd data-testid="inspector-gizmo-mode">{labelForOption(locale, viewportEditor.transformMode)}</dd>
              </div>
              <div>
                <dt>{t('forceFieldHelper')}</dt>
                <dd>{viewportEditor.forceHelperVisible ? t('active') : t('none')}</dd>
              </div>
            </dl>
            <div className="toolbar-buttons">
              <button type="button" onClick={() => toggleTransformMode('translate')} data-testid="gizmo-translate-button">
                {t('position')}
              </button>
              <button type="button" onClick={() => toggleTransformMode('rotate')} data-testid="gizmo-rotate-button">
                {t('rotation')}
              </button>
              <button type="button" onClick={() => toggleTransformMode('scale')} data-testid="gizmo-scale-button">
                {t('scale')}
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
              <span>{uiLabel(locale, 'forceFieldShortcut')}</span>
            </label>
          </section>
          <section className="viewer-controls" data-testid="render-domain-panel">
            <h2>Render Domains</h2>
            {!renderDomainEnabledForMode ? (
              <p className="asset-error" role="status" data-testid="render-domain-disabled-hint">
                Render Domain only works in Gaussian Ellipsoid mode.
              </p>
            ) : null}
            <div className="button-row two-up">
              <button type="button" onClick={() => addRenderDomain('box')} data-testid="add-box-domain">
                Box Domain
              </button>
              <button type="button" onClick={() => addRenderDomain('sphere')} data-testid="add-sphere-domain">
                Sphere Domain
              </button>
              <button type="button" onClick={() => addRenderDomain('cylinder')} data-testid="add-cylinder-domain">
                Cylinder Domain
              </button>
              <button type="button" onClick={() => addRenderDomain('planeBand')} data-testid="add-plane-band-domain">
                PlaneBand Domain
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={duplicateSelectedRenderDomain} disabled={!selectedRenderDomain}>
                Duplicate
              </button>
              <button type="button" onClick={deleteSelectedRenderDomain} disabled={!selectedRenderDomain}>
                Delete
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={applyGaussianDomainDemoPreset} data-testid="apply-gaussian-domain-demo">
                Gaussian Domain Demo
              </button>
              <button type="button" onClick={() => setRenderDomainState({ ...renderDomains, helperVisible: !renderDomains.helperVisible })}>
                {renderDomains.helperVisible ? 'Hide Helpers' : 'Show Helpers'}
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={exportRenderDomainPreset}>
                Export Domain JSON
              </button>
              <button type="button" onClick={() => renderDomainImportInputRef.current?.click()}>
                Import Domain JSON
              </button>
            </div>
            <input
              ref={renderDomainImportInputRef}
              className="hidden-input"
              type="file"
              accept="application/json,.json"
              onChange={(event) => importRenderDomainPreset(event.currentTarget.files?.[0])}
            />
            {selectedRenderDomain ? (
              <div data-testid="selected-render-domain-controls">
                <label className="quality-row">
                  <span>Name</span>
                  <input
                    type="text"
                    value={selectedRenderDomain.name}
                    onChange={(event) => updateSelectedRenderDomain({ name: event.currentTarget.value })}
                    data-testid="domain-name-input"
                  />
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={selectedRenderDomain.enabled}
                    onChange={(event) => updateSelectedRenderDomain({ enabled: event.currentTarget.checked })}
                  />
                  <span>Enabled</span>
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={selectedRenderDomain.locked}
                    onChange={(event) => updateSelectedRenderDomain({ locked: event.currentTarget.checked })}
                  />
                  <span>Locked</span>
                </label>
                <label className="quality-row">
                  <span>Shape</span>
                  <select
                    value={selectedRenderDomain.shape}
                    onChange={(event) => updateSelectedRenderDomain({ shape: event.currentTarget.value as RenderDomainShape })}
                    data-testid="domain-shape-select"
                  >
                    <option value="box">Box</option>
                    <option value="sphere">Sphere</option>
                    <option value="cylinder">Cylinder</option>
                    <option value="planeBand">PlaneBand</option>
                  </select>
                </label>
                <label className="quality-row">
                  <span>Parent</span>
                  <select
                    value={selectedRenderDomain.parentId ?? ''}
                    onChange={(event) => updateSelectedRenderDomain({ parentId: event.currentTarget.value || null })}
                  >
                    <option value="">None</option>
                    {renderDomains.domains.filter((domain) => domain.id !== selectedRenderDomain.id).map((domain) => (
                      <option key={domain.id} value={domain.id}>{domain.name}</option>
                    ))}
                  </select>
                </label>
                <label className="quality-row">
                  <span>Layer</span>
                  <input
                    type="number"
                    value={selectedRenderDomain.layer}
                    onChange={(event) => updateSelectedRenderDomain({ layer: Number(event.currentTarget.value) })}
                    data-testid="domain-layer-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Priority</span>
                  <input
                    type="number"
                    value={selectedRenderDomain.priority}
                    onChange={(event) => updateSelectedRenderDomain({ priority: Number(event.currentTarget.value) })}
                    data-testid="domain-priority-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Softness</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={selectedRenderDomain.softness}
                    onChange={(event) => updateSelectedRenderDomain({ softness: Number(event.currentTarget.value) })}
                    data-testid="domain-softness-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Falloff</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.05"
                    value={selectedRenderDomain.falloff}
                    onChange={(event) => updateSelectedRenderDomain({ falloff: Number(event.currentTarget.value) })}
                  />
                </label>
                {renderDomainVec3Inputs('Position', 'position', selectedRenderDomain.position, updateSelectedDomainVec3)}
                {renderDomainVec3Inputs('Rotation', 'rotationDegrees', selectedRenderDomain.rotationDegrees, updateSelectedDomainVec3)}
                {renderDomainVec3Inputs('Scale', 'scale', selectedRenderDomain.scale, updateSelectedDomainVec3)}
                <label className="quality-row">
                  <span>Splat Scale</span>
                  <input
                    type="number"
                    min="0"
                    step="0.05"
                    value={selectedRenderDomain.renderOverride.splatScale ?? ''}
                    onChange={(event) => updateSelectedDomainOverride({ splatScale: Number(event.currentTarget.value) })}
                    data-testid="domain-splat-scale-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Opacity</span>
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.05"
                    value={selectedRenderDomain.renderOverride.opacity ?? ''}
                    onChange={(event) => updateSelectedDomainOverride({ opacity: Number(event.currentTarget.value) })}
                    data-testid="domain-opacity-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Blur Softness</span>
                  <input
                    type="number"
                    min="0.001"
                    step="0.1"
                    value={selectedRenderDomain.renderOverride.blurSoftness ?? ''}
                    onChange={(event) => updateSelectedDomainOverride({ blurSoftness: Number(event.currentTarget.value) })}
                  />
                </label>
                <label className="quality-row">
                  <span>Gaussian Falloff</span>
                  <input
                    type="number"
                    min="0.001"
                    step="0.1"
                    value={selectedRenderDomain.renderOverride.gaussianFalloff ?? ''}
                    onChange={(event) => updateSelectedDomainOverride({ gaussianFalloff: Number(event.currentTarget.value) })}
                    data-testid="domain-gaussian-falloff-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Color Tint</span>
                  <input
                    type="color"
                    value={rgbToHex(selectedRenderDomain.renderOverride.colorTint ?? [1, 1, 1])}
                    onChange={(event) => updateSelectedDomainOverride({ colorTint: hexToDomainRgb(event.currentTarget.value) })}
                    data-testid="domain-color-tint-input"
                  />
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={selectedRenderDomain.renderOverride.hidden ?? false}
                    onChange={(event) => updateSelectedDomainOverride({ hidden: event.currentTarget.checked })}
                  />
                  <span>Hidden / Visibility Override</span>
                </label>
                <label className="quality-row">
                  <span>Current Frame</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={renderDomains.timeline.currentFrame}
                    onChange={(event) => setRenderDomainTimeline({ currentFrame: Number(event.currentTarget.value) })}
                    data-testid="domain-current-frame-input"
                  />
                </label>
                <label className="quality-row">
                  <span>Interpolation</span>
                  <select
                    value={renderDomains.timeline.interpolation}
                    onChange={(event) => setRenderDomainTimeline({ interpolation: event.currentTarget.value as typeof renderDomains.timeline.interpolation })}
                    data-testid="domain-interpolation-select"
                  >
                    <option value="step">Step</option>
                    <option value="linear">Linear</option>
                    <option value="smooth">Smooth</option>
                  </select>
                </label>
                <div className="button-row two-up">
                  <button type="button" onClick={addSelectedRenderDomainKeyframe} data-testid="add-domain-keyframe">
                    Add Keyframe
                  </button>
                  <button type="button" onClick={deleteSelectedRenderDomainKeyframe} data-testid="delete-domain-keyframe">
                    Delete Keyframe
                  </button>
                  <button type="button" onClick={() => setRenderDomainTimeline({ currentFrame: previousDomainKeyframeFrame(selectedRenderDomain, renderDomains.timeline.currentFrame) })}>
                    Previous
                  </button>
                  <button type="button" onClick={() => setRenderDomainTimeline({ currentFrame: nextDomainKeyframeFrame(selectedRenderDomain, renderDomains.timeline.currentFrame) })}>
                    Next
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setRenderDomainTimeline({ isPlaying: !renderDomains.timeline.isPlaying })}
                  data-testid="domain-playback-toggle"
                >
                  {renderDomains.timeline.isPlaying ? 'Pause Playback' : 'Play Timeline'}
                </button>
                <p className="file-hint" data-testid="domain-keyframe-count">
                  Keyframes: {selectedRenderDomain.keyframes.length}
                </p>
              </div>
            ) : (
              <p className="file-hint">Create or select a Render Domain.</p>
            )}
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
                <option value="wind">{labelForOption(locale, 'wind')}</option>
                <option value="vortex">{labelForOption(locale, 'vortex')}</option>
                <option value="turbulence">{labelForOption(locale, 'turbulence')}</option>
                <option value="generic">{labelForOption(locale, 'generic')}</option>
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
              {uiLabel(locale, 'selectForceField')}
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
                    <dd>{labelForNodeType(locale, selectedGraphNode.type)}</dd>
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
                          <span>{labelForNodeParam(locale, param.name)}</span>
                        </label>
                      );
                    }

                    if (param.dataType === 'select') {
                      return (
                        <label className="quality-row" key={param.name}>
                          <span>{labelForNodeParam(locale, param.name)}</span>
                          <select
                            value={String(value ?? '')}
                            onChange={(event) => handleParamChange(param.name, event.currentTarget.value)}
                          >
                            {(param.options ?? []).map((option) => (
                              <option value={option} key={option}>
                                {labelForOption(locale, option)}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    }

                    return (
                      <label className="quality-row" key={param.name}>
                        <span>{labelForNodeParam(locale, param.name)}</span>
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
              data-testid="render-mode-select"
              value={activeRenderMode}
              onChange={(event) => setActiveRenderMode(event.currentTarget.value as typeof activeRenderMode)}
            >
              <option value="gaussian">{labelForOption(locale, 'gaussian')}</option>
              <option value="particle">{labelForOption(locale, 'particle')}</option>
              <option value="debug">{labelForOption(locale, 'debug')}</option>
              <option value="hybrid">{labelForOption(locale, 'hybrid')}</option>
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
                <option value="orbit">{labelForOption(locale, 'orbit')}</option>
                <option value="fly">{labelForOption(locale, 'fly')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('moveSpeed')}</span>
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
              <span>{t('lookSpeed')}</span>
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
              {t('resetCamera')}
            </button>
            <p className="file-hint">{t('flyHint')}</p>
          </section>
          <section className="viewer-controls" data-testid="splat-viewer-controls">
            <h2>{t('viewer3dgs')}</h2>
            <dl className="asset-status">
              <div>
                <dt>{t('asset')}</dt>
                <dd>{currentSplatAsset?.name ?? t('none')}</dd>
              </div>
              <div>
                <dt>{t('statusLabel')}</dt>
                <dd>{labelForOption(locale, currentSplatAsset?.status ?? 'idle')}</dd>
              </div>
              <div>
                <dt>{t('splats')}</dt>
                <dd>{currentSplatCount ?? labelForOption(locale, 'unknown')}</dd>
              </div>
            </dl>
            {currentSplatAsset?.error ? (
              <p className="asset-error" role="status">
                {currentSplatAsset.error}
              </p>
            ) : null}
            <button type="button" onClick={() => setSplatAsset(createDemoSplatAsset())}>
              {t('loadDemo')}
            </button>
            <button type="button" onClick={loadTestPly}>
              {t('loadTestPly')}
            </button>
            <button type="button" onClick={runPlyParticleDemo}>
              {t('runPlyDemo')}
            </button>
            <section className="inline-control-group" data-testid="gs-particle-transition">
              <h3>{t('conversion')}</h3>
              <div className="button-row two-up">
                <button type="button" onClick={convertToParticles}>
                  {t('convertToParticles')}
                </button>
                <button type="button" onClick={backToGs}>
                  {t('backToGs')}
                </button>
              </div>
              <div className="button-row two-up">
                <button type="button" onClick={gsScanToParticles}>
                  {t('gsScanToParticles')}
                </button>
                <button type="button" onClick={explodeToExaggeratedFlow}>
                  {t('explodeToFlow')}
                </button>
              </div>
              <button type="button" onClick={backToNormalFlow}>
                {t('backToNormalFlow')}
              </button>
              <dl className="asset-status">
                <div>
                  <dt>{t('renderMode')}</dt>
                  <dd>{labelForOption(locale, gsParticleTransition.mode)}</dd>
                </div>
                <div>
                  <dt>{t('transitionProgress')}</dt>
                  <dd>{gsParticleTransition.progress.toFixed(2)}</dd>
                </div>
              </dl>
              <label className="quality-row">
                <span>{t('transitionDuration')}</span>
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
                <span>{t('scanDuration')}</span>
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
                <span>{t('explodeDuration')}</span>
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
              <span>{t('chooseSplat')}</span>
              <input
                data-testid="splat-file-input"
                type="file"
                accept={SPARK_SUPPORTED_EXTENSIONS.map((extension) => `.${extension}`).join(',')}
                onChange={(event) => handleFile(event.currentTarget.files?.[0])}
              />
            </label>
            <p className="file-hint">
              {t('supportedFiles')}
            </p>
            <p className="file-hint">{demoStatus}</p>
            <label className="quality-row" data-testid="quality-preset-control">
              <span>{t('quality')}</span>
              <select
                value={viewerQuality.preset}
                onChange={(event) => applyQualityPreset(event.currentTarget.value as typeof viewerQuality.preset)}
              >
                <option value="low">{labelForOption(locale, 'low')}</option>
                <option value="medium">{labelForOption(locale, 'medium')}</option>
                <option value="high">{labelForOption(locale, 'high')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('pixelRatio')}</span>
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
              <span>{t('renderScale')}</span>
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
              <span>{t('showGrid')}</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={viewerQuality.showPlaceholder}
                onChange={(event) => setViewerQuality({ showPlaceholder: event.currentTarget.checked })}
              />
              <span>{t('showPlaceholder')}</span>
            </label>
          </section>
          <section className="viewer-controls" data-testid="particle-source-debug">
            <h2>{t('particleSource')}</h2>
            <dl className="asset-status">
              <div>
                <dt>{t('source')}</dt>
                <dd>{labelForOption(locale, particleSource.sourceType)}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'parser')}</dt>
                <dd>{labelForOption(locale, particleSource.status)}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'extractor')}</dt>
                <dd>{labelForOption(locale, sparkExtraction.supported ? 'supported' : 'unsupported')}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'baseSplatCount')}</dt>
                <dd>{particleSource.splatCount ?? sparkExtraction.table?.count ?? t('none')}</dd>
              </div>
              <div>
                <dt>{t('mapping')}</dt>
                <dd>{labelForOption(locale, particleSource.mappingMode ?? plannedMappingMode)}</dd>
              </div>
              <div>
                <dt>{t('particles')}</dt>
                <dd>{particleSource.particleCount || plannedParticleCount}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'stateTexture')}</dt>
                <dd>
                  {plannedTextureSize.width} x {plannedTextureSize.height}
                </dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'stateMemory')}</dt>
                <dd>{plannedMemory}</dd>
              </div>
              <div>
                <dt>{t('sourceBounds')}</dt>
                <dd>{formatBounds(particleSource.sourceBounds, locale)}</dd>
              </div>
              <div>
                <dt>{t('particleBounds')}</dt>
                <dd>{formatBounds(particleSource.particleBounds, locale)}</dd>
              </div>
            </dl>
            <label className="quality-row">
              <span>{t('maxParticles')}</span>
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
                {t('useLoadedSplat')}
              </button>
              <button type="button" onClick={requestResetParticlesToProcedural}>
                {t('resetProcedural')}
              </button>
            </div>
            <p className="file-hint">{particleSource.message}</p>
            <p className="file-hint">{sparkExtraction.reason}</p>
          </section>
          <section className="viewer-controls" data-testid="pop-lab">
            <h2>{t('popLab')}</h2>
            <div className="button-row two-up">
              <button type="button" onClick={() => applyPopLabPreset('ringVortex')}>
                {t('ringVortex')}
              </button>
              <button type="button" onClick={() => applyPopLabPreset('gridWind')}>
                {t('gridWind')}
              </button>
              <button type="button" onClick={() => applyPopLabPreset('sphereCurlRest')}>
                {t('sphereCurlRest')}
              </button>
              <button type="button" onClick={() => applyPopLabPreset('boxMaxDisplacement')}>
                {t('boxMaxDisplacement')}
              </button>
            </div>
            <label className="quality-row">
              <span>{uiLabel(locale, 'sourceNode')}</span>
              <select
                value={popLab.sourceType}
                onChange={(event) =>
                  setPopLabSettings({
                    sourceType: event.currentTarget.value as typeof popLab.sourceType,
                  })
                }
              >
                <option value="grid">{labelForOption(locale, 'grid')}</option>
                <option value="sphere">{labelForOption(locale, 'sphere')}</option>
                <option value="ring">{labelForOption(locale, 'ring')}</option>
                <option value="box">{labelForOption(locale, 'box')}</option>
                <option value="loadedSplat">{labelForOption(locale, 'loadedSplat')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{uiLabel(locale, 'popLabParticles')}</span>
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
              {uiLabel(locale, 'applySourceToSolver')}
            </button>
            <dl className="asset-status">
              <div>
                <dt>P0</dt>
                <dd>{uiLabel(locale, 'initialPositionTexture')}</dd>
              </div>
              <div>
                <dt>P / V</dt>
                <dd>{uiLabel(locale, 'pingPongGpuState')}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'solver')}</dt>
                <dd>ModelBoundPopSolverPass</dd>
              </div>
            </dl>
          </section>
          <section className="viewer-controls" data-testid="gpu-simulation-debug">
            <h2>{t('gpuSimulation')}</h2>
            <dl className="asset-status">
              <div>
                <dt>{t('statusLabel')}</dt>
                <dd>{labelForOption(locale, gpuSimulation.isReady ? 'ready' : 'not ready')}</dd>
              </div>
              <div>
                <dt>{t('particles')}</dt>
                <dd>{gpuSimulation.particleCount}</dd>
              </div>
              <div>
                <dt>{t('texture')}</dt>
                <dd>
                  {gpuSimulation.textureWidth} x {gpuSimulation.textureHeight}
                </dd>
              </div>
              <div>
                <dt>{t('memory')}</dt>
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
                {gpuSimulation.isPlaying ? t('pause') : t('play')}
              </button>
              <button type="button" onClick={requestGpuSimulationReset}>
                {t('reset')}
              </button>
              <button type="button" onClick={requestGpuSimulationStep}>
                {t('step')}
              </button>
            </div>
            <label className="quality-row">
              <span>{t('motionMode')}</span>
              <select
                value={gpuSimulation.motionMode}
                onChange={(event) =>
                  setGpuSimulationMotionMode(event.currentTarget.value as typeof gpuSimulation.motionMode)
                }
              >
                <option value="staticModel">{labelForOption(locale, 'staticModel')}</option>
                <option value="simulate">{labelForOption(locale, 'simulate')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('gravity')}</span>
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
              <span>{t('radial')}</span>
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
              <span>{t('drag')}</span>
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
              <span>{t('windX')}</span>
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
              <span>{t('windY')}</span>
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
              <span>{t('windZ')}</span>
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
              <span>{t('vortexAxis')}</span>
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
              <span>{t('vortexStrength')}</span>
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
              <span>{t('curlStrength')}</span>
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
              <span>{t('turbulenceStrength')}</span>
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
              <span>{t('restSpring')}</span>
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
              <span>{t('damping')}</span>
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
              <span>{t('maxDisplacement')}</span>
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
              <span>{t('renderStyle')}</span>
              <select
                data-testid="render-style-select"
                value={particleRenderSettings.renderStyle}
                onChange={(event) =>
                  setParticleRenderSettings({
                    renderStyle: event.currentTarget.value as typeof particleRenderSettings.renderStyle,
                  })
                }
              >
                <option value="point">{labelForOption(locale, 'point')}</option>
                <option value="gaussianEllipsoid">{labelForOption(locale, 'gaussianEllipsoid')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('particlePointSize')}</span>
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
              <h3>{t('gaussianEllipsoid')}</h3>
              <label className="quality-row">
                <span>{t('ellipsoidSize')}</span>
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
                <span>{t('splatScale')}</span>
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
                <span>{t('maxOpacity')}</span>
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
                <span>{t('minRadius')}</span>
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
                <span>{t('maxRadius')}</span>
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
                <span>{t('blurSoftness')}</span>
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
                <span>{t('gaussianFalloff')}</span>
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
                <span>{t('alphaCutoff')}</span>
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
                <span>{t('useSourceOpacity')}</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={particleRenderSettings.useSourceScale}
                  onChange={(event) => setParticleRenderSettings({ useSourceScale: event.currentTarget.checked })}
                />
                <span>{t('useSourceScale')}</span>
              </label>
            </section>
            <button type="button" onClick={applyVortexFlowLook}>
              {t('applyVortexLook')}
            </button>
            <label className="quality-row">
              <span>{t('flowFieldType')}</span>
              <select
                value={particleRenderSettings.flowFieldType}
                onChange={(event) =>
                  setParticleRenderSettings({
                    flowFieldType: event.currentTarget.value as typeof particleRenderSettings.flowFieldType,
                  })
                }
              >
                <option value="none">{labelForOption(locale, 'none')}</option>
                <option value="wave">{labelForOption(locale, 'wave')}</option>
                <option value="vortex">{labelForOption(locale, 'vortex')}</option>
                <option value="vortexTurbulence">{labelForOption(locale, 'vortexTurbulence')}</option>
                <option value="turbulence">{labelForOption(locale, 'turbulence')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('flowAxis')}</span>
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
              <span>{uiLabel(locale, 'flowStrengthRotationSpeed')}</span>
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
              <span>{t('flowSpeed')}</span>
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
              <span>{t('vortexStrength')}</span>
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
              <span>{t('swirlScale')}</span>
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
              <span>{t('axialStrength')}</span>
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
              <span>{t('turbulenceStrength')}</span>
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
              <span>{t('maxOffsetClamp')}</span>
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
              <span>{t('flowDebugMode')}</span>
              <select
                value={particleRenderSettings.debugFlowMode}
                onChange={(event) =>
                  setParticleRenderSettings({
                    debugFlowMode: event.currentTarget.value as typeof particleRenderSettings.debugFlowMode,
                  })
                }
              >
                <option value="off">{labelForOption(locale, 'off')}</option>
                <option value="normal">{labelForOption(locale, 'normal')}</option>
                <option value="exaggerated">{labelForOption(locale, 'exaggerated')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{t('scanDirection')}</span>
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
              <span>{t('scanWidth')}</span>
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
              <span>{t('edgeSoftness')}</span>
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
              <span>{t('explodeStrength')}</span>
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
              <span>{t('turbulence')}</span>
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
              <span>{t('returnToNormal')}</span>
            </label>
            <dl className="asset-status flow-debug-readout" data-testid="flow-debug-readout">
              <div>
                <dt>{t('shaderTime')}</dt>
                <dd>{flowTimeSeconds.toFixed(2)}s</dd>
              </div>
              <div>
                <dt>{t('flowStrength')}</dt>
                <dd>{particleRenderSettings.flowStrength.toFixed(3)}</dd>
              </div>
              <div>
                <dt>{t('flowField')}</dt>
                <dd>{labelForOption(locale, particleRenderSettings.flowFieldType)}</dd>
              </div>
              <div>
                <dt>{t('flowAxis')}</dt>
                <dd>{particleRenderSettings.flowAxis.toUpperCase()}</dd>
              </div>
              <div>
                <dt>{t('renderStyle')}</dt>
                <dd>{labelForOption(locale, particleRenderSettings.renderStyle)}</dd>
              </div>
              <div>
                <dt>{t('flowSpeed')}</dt>
                <dd>{particleRenderSettings.flowSpeed.toFixed(2)}</dd>
              </div>
              <div>
                <dt>{labelForNodeParam(locale, 'flowScale')}</dt>
                <dd>{particleRenderSettings.flowScale.toFixed(2)}</dd>
              </div>
              <div>
                <dt>{t('transitionProgress')}</dt>
                <dd>{particleRenderSettings.transitionProgress.toFixed(2)}</dd>
              </div>
              <div>
                <dt>{t('flowDebugMode')}</dt>
                <dd>{labelForOption(locale, particleRenderSettings.debugFlowMode)}</dd>
              </div>
              <div>
                <dt>{t('scan')}</dt>
                <dd>{particleRenderSettings.scanEnabled ? particleRenderSettings.scanProgress.toFixed(2) : labelForOption(locale, 'off')}</dd>
              </div>
              <div>
                <dt>{t('explode')}</dt>
                <dd>{particleRenderSettings.explodeProgress.toFixed(2)}</dd>
              </div>
            </dl>
            <label className="quality-row">
              <span>{t('opacity')}</span>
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
              <span>{t('colorMode')}</span>
              <select
                value={particleRenderSettings.colorMode}
                onChange={(event) =>
                  setParticleRenderSettings({
                    colorMode: event.currentTarget.value as typeof particleRenderSettings.colorMode,
                  })
                }
              >
                <option value="sourceColor">{labelForOption(locale, 'sourceColor')}</option>
                <option value="velocity">{labelForOption(locale, 'velocity')}</option>
                <option value="age">{labelForOption(locale, 'age')}</option>
              </select>
            </label>
            <label className="quality-row">
              <span>{labelForNodeParam(locale, 'blending')}</span>
              <select
                value={particleRenderSettings.blending}
                onChange={(event) =>
                  setParticleRenderSettings({
                    blending: event.currentTarget.value as typeof particleRenderSettings.blending,
                  })
                }
              >
                <option value="normal">{labelForOption(locale, 'normal')}</option>
                <option value="additive">{labelForOption(locale, 'additive')}</option>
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
              <span>{t('depthWrite')}</span>
            </label>
          </section>
          <section className="viewer-controls" data-testid="hybrid-bridge-controls">
            <h2>{t('hybridBridge')}</h2>
            <dl className="asset-status">
              <div>
                <dt>{t('statusLabel')}</dt>
                <dd>{labelForOption(locale, hybridBridge.status)}</dd>
              </div>
              <div>
                <dt>{t('particleState')}</dt>
                <dd>{labelForOption(locale, hybridBridge.hasParticleState ? 'bound' : 'none')}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'fallback')}</dt>
                <dd>{labelForOption(locale, hybridBridge.fallbackMode)}</dd>
              </div>
            </dl>
            {hybridBridge.lastError ? (
              <p className="asset-error" role="status">
                {hybridBridge.lastError}
              </p>
            ) : null}
            <label className="quality-row">
              <span>{t('effectBlend')}</span>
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
              <span>{t('scaleMultiplier')}</span>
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
              <span>{t('opacityMultiplier')}</span>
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
              {t('publicApis')}: {hybridBridge.publicApiUsed.length > 0 ? hybridBridge.publicApiUsed.join(', ') : labelForOption(locale, 'pending')}
            </p>
            <p className="file-hint">{t('fallbackHint')}</p>
          </section>
          <section className="viewer-controls" data-testid="scene-preset-panel">
            <h2>{t('presetPanel')}</h2>
            <label className="quality-row">
              <span>{t('presetName')}</span>
              <input
                data-testid="scene-preset-name-input"
                type="text"
                value={scenePresetName}
                onChange={(event) => setScenePresetName(event.currentTarget.value)}
              />
            </label>
            <label className="quality-row">
              <span>{t('presetType')}</span>
              <select
                data-testid="scene-preset-type-select"
                value={scenePresetType}
                onChange={(event) => setScenePresetType(event.currentTarget.value as ScenePresetType)}
              >
                <option value="ui">{labelForScenePresetType(locale, 'ui')}</option>
                <option value="layout">{labelForScenePresetType(locale, 'layout')}</option>
                <option value="render">{labelForScenePresetType(locale, 'render')}</option>
                <option value="particle">{labelForScenePresetType(locale, 'particle')}</option>
                <option value="full">{labelForScenePresetType(locale, 'full')}</option>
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
                    {preset.name} ({labelForScenePresetType(locale, preset.type)})
                  </option>
                ))}
              </select>
            </label>
            <div className="button-row two-up">
              <button type="button" onClick={saveScenePreset} data-testid="scene-preset-save-button">
                {t('savePreset')}
              </button>
              <button type="button" onClick={loadSelectedScenePreset} data-testid="scene-preset-load-button">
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
            <h2>{t('popGraphRuntime')}</h2>
            <dl className="asset-status">
              <div>
                <dt>{uiLabel(locale, 'graph')}</dt>
                <dd>{labelForGraphPreset(locale, popGraph.graphName)}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'compile')}</dt>
                <dd>{labelForOption(locale, popGraph.compileStatus)}</dd>
              </div>
              <div>
                <dt>{uiLabel(locale, 'render')}</dt>
                <dd>{labelForOption(locale, popGraph.summary?.renderMode ?? 'none')}</dd>
              </div>
              <div>
                <dt>{t('source')}</dt>
                <dd>{labelForOption(locale, popGraph.summary?.sourceType ?? 'none')}</dd>
              </div>
            </dl>
            <div className="preset-list" data-testid="builtin-preset-list">
              {builtinGraphPresets.map((preset) => (
                <button
                  type="button"
                  key={preset.id}
                  onClick={() => applyGraphPreset(preset.graphDocument, preset)}
                >
                  {labelForGraphPreset(locale, preset.name)}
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
                {t('applyProceduralGraph')}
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
                {t('applyLoadedSplatGraph')}
              </button>
            </div>
            <div className="button-row two-up">
              <button type="button" onClick={exportGraphPreset}>
                {t('exportGraphPreset')}
              </button>
              <button type="button" onClick={() => importInputRef.current?.click()}>
                {t('importGraphPreset')}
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
                <dt>{uiLabel(locale, 'preset')}</dt>
                <dd>{lastPresetMetadata?.name ? labelForGraphPreset(locale, lastPresetMetadata.name) : labelForOption(locale, 'customNone')}</dd>
              </div>
            </dl>
            <p className="file-hint">{presetStatus}</p>
            <section className="viewer-controls nested-controls" data-testid="project-persistence-controls">
              <h2>{t('sessionPersistence')}</h2>
              <div className="button-row two-up">
                <button type="button" onClick={restoreLastSession}>
                  {t('restoreLastSession')}
                </button>
                <button type="button" onClick={clearSavedSession}>
                  {t('clearSavedSession')}
                </button>
              </div>
              <p className="file-hint">{persistenceStatus}</p>
            </section>
            <div className="button-row two-up">
              <button type="button" onClick={compileGraph}>
                {t('compileGraph')}
              </button>
              <button type="button" onClick={applyGraphPlan}>
                {t('compileApply')}
              </button>
            </div>
            {popGraph.summary ? (
              <p className="file-hint">
                {uiLabel(locale, 'executionPlan')}: {labelForOption(locale, popGraph.summary.simulation)}, {uiLabel(locale, 'render')}={labelForOption(locale, popGraph.summary.renderMode)}
              </p>
            ) : null}
            {popGraph.warnings.length > 0 ? (
              <p className="file-hint">
                {t('warnings')}: {popGraph.warnings.map((warning) => warning.message).join('; ')}
              </p>
            ) : null}
            {popGraph.errors.length > 0 ? (
              <p className="asset-error" role="status">
                {t('errors')}: {popGraph.errors.map((error) => error.message).join('; ')}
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
          <span className="status-pill">{labelForGraphPreset(locale, currentPhase)}</span>
          <span className="status-pill">{labelForOption(locale, activeRenderMode)}</span>
          <span className="status-pill">{labelForOption(locale, particleRenderSettings.renderStyle)}</span>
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

function renderDomainVec3Inputs(
  label: string,
  key: 'position' | 'rotationDegrees' | 'scale',
  value: Vec3State,
  onChange: (key: 'position' | 'rotationDegrees' | 'scale', axis: keyof Vec3State, value: number) => void,
) {
  return (
    <fieldset className="vec3-fieldset" data-testid={`domain-${key}-inputs`}>
      <legend>{label}</legend>
      {(['x', 'y', 'z'] as const).map((axis) => (
        <label className="quality-row" key={axis}>
          <span>{axis.toUpperCase()}</span>
          <input
            type="number"
            step={key === 'rotationDegrees' ? 1 : 0.05}
            value={value[axis]}
            onChange={(event) => onChange(key, axis, Number(event.currentTarget.value))}
            data-testid={`domain-${key}-${axis}`}
          />
        </label>
      ))}
    </fieldset>
  );
}

function previousDomainKeyframeFrame(domain: RenderDomain, frame: number) {
  const previous = [...domain.keyframes]
    .map((keyframe) => keyframe.frame)
    .filter((keyframeFrame) => keyframeFrame < frame)
    .sort((a, b) => b - a)[0];
  return previous ?? domain.keyframes[domain.keyframes.length - 1]?.frame ?? frame;
}

function nextDomainKeyframeFrame(domain: RenderDomain, frame: number) {
  const next = [...domain.keyframes]
    .map((keyframe) => keyframe.frame)
    .filter((keyframeFrame) => keyframeFrame > frame)
    .sort((a, b) => a - b)[0];
  return next ?? domain.keyframes[0]?.frame ?? frame;
}

function rgbToHex(rgb: readonly [number, number, number]) {
  return `#${rgb
    .map((channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

function hexToDomainRgb(hex: string): readonly [number, number, number] {
  const normalized = normalizeHexColor(hex);
  return [
    Number.parseInt(normalized.slice(1, 3), 16) / 255,
    Number.parseInt(normalized.slice(3, 5), 16) / 255,
    Number.parseInt(normalized.slice(5, 7), 16) / 255,
  ];
}

function formatBounds(bounds: ParticleBounds | null, locale: Locale) {
  if (!bounds) {
    return labelForOption(locale, 'none');
  }

  return `${uiLabel(locale, 'center')} ${formatVec3(bounds.center)} / ${uiLabel(locale, 'size')} ${formatVec3(bounds.size)} / ${uiLabel(locale, 'diag')} ${bounds.diagonal.toFixed(3)}`;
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
