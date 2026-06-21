import type { ActiveRenderMode } from '@/app/store/useAppStore';

export type GsParticleTransitionMode = 'gs' | 'toParticle' | 'particle' | 'toGs';

export type GsParticleTransitionState = {
  readonly mode: GsParticleTransitionMode;
  readonly progress: number;
  readonly duration: number;
  readonly elapsed: number;
  readonly isTransitioning: boolean;
  readonly targetRenderMode: ActiveRenderMode;
};

export const DEFAULT_GS_PARTICLE_TRANSITION_DURATION = 0.8;

export function createInitialGsParticleTransitionState(
  duration = DEFAULT_GS_PARTICLE_TRANSITION_DURATION,
): GsParticleTransitionState {
  return {
    mode: 'gs',
    progress: 0,
    duration,
    elapsed: 0,
    isTransitioning: false,
    targetRenderMode: 'gaussian',
  };
}

export class GsParticleTransitionController {
  private state: GsParticleTransitionState;

  constructor(initialState: GsParticleTransitionState = createInitialGsParticleTransitionState()) {
    this.state = clampTransitionState(initialState);
  }

  getState() {
    return this.state;
  }

  convertToParticles(duration = this.state.duration) {
    this.state = {
      mode: 'toParticle',
      progress: 0,
      duration: sanitizeDuration(duration),
      elapsed: 0,
      isTransitioning: true,
      targetRenderMode: 'particle',
    };
    return this.state;
  }

  backToGs(duration = this.state.duration) {
    this.state = {
      mode: 'toGs',
      progress: 1,
      duration: sanitizeDuration(duration),
      elapsed: 0,
      isTransitioning: true,
      targetRenderMode: 'gaussian',
    };
    return this.state;
  }

  update(deltaSeconds: number) {
    if (!this.state.isTransitioning) {
      return this.state;
    }

    const elapsed = Math.max(0, this.state.elapsed + Math.max(0, deltaSeconds));
    const linearProgress = clamp01(elapsed / this.state.duration);

    if (this.state.mode === 'toParticle') {
      this.state = {
        ...this.state,
        elapsed,
        progress: linearProgress,
        isTransitioning: linearProgress < 1,
        mode: linearProgress >= 1 ? 'particle' : 'toParticle',
        targetRenderMode: 'particle',
      };
      return this.state;
    }

    this.state = {
      ...this.state,
      elapsed,
      progress: 1 - linearProgress,
      isTransitioning: linearProgress < 1,
      mode: linearProgress >= 1 ? 'gs' : 'toGs',
      targetRenderMode: linearProgress >= 1 ? 'gaussian' : 'particle',
    };
    return this.state;
  }

  finish() {
    this.state =
      this.state.mode === 'toGs'
        ? {
            ...this.state,
            mode: 'gs',
            progress: 0,
            elapsed: this.state.duration,
            isTransitioning: false,
            targetRenderMode: 'gaussian',
          }
        : {
            ...this.state,
            mode: 'particle',
            progress: 1,
            elapsed: this.state.duration,
            isTransitioning: false,
            targetRenderMode: 'particle',
          };
    return this.state;
  }
}

export function createConvertToParticlesRenderSettings() {
  return {
    pointSize: 0.45,
    opacity: 0.72,
    flowStrength: 0.035,
    flowSpeed: 0.45,
    flowScale: 3,
    flowDirection: 'y' as const,
    flowFieldType: 'vortexTurbulence' as const,
    flowAxis: 'y' as const,
    vortexStrength: 0.012,
    swirlScale: 4,
    axialStrength: 0.004,
    turbulenceStrength: 0.002,
    maxOffsetClamp: 0.02,
    transitionProgress: 1,
    debugFlowMode: 'normal' as const,
    noiseAmplitude: 0.035,
    noiseSpeed: 0.45,
    noiseScale: 3,
    waveAxis: 'y' as const,
  };
}

export function createBackToGsRenderSettings() {
  return {
    transitionProgress: 0,
    debugFlowMode: 'off' as const,
    flowStrength: 0,
    noiseAmplitude: 0,
  };
}

function clampTransitionState(state: GsParticleTransitionState): GsParticleTransitionState {
  return {
    ...state,
    progress: clamp01(state.progress),
    duration: sanitizeDuration(state.duration),
    elapsed: Math.max(0, state.elapsed),
  };
}

function sanitizeDuration(duration: number) {
  return Number.isFinite(duration) && duration > 0 ? duration : DEFAULT_GS_PARTICLE_TRANSITION_DURATION;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}
