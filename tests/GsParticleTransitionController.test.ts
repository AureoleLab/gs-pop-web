import { describe, expect, it } from 'vitest';
import {
  GsParticleTransitionController,
  createBackToGsRenderSettings,
  createConvertToParticlesRenderSettings,
  createInitialGsParticleTransitionState,
} from '@/scene/transitions/GsParticleTransitionController';

describe('GsParticleTransitionController', () => {
  it('transitions from GS to particle mode with clamped progress', () => {
    const controller = new GsParticleTransitionController(createInitialGsParticleTransitionState(1));

    expect(controller.convertToParticles()).toMatchObject({
      mode: 'toParticle',
      progress: 0,
      targetRenderMode: 'particle',
      isTransitioning: true,
    });
    expect(controller.update(0.5)).toMatchObject({ mode: 'toParticle', progress: 0.5 });
    expect(controller.update(0.5)).toMatchObject({
      mode: 'particle',
      progress: 1,
      isTransitioning: false,
      targetRenderMode: 'particle',
    });
  });

  it('returns from particle mode to GS mode', () => {
    const controller = new GsParticleTransitionController(createInitialGsParticleTransitionState(1));
    controller.convertToParticles();
    controller.finish();

    expect(controller.backToGs()).toMatchObject({
      mode: 'toGs',
      progress: 1,
      targetRenderMode: 'gaussian',
    });
    expect(controller.update(1)).toMatchObject({
      mode: 'gs',
      progress: 0,
      isTransitioning: false,
      targetRenderMode: 'gaussian',
    });
  });

  it('uses safe no-physics render settings for convert/back actions', () => {
    expect(createConvertToParticlesRenderSettings()).toMatchObject({
      pointSize: 0.45,
      opacity: 0.72,
      flowStrength: 0.035,
      flowSpeed: 0.45,
      flowScale: 3,
      flowDirection: 'y',
      flowFieldType: 'vortexTurbulence',
      flowAxis: 'y',
      vortexStrength: 0.012,
      axialStrength: 0.004,
      turbulenceStrength: 0.002,
      maxOffsetClamp: 0.02,
      transitionProgress: 1,
      debugFlowMode: 'normal',
    });
    expect(createBackToGsRenderSettings()).toMatchObject({
      flowStrength: 0,
      noiseAmplitude: 0,
      transitionProgress: 0,
    });
  });
});
