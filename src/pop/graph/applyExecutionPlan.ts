import type { GraphExecutionPlan, GraphPlanSourceType } from '@/pop/graph/ExecutionPlan';

export type ExecutionPlanApplicationSummary = {
  readonly graphName: string;
  readonly sourceType: GraphPlanSourceType | 'none';
  readonly renderMode: string;
  readonly simulation: string;
};

export type ExecutionPlanTarget = {
  setActiveRenderMode(mode: 'gaussian' | 'particle' | 'debug' | 'hybrid'): void;
  setGpuSimulationPlaying(isPlaying: boolean): void;
  setGpuSimulationForces(forces: Partial<{ gravityStrength: number; radialStrength: number }>): void;
  setGpuSimulationDrag(drag: number): void;
  setGpuSimulationMotionMode(mode: 'simulate' | 'staticModel'): void;
  setParticleRenderSettings(
    settings: Partial<{
      pointSize: number;
      renderStyle: 'point' | 'gaussianEllipsoid';
      opacity: number;
      flowStrength: number;
      flowSpeed: number;
      flowScale: number;
      flowDirection: 'x' | 'y' | 'z' | 'radial';
      flowFieldType: 'none' | 'wave' | 'vortex' | 'vortexTurbulence' | 'turbulence';
      flowAxis: 'x' | 'y' | 'z';
      vortexStrength: number;
      swirlScale: number;
      axialStrength: number;
      turbulenceStrength: number;
      maxOffsetClamp: number;
      transitionProgress: number;
      debugFlowMode: 'off' | 'normal' | 'exaggerated';
      noiseAmplitude: number;
      noiseSpeed: number;
      noiseScale: number;
      waveAxis: 'x' | 'y' | 'z' | 'radial';
      ellipsoidSize: number;
      splatScale: number;
      maxOpacity: number;
      minRadius: number;
      maxRadius: number;
      blurSoftness: number;
      gaussianFalloff: number;
      alphaCutoff: number;
      useSourceOpacity: boolean;
      useSourceScale: boolean;
    }>,
  ): void;
  setParticleSourceMaxParticles(maxParticles: number): void;
  requestUseLoadedSplatAsParticles(): void;
  requestResetParticlesToProcedural(): void;
  setHybridBridgeSettings(
    settings: Partial<{
      effectBlend: number;
      scaleMultiplier: number;
      opacityMultiplier: number;
    }>,
  ): void;
};

