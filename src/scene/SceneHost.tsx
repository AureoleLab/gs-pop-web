import { useEffect, useRef } from 'react';
import { useAppStore } from '@/app/store/useAppStore';
import { createThreeRuntime } from '@/scene/createThreeRuntime';
import { forceFieldFromModelTransform } from '@/interaction/ViewportGizmoState';

export function SceneHost() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;

    if (!host) {
      return;
    }

    const runtime = createThreeRuntime({
      host,
      onFrame: (stats) => useAppStore.getState().setFrameStats(stats),
      onSimulationStatus: (status) =>
        useAppStore.getState().setGpuSimulationStatus({
          particleCount: status.particleCount,
          textureWidth: status.textureSize.width,
          textureHeight: status.textureSize.height,
          memoryEstimate: status.memoryEstimate,
          isReady: status.isReady,
          lastError: status.lastError,
        }),
      onParticleSourceStatus: (status) =>
        useAppStore.getState().setParticleSourceStatus({
          sourceType: status.sourceType,
          status: status.status,
          splatCount: status.splatCount,
          particleCount: status.particleCount,
          mappingMode: status.mappingMode,
          sourceBounds: status.sourceBounds,
          particleBounds: status.particleBounds,
          message: status.message,
        }),
      onHybridStatus: (status) => useAppStore.getState().setHybridBridgeStatus(status),
      onViewportTransformUpdate: (update) => {
        const store = useAppStore.getState();

        if (update.target === 'force-field') {
          store.setForceField(
            forceFieldFromModelTransform(store.viewportEditor.forceField, update.transform),
          );
          return;
        }

        if (update.target === 'render-domain') {
          store.updateSelectedRenderDomainTransform(update.transform);
          return;
        }

        store.setModelTransform(update.transform);
      },
    });

    runtime.applyQuality(useAppStore.getState().viewerQuality);
    runtime.setParticleSimulationSettings(useAppStore.getState().gpuSimulation);
    runtime.setParticleRenderSettings(useAppStore.getState().particleRenderSettings);
    runtime.setNavigationSettings(useAppStore.getState().navigation);
    runtime.setModelTransform(useAppStore.getState().modelTransform);
    runtime.setSceneCollection(useAppStore.getState().sceneCollection);
    runtime.setViewportEditorState(useAppStore.getState().viewportEditor);
    runtime.setRenderDomains(useAppStore.getState().renderDomains);
    runtime.setHybridRenderSettings(useAppStore.getState().hybridBridge);
    runtime.setRenderMode(useAppStore.getState().activeRenderMode);

    const unsubscribe = useAppStore.subscribe((state, previousState) => {
      if (state.viewerQuality !== previousState.viewerQuality) {
        runtime.applyQuality(state.viewerQuality);
      }

      if (state.gpuSimulation !== previousState.gpuSimulation) {
        runtime.setParticleSimulationSettings({
          isPlaying: state.gpuSimulation.isPlaying,
          gravityStrength: state.gpuSimulation.gravityStrength,
          radialStrength: state.gpuSimulation.radialStrength,
          wind: state.gpuSimulation.wind,
          vortexStrength: state.gpuSimulation.vortexStrength,
          vortexAxis: state.gpuSimulation.vortexAxis,
          curlStrength: state.gpuSimulation.curlStrength,
          turbulenceStrength: state.gpuSimulation.turbulenceStrength,
          restSpringStrength: state.gpuSimulation.restSpringStrength,
          dampingStrength: state.gpuSimulation.dampingStrength,
          maxDisplacement: state.gpuSimulation.maxDisplacement,
          drag: state.gpuSimulation.drag,
          motionMode: state.gpuSimulation.motionMode,
        });

        if (state.gpuSimulation.resetRequestId !== previousState.gpuSimulation.resetRequestId) {
          runtime.resetParticleSimulation();
        }

        if (state.gpuSimulation.stepRequestId !== previousState.gpuSimulation.stepRequestId) {
          runtime.stepParticleSimulation();
        }
      }

      if (state.particleRenderSettings !== previousState.particleRenderSettings) {
        runtime.setParticleRenderSettings(state.particleRenderSettings);
      }

      if (state.navigation !== previousState.navigation) {
        runtime.setNavigationSettings(state.navigation);
      }

      if (state.cameraResetRequestId !== previousState.cameraResetRequestId) {
        runtime.resetCamera();
      }

      if (state.modelTransform !== previousState.modelTransform) {
        runtime.setModelTransform(state.modelTransform);
      }

      if (state.sceneCollection !== previousState.sceneCollection) {
        runtime.setSceneCollection(state.sceneCollection);
      }

      if (state.viewportEditor !== previousState.viewportEditor) {
        runtime.setViewportEditorState(state.viewportEditor);
      }

      if (state.renderDomains !== previousState.renderDomains) {
        runtime.setRenderDomains(state.renderDomains);
      }

      if (
        state.hybridBridge.effectBlend !== previousState.hybridBridge.effectBlend ||
        state.hybridBridge.scaleMultiplier !== previousState.hybridBridge.scaleMultiplier ||
        state.hybridBridge.opacityMultiplier !== previousState.hybridBridge.opacityMultiplier
      ) {
        runtime.setHybridRenderSettings({
          effectBlend: state.hybridBridge.effectBlend,
          scaleMultiplier: state.hybridBridge.scaleMultiplier,
          opacityMultiplier: state.hybridBridge.opacityMultiplier,
        });
      }

      if (
        state.particleSource.useLoadedRequestId !== previousState.particleSource.useLoadedRequestId
      ) {
        const asset = state.currentSplatAsset;

        if (!asset) {
          useAppStore.getState().setParticleSourceStatus({
            sourceType: 'unsupported',
            status: 'unsupported',
            message: 'Load or choose a splat asset before using it as particles.',
          });
        } else {
          runtime.useSplatAssetAsParticleSource(asset, state.particleSource.maxParticles);
        }
      }

      if (
        state.particleSource.resetProceduralRequestId !== previousState.particleSource.resetProceduralRequestId
      ) {
        runtime.resetParticleSourceToProcedural();
      }

      if (state.popLab.applyRequestId !== previousState.popLab.applyRequestId) {
        if (state.popLab.sourceType === 'loadedSplat') {
          const asset = state.currentSplatAsset;

          if (!asset) {
            useAppStore.getState().setParticleSourceStatus({
              sourceType: 'unsupported',
              status: 'unsupported',
              message: 'Load a PLY splat before applying POP Lab LoadedSplat.',
            });
          } else {
            runtime.useSplatAssetAsParticleSource(asset, state.particleSource.maxParticles);
          }
        } else {
          runtime.setPopLabParticleSource(state.popLab.sourceType, state.popLab.particleCount);
        }
      }

      if (state.activeRenderMode !== previousState.activeRenderMode) {
        runtime.setRenderMode(state.activeRenderMode);
      }

      if (state.currentSplatAsset?.id === previousState.currentSplatAsset?.id) {
        return;
      }

      const asset = state.currentSplatAsset;

      if (!asset) {
        runtime.clearSplatAsset();
        return;
      }

      const store = useAppStore.getState();
      store.setSplatAssetStatus(asset.id, 'loading');
      runtime
        .loadSplatAsset(asset)
        .then((result) => {
          const currentAsset = useAppStore.getState().currentSplatAsset;

          if (currentAsset?.id !== asset.id) {
            return;
          }

          useAppStore.getState().setSplatAssetStatus(asset.id, 'loaded');
          useAppStore.getState().setCurrentSplatCount(result.splatCount);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') {
            return;
          }

          const message = error instanceof Error ? error.message : 'Failed to load splat asset.';
          const currentAsset = useAppStore.getState().currentSplatAsset;

          if (currentAsset?.id !== asset.id) {
            return;
          }

          useAppStore.getState().setSplatAssetStatus(asset.id, 'error', message);
          useAppStore.getState().setCurrentSplatCount(null);
        });
    });

    return () => {
      unsubscribe();
      runtime.dispose();
    };
  }, []);

  return <div ref={hostRef} className="scene-host" data-testid="scene-host" />;
}
