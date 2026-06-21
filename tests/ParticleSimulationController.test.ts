import { describe, expect, it, vi } from 'vitest';
import { ParticleSimulationController } from '@/pop/gpu/ParticleSimulationController';

describe('ParticleSimulationController static model mode', () => {
  it('does not execute force, integrate, or life passes in staticModel mode', () => {
    const controller = Object.create(ParticleSimulationController.prototype) as any;

    controller.isReady = true;
    controller.lastError = 'previous';
    controller.settings = {
      isPlaying: true,
      gravityStrength: 0,
      radialStrength: 0,
      drag: 0,
      motionMode: 'staticModel',
    };
    controller.forcePass = { execute: vi.fn() };
    controller.integratePass = { execute: vi.fn() };
    controller.lifePass = { execute: vi.fn() };

    controller.step(1 / 60);

    expect(controller.forcePass.execute).not.toHaveBeenCalled();
    expect(controller.integratePass.execute).not.toHaveBeenCalled();
    expect(controller.lifePass.execute).not.toHaveBeenCalled();
    expect(controller.lastError).toBeNull();
  });

  it('keeps simulate mode available for explicit physics presets', () => {
    const controller = Object.create(ParticleSimulationController.prototype) as any;

    controller.isReady = true;
    controller.settings = {
      isPlaying: true,
      gravityStrength: 0,
      radialStrength: 0,
      drag: 0,
      motionMode: 'simulate',
    };
    controller.forcePass = { execute: vi.fn() };
    controller.integratePass = { execute: vi.fn() };
    controller.lifePass = { execute: vi.fn() };
    controller.lastError = null;

    controller.step(1 / 60);

    expect(controller.forcePass.execute).toHaveBeenCalledOnce();
    expect(controller.integratePass.execute).toHaveBeenCalledOnce();
    expect(controller.lifePass.execute).toHaveBeenCalledOnce();
  });
});