export function applyExecutionPlan(
  plan: GraphExecutionPlan,
  target: ExecutionPlanTarget,
): ExecutionPlanApplicationSummary {
  if (plan.source) {
    target.setParticleSourceMaxParticles(plan.source.maxParticles);

    if (plan.source.type === 'loaded-splat') {
      target.requestUseLoadedSplatAsParticles();
    } else {
      target.requestResetParticlesToProcedural();
    }
  }

  const forceSettings: Partial<{ gravityStrength: number; radialStrength: number }> = {};

  if (typeof plan.simulation.gravityStrength === 'number') {
    forceSettings.gravityStrength = plan.simulation.gravityStrength;
  }

  if (typeof plan.simulation.radialStrength === 'number') {
    forceSettings.radialStrength = plan.simulation.radialStrength;
  }

  target.setGpuSimulationForces(forceSettings);

  if (typeof plan.simulation.drag === 'number') {
    target.setGpuSimulationDrag(plan.simulation.drag);
  }

  if (typeof plan.simulation.isPlaying === 'boolean') {
    target.setGpuSimulationPlaying(plan.simulation.isPlaying);
  }

  if (plan.simulation.motionMode === 'simulate' || plan.simulation.motionMode === 'staticModel') {
    target.setGpuSimulationMotionMode(plan.simulation.motionMode);
  }

  const particleSettings: Partial<{
    pointSize: number;
    renderStyle: 'point' | 'gaussianEllipsoid';
    opacity: number;
    flowStrength: number;
    flowSpeed: number;
    flowScale: number;
    flowDirection: 'x' | 'y' | 'z' | 'radial';
    flowFieldType: 'none' | 'wave' | 'vortex' | 'vortexTurbulence' | 'turbulence';
    flowAxis: 'x' | 'y' | 'z';
    vortexStrength: number;
    swirlScale: number;
    axialStrength: number;
    turbulenceStrength: number;
    maxOffsetClamp: number;
    transitionProgress: number;
    debugFlowMode: 'off' | 'normal' | 'exaggerated';
    noiseAmplitude: number;
    noiseSpeed: number;
    noiseScale: number;
    waveAxis: 'x' | 'y' | 'z' | 'radial';
    ellipsoidSize: number;
    splatScale: number;
    maxOpacity: number;
    minRadius: number;
    maxRadius: number;
    blurSoftness: number;
    gaussianFalloff: number;
    alphaCutoff: number;
    useSourceOpacity: boolean;
    useSourceScale: boolean;
  }> = {};

  if (plan.render.renderStyle === 'point' || plan.render.renderStyle === 'gaussianEllipsoid') {
    particleSettings.renderStyle = plan.render.renderStyle;
  }

  if (typeof plan.render.pointSize === 'number') {
    particleSettings.pointSize = plan.render.pointSize;
  }

  if (typeof plan.render.opacity === 'number') {
    particleSettings.opacity = plan.render.opacity;
  }

  if (typeof plan.render.flowStrength === 'number') {
    particleSettings.flowStrength = plan.render.flowStrength;
    particleSettings.noiseAmplitude = plan.render.flowStrength;
  }

  if (typeof plan.render.flowSpeed === 'number') {
    particleSettings.flowSpeed = plan.render.flowSpeed;
    particleSettings.noiseSpeed = plan.render.flowSpeed;
  }

  if (typeof plan.render.flowScale === 'number') {
    particleSettings.flowScale = plan.render.flowScale;
    particleSettings.noiseScale = plan.render.flowScale;
  }

  if (
    plan.render.flowDirection === 'x' ||
    plan.render.flowDirection === 'y' ||
    plan.render.flowDirection === 'z' ||
    plan.render.flowDirection === 'radial'
  ) {
    particleSettings.flowDirection = plan.render.flowDirection;
    particleSettings.waveAxis = plan.render.flowDirection;
  }

  if (
    plan.render.flowFieldType === 'none' ||
    plan.render.flowFieldType === 'wave' ||
    plan.render.flowFieldType === 'vortex' ||
    plan.render.flowFieldType === 'vortexTurbulence' ||
    plan.render.flowFieldType === 'turbulence'
  ) {
    particleSettings.flowFieldType = plan.render.flowFieldType;
  }

  if (plan.render.flowAxis === 'x' || plan.render.flowAxis === 'y' || plan.render.flowAxis === 'z') {
    particleSettings.flowAxis = plan.render.flowAxis;
  }

  if (typeof plan.render.vortexStrength === 'number') {
    particleSettings.vortexStrength = plan.render.vortexStrength;
  }

  if (typeof plan.render.swirlScale === 'number') {
    particleSettings.swirlScale = plan.render.swirlScale;
  }

  if (typeof plan.render.axialStrength === 'number') {
    particleSettings.axialStrength = plan.render.axialStrength;
  }

  if (typeof plan.render.turbulenceStrength === 'number') {
    particleSettings.turbulenceStrength = plan.render.turbulenceStrength;
  }

  if (typeof plan.render.maxOffsetClamp === 'number') {
    particleSettings.maxOffsetClamp = plan.render.maxOffsetClamp;
  }

  if (typeof plan.render.transitionProgress === 'number') {
    particleSettings.transitionProgress = plan.render.transitionProgress;
  }

  if (
    plan.render.debugFlowMode === 'off' ||
    plan.render.debugFlowMode === 'normal' ||
    plan.render.debugFlowMode === 'exaggerated'
  ) {
    particleSettings.debugFlowMode = plan.render.debugFlowMode;
  }

  if (typeof plan.render.noiseAmplitude === 'number') {
    particleSettings.noiseAmplitude = plan.render.noiseAmplitude;
    particleSettings.flowStrength ??= plan.render.noiseAmplitude;
  }

  if (typeof plan.render.noiseSpeed === 'number') {
    particleSettings.noiseSpeed = plan.render.noiseSpeed;
    particleSettings.flowSpeed ??= plan.render.noiseSpeed;
  }

  if (typeof plan.render.noiseScale === 'number') {
    particleSettings.noiseScale = plan.render.noiseScale;
    particleSettings.flowScale ??= plan.render.noiseScale;
  }

  if (
    plan.render.waveAxis === 'x' ||
    plan.render.waveAxis === 'y' ||
    plan.render.waveAxis === 'z' ||
    plan.render.waveAxis === 'radial'
  ) {
    particleSettings.waveAxis = plan.render.waveAxis;
    particleSettings.flowDirection ??= plan.render.waveAxis;
  }

  if (typeof plan.render.ellipsoidSize === 'number') {
    particleSettings.ellipsoidSize = plan.render.ellipsoidSize;
  }

  if (typeof plan.render.splatScale === 'number') {
    particleSettings.splatScale = plan.render.splatScale;
  }

  if (typeof plan.render.maxOpacity === 'number') {
    particleSettings.maxOpacity = plan.render.maxOpacity;
  }

  if (typeof plan.render.minRadius === 'number') {
    particleSettings.minRadius = plan.render.minRadius;
  }

  if (typeof plan.render.maxRadius === 'number') {
    particleSettings.maxRadius = plan.render.maxRadius;
  }

  if (typeof plan.render.blurSoftness === 'number') {
    particleSettings.blurSoftness = plan.render.blurSoftness;
  }

  if (typeof plan.render.gaussianFalloff === 'number') {
    particleSettings.gaussianFalloff = plan.render.gaussianFalloff;
  }

  if (typeof plan.render.alphaCutoff === 'number') {
    particleSettings.alphaCutoff = plan.render.alphaCutoff;
  }

  if (typeof plan.render.useSourceOpacity === 'boolean') {
    particleSettings.useSourceOpacity = plan.render.useSourceOpacity;
  }

  if (typeof plan.render.useSourceScale === 'boolean') {
    particleSettings.useSourceScale = plan.render.useSourceScale;
  }

  target.setParticleRenderSettings(particleSettings);

  const hybridSettings: Partial<{
    effectBlend: number;
    scaleMultiplier: number;
    opacityMultiplier: number;
  }> = {};

  if (typeof plan.render.effectBlend === 'number') {
    hybridSettings.effectBlend = plan.render.effectBlend;
  }

  if (typeof plan.render.scaleMultiplier === 'number') {
    hybridSettings.scaleMultiplier = plan.render.scaleMultiplier;
  }

  if (typeof plan.render.opacityMultiplier === 'number') {
    hybridSettings.opacityMultiplier = plan.render.opacityMultiplier;
  }

  target.setHybridBridgeSettings(hybridSettings);

  if (plan.render.mode) {
    target.setActiveRenderMode(plan.render.mode);
  }

  return summarizeExecutionPlan(plan);
}

export function summarizeExecutionPlan(plan: GraphExecutionPlan): ExecutionPlanApplicationSummary {
  return {
    graphName: plan.graphName,
    sourceType: plan.source?.type ?? 'none',
    renderMode: plan.render.mode ?? 'unchanged',
    simulation: [
      `gravity=${formatNumber(plan.simulation.gravityStrength)}`,
      `attractor=${formatNumber(plan.simulation.radialStrength)}`,
      `drag=${formatNumber(plan.simulation.drag)}`,
      `mode=${plan.simulation.motionMode ?? 'unchanged'}`,
    ].join(', '),
  };
}

function formatNumber(value: number | undefined) {
  return typeof value === 'number' ? value.toFixed(2) : 'unchanged';
}
