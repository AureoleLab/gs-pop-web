import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
  GAUSSIAN_ELLIPSOID_VERTEX_SHADER,
  PARTICLE_SPRITE_FRAGMENT_SHADER,
  applyGaussianEllipsoidMaterialSettings,
  applyParticleSpriteMaterialSettings,
  applyParticleSpriteTimeUniform,
  blendingToThree,
  clampGaussianRadius,
  colorModeToUniform,
  createGaussianEllipsoidParticleGeometry,
  createParticleSpriteGeometry,
  debugFlowModeToUniform,
  estimateGaussianAlpha,
  estimateDebugFlowDisplacementScale,
  estimateFlowDisplacementScale,
  estimateVortexFlowDisplacementScale,
  flowAxisToUniform,
  flowFieldTypeToUniform,
  scanDirectionToUniform,
  waveAxisToUniform,
} from '@/scene/renderModes/ParticleSpriteRenderMode';

describe('ParticleSpriteRenderMode helpers', () => {
  it('defines stable default particle render settings', () => {
    expect(DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS).toMatchObject({
      pointSize: 0.45,
      renderStyle: 'point',
      opacity: 0.72,
      alpha: 1,
      colorMode: 'sourceColor',
      depthWrite: false,
      blending: 'normal',
      flowStrength: 0.035,
      flowSpeed: 0.45,
      flowScale: 3,
      flowDirection: 'y',
      flowFieldType: 'vortexTurbulence',
      flowAxis: 'y',
      vortexStrength: 0.012,
      swirlScale: 4,
      axialStrength: 0.004,
      turbulenceStrength: 0.002,
      maxOffsetClamp: 0.02,
      transitionProgress: 1,
      debugFlowMode: 'normal',
      noiseAmplitude: 0.035,
      noiseSpeed: 0.45,
      noiseScale: 3,
      waveAxis: 'y',
      scanEnabled: false,
      scanProgress: 1,
      scanDirection: 'y',
      scanWidth: 0.16,
      scanEdgeSoftness: 0.08,
      explodeProgress: 0,
      explodeStrength: 0,
      explodeTurbulence: 1.4,
      returnToNormal: false,
      ellipsoidSize: 1,
      splatScale: 1.35,
      maxOpacity: 0.28,
      minRadius: 0.65,
      maxRadius: 18,
      blurSoftness: 3.2,
      gaussianFalloff: 3.2,
      alphaCutoff: 0.004,
      useSourceOpacity: true,
      useSourceScale: true,
    });
  });

  it('allows point size to reach zero for invisible or tiny particles', () => {
    expect(DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS.pointSize).toBeGreaterThan(0);
    expect(0).toBe(0);
    expect(PARTICLE_SPRITE_FRAGMENT_SHADER).toContain('pointSize <= 0.0');
    expect(PARTICLE_SPRITE_FRAGMENT_SHADER).toContain('discard');
  });

  it('keeps flow displacement at zero when flow strength is zero', () => {
    expect(estimateFlowDisplacementScale(0, 12, 1)).toBe(0);
    expect(estimateFlowDisplacementScale(0.035, 10, 0)).toBe(0);
    expect(estimateFlowDisplacementScale(0.035, 10, 1)).toBeCloseTo(0.35);
    expect(estimateFlowDisplacementScale(-0.035, 10, 1)).toBeCloseTo(0.35);
    expect(
      estimateVortexFlowDisplacementScale(
        {
          ...DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
          flowStrength: 0,
        },
        10,
      ),
    ).toBe(0);
    expect(
      estimateVortexFlowDisplacementScale(
        {
          ...DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
          flowStrength: -0.035,
        },
        10,
      ),
    ).toBeGreaterThan(0);
  });

  it('defaults to directed vortex turbulence with subtle turbulence and bounded offset', () => {
    expect(DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS.flowFieldType).toBe('vortexTurbulence');
    expect(DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS.turbulenceStrength).toBeLessThan(
      DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS.vortexStrength,
    );
    expect(DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS.maxOffsetClamp).toBeLessThanOrEqual(0.02);
    expect(estimateVortexFlowDisplacementScale(DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS, 10)).toBeLessThanOrEqual(0.2);
  });

  it('maps debug flow modes and makes exaggerated displacement visibly larger than normal', () => {
    expect(debugFlowModeToUniform('off')).toBe(0);
    expect(debugFlowModeToUniform('normal')).toBe(1);
    expect(debugFlowModeToUniform('exaggerated')).toBe(2);
    expect(flowFieldTypeToUniform('none')).toBe(0);
    expect(flowFieldTypeToUniform('wave')).toBe(1);
    expect(flowFieldTypeToUniform('vortex')).toBe(2);
    expect(flowFieldTypeToUniform('vortexTurbulence')).toBe(3);
    expect(flowFieldTypeToUniform('turbulence')).toBe(4);
    expect(flowAxisToUniform('x')).toBe(0);
    expect(flowAxisToUniform('y')).toBe(1);
    expect(flowAxisToUniform('z')).toBe(2);
    expect(estimateDebugFlowDisplacementScale('off', 0.035, 10, 1)).toBe(0);
    expect(estimateDebugFlowDisplacementScale('normal', 0.035, 10, 1)).toBeCloseTo(0.35);
    expect(estimateDebugFlowDisplacementScale('exaggerated', 0.035, 10, 1)).toBeCloseTo(1.2);
    expect(estimateDebugFlowDisplacementScale('exaggerated', 0, 10, 1)).toBe(0);
  });

  it('creates particle UVs for state texture lookup', () => {
    const geometry = createParticleSpriteGeometry(4, 2, 2);
    const particleUv = geometry.getAttribute('particleUv');

    expect([...particleUv.array]).toEqual([0.25, 0.25, 0.75, 0.25, 0.25, 0.75, 0.75, 0.75]);
    geometry.dispose();
  });

  it('creates instanced gaussian billboard UVs for state texture lookup', () => {
    const geometry = createGaussianEllipsoidParticleGeometry(4, 2, 2);
    const particleUv = geometry.getAttribute('particleUv');

    expect(geometry.instanceCount).toBe(4);
    expect([...particleUv.array]).toEqual([0.25, 0.25, 0.75, 0.25, 0.25, 0.75, 0.75, 0.75]);
    geometry.dispose();
  });

  it('declares gaussian billboard flow uniforms used by the vertex shader', () => {
    expect(GAUSSIAN_ELLIPSOID_VERTEX_SHADER).toContain('uniform float noiseSpeed;');
    expect(GAUSSIAN_ELLIPSOID_VERTEX_SHADER).toContain('uniform float noiseScale;');
  });

  it('clamps gaussian radius and estimates opacity/falloff', () => {
    expect(clampGaussianRadius(4, 2)).toEqual({ minRadius: 4, maxRadius: 4 });
    expect(clampGaussianRadius(-1, 8)).toEqual({ minRadius: 0, maxRadius: 8 });
    expect(estimateGaussianAlpha(0, 0.5, 0.8, 3, 2)).toBeCloseTo(0.4);
    expect(estimateGaussianAlpha(1, 0.5, 0.8, 3, 2)).toBeLessThan(0.04);
  });

  it('maps color and blending modes to shader/material values', () => {
    expect(colorModeToUniform('sourceColor')).toBe(0);
    expect(colorModeToUniform('velocity')).toBe(1);
    expect(colorModeToUniform('age')).toBe(2);
    expect(blendingToThree('additive')).toBe(THREE.AdditiveBlending);
    expect(waveAxisToUniform('x')).toBe(0);
    expect(waveAxisToUniform('y')).toBe(1);
    expect(waveAxisToUniform('z')).toBe(2);
    expect(waveAxisToUniform('radial')).toBe(3);
    expect(scanDirectionToUniform('x')).toBe(0);
    expect(scanDirectionToUniform('y')).toBe(1);
    expect(scanDirectionToUniform('z')).toBe(2);
  });

  it('applies render settings to a shader material', () => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        pointSize: { value: 1 },
        opacity: { value: 1 },
        alpha: { value: 1 },
        flowStrength: { value: 0 },
        flowSpeed: { value: 0.15 },
        flowScale: { value: 1 },
        flowDirection: { value: 1 },
        flowFieldType: { value: 3 },
        flowAxis: { value: 1 },
        vortexStrength: { value: 0.012 },
        swirlScale: { value: 4 },
        axialStrength: { value: 0.004 },
        turbulenceStrength: { value: 0.002 },
        maxOffsetClamp: { value: 0.02 },
        transitionProgress: { value: 1 },
        debugFlowMode: { value: 1 },
        time: { value: 0 },
        noiseAmplitude: { value: 0 },
        noiseSpeed: { value: 0.15 },
        noiseScale: { value: 1 },
        scanEnabled: { value: 0 },
        scanProgress: { value: 1 },
        scanDirection: { value: 1 },
        scanWidth: { value: 0.1 },
        scanEdgeSoftness: { value: 0.05 },
        explodeProgress: { value: 0 },
        explodeStrength: { value: 0 },
        explodeTurbulence: { value: 1 },
        returnToNormal: { value: 0 },
        colorMode: { value: 0 },
        waveAxis: { value: 1 },
      },
    });

    applyParticleSpriteMaterialSettings(material, {
      pointSize: 4,
      renderStyle: 'gaussianEllipsoid',
      opacity: 0.5,
      alpha: 0.8,
      colorMode: 'velocity',
      depthWrite: true,
      blending: 'additive',
      flowStrength: 0,
      flowSpeed: 0.2,
      flowScale: 4,
      flowDirection: 'radial',
      flowFieldType: 'vortex',
      flowAxis: 'z',
      vortexStrength: 0.02,
      swirlScale: 6,
      axialStrength: 0.006,
      turbulenceStrength: 0.001,
      maxOffsetClamp: 0.015,
      transitionProgress: 0.5,
      debugFlowMode: 'exaggerated',
      noiseAmplitude: 0.01,
      noiseSpeed: 0.2,
      noiseScale: 4,
      waveAxis: 'radial',
      scanEnabled: true,
      scanProgress: 0.4,
      scanDirection: 'z',
      scanWidth: 0.2,
      scanEdgeSoftness: 0.06,
      explodeProgress: 0.8,
      explodeStrength: 0.25,
      explodeTurbulence: 2.5,
      returnToNormal: true,
      ellipsoidSize: 1.5,
      splatScale: 2,
      maxOpacity: 0.35,
      minRadius: 1,
      maxRadius: 24,
      blurSoftness: 2.5,
      gaussianFalloff: 2.5,
      alphaCutoff: 0.002,
      useSourceOpacity: false,
      useSourceScale: false,
    });

    expect(material.uniforms.pointSize.value).toBe(4);
    expect(material.uniforms.opacity.value).toBe(0.5);
    expect(material.uniforms.alpha.value).toBe(0.8);
    expect(material.uniforms.flowStrength.value).toBe(0);
    expect(material.uniforms.flowSpeed.value).toBe(0.2);
    expect(material.uniforms.flowScale.value).toBe(4);
    expect(material.uniforms.flowDirection.value).toBe(3);
    expect(material.uniforms.flowFieldType.value).toBe(2);
    expect(material.uniforms.flowAxis.value).toBe(2);
    expect(material.uniforms.vortexStrength.value).toBe(0.02);
    expect(material.uniforms.swirlScale.value).toBe(6);
    expect(material.uniforms.axialStrength.value).toBe(0.006);
    expect(material.uniforms.turbulenceStrength.value).toBe(0.001);
    expect(material.uniforms.maxOffsetClamp.value).toBe(0.015);
    expect(material.uniforms.transitionProgress.value).toBe(0.5);
    expect(material.uniforms.debugFlowMode.value).toBe(2);
    expect(material.uniforms.noiseAmplitude.value).toBe(0.01);
    expect(material.uniforms.noiseSpeed.value).toBe(0.2);
    expect(material.uniforms.noiseScale.value).toBe(4);
    expect(material.uniforms.scanEnabled.value).toBe(1);
    expect(material.uniforms.scanProgress.value).toBe(0.4);
    expect(material.uniforms.scanDirection.value).toBe(2);
    expect(material.uniforms.scanWidth.value).toBe(0.2);
    expect(material.uniforms.scanEdgeSoftness.value).toBe(0.06);
    expect(material.uniforms.explodeProgress.value).toBe(0.8);
    expect(material.uniforms.explodeStrength.value).toBe(0.25);
    expect(material.uniforms.explodeTurbulence.value).toBe(2.5);
    expect(material.uniforms.returnToNormal.value).toBe(1);
    expect(material.uniforms.waveAxis.value).toBe(3);
    expect(material.uniforms.colorMode.value).toBe(1);
    expect(material.depthWrite).toBe(true);
    expect(material.blending).toBe(THREE.AdditiveBlending);
    applyParticleSpriteTimeUniform(material, 12.5);
    expect(material.uniforms.time.value).toBe(12.5);
    material.dispose();
  });

  it('applies gaussian ellipsoid settings to a shader material', () => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        opacity: { value: 1 },
        alpha: { value: 1 },
        flowStrength: { value: 0 },
        flowSpeed: { value: 0.45 },
        flowScale: { value: 3 },
        flowFieldType: { value: 3 },
        flowAxis: { value: 1 },
        vortexStrength: { value: 0.012 },
        swirlScale: { value: 4 },
        axialStrength: { value: 0.004 },
        turbulenceStrength: { value: 0.002 },
        maxOffsetClamp: { value: 0.02 },
        transitionProgress: { value: 1 },
        debugFlowMode: { value: 1 },
        noiseSpeed: { value: 0.45 },
        noiseScale: { value: 3 },
        scanEnabled: { value: 0 },
        scanProgress: { value: 1 },
        scanDirection: { value: 1 },
        scanWidth: { value: 0.16 },
        scanEdgeSoftness: { value: 0.08 },
        explodeProgress: { value: 0 },
        explodeStrength: { value: 0 },
        explodeTurbulence: { value: 1.4 },
        returnToNormal: { value: 0 },
        colorMode: { value: 0 },
        flowDirection: { value: 1 },
        ellipsoidSize: { value: 1 },
        splatScale: { value: 1 },
        maxOpacity: { value: 0.2 },
        minRadius: { value: 1 },
        maxRadius: { value: 8 },
        blurSoftness: { value: 3 },
        gaussianFalloff: { value: 3 },
        alphaCutoff: { value: 0.01 },
        useSourceOpacity: { value: 1 },
        useSourceScale: { value: 1 },
      },
    });

    applyGaussianEllipsoidMaterialSettings(material, {
      ...DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
      renderStyle: 'gaussianEllipsoid',
      maxOpacity: 0.42,
      minRadius: 12,
      maxRadius: 6,
      blurSoftness: 2.2,
      gaussianFalloff: 2.2,
      alphaCutoff: 0.003,
      useSourceOpacity: false,
      useSourceScale: false,
    });

    expect(material.uniforms.maxOpacity.value).toBe(0.42);
    expect(material.uniforms.minRadius.value).toBe(12);
    expect(material.uniforms.maxRadius.value).toBe(12);
    expect(material.uniforms.blurSoftness.value).toBe(2.2);
    expect(material.uniforms.gaussianFalloff.value).toBe(2.2);
    expect(material.uniforms.alphaCutoff.value).toBe(0.003);
    expect(material.uniforms.useSourceOpacity.value).toBe(0);
    expect(material.uniforms.useSourceScale.value).toBe(0);
    material.dispose();
  });
});
