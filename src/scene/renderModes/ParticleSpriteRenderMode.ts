import * as THREE from 'three';
import type { ParticleSimulationController } from '@/pop/gpu/ParticleSimulationController';
import type { RenderMode, RenderModeLifecycleContext } from '@/scene/renderModes/RenderMode';
import {
  MAX_RENDER_DOMAINS,
  evaluateRenderDomains,
  renderDomainToMatrix,
  sortRenderDomainsForShader,
  type RenderDomainState,
} from '@/scene/renderDomains';

export class ParticleSpriteRenderMode implements RenderMode {
  readonly id = 'particle';
  readonly label = 'Particle Sprites';
  readonly points: THREE.Group;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly gaussianGeometry: THREE.InstancedBufferGeometry;
  private readonly gaussianMaterial: THREE.ShaderMaterial;
  private readonly pointCloud: THREE.Points;
  private readonly gaussianEllipsoids: THREE.Mesh;
  private settings: ParticleSpriteRenderSettings;

  constructor(private readonly simulation: ParticleSimulationController, settings: Partial<ParticleSpriteRenderSettings> = {}) {
    this.settings = {
      ...DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
      ...settings,
    };
    this.geometry = createParticleSpriteGeometry(
      simulation.particleCount,
      simulation.state.width,
      simulation.state.height,
    );
    this.material = createParticleSpriteMaterial(simulation, this.settings);
    this.gaussianGeometry = createGaussianEllipsoidParticleGeometry(
      simulation.particleCount,
      simulation.state.width,
      simulation.state.height,
    );
    this.gaussianMaterial = createGaussianEllipsoidParticleMaterial(simulation, this.settings);
    this.pointCloud = new THREE.Points(this.geometry, this.material);
    this.pointCloud.name = 'ParticleSpriteRenderModePointCloud';
    this.gaussianEllipsoids = new THREE.Mesh(this.gaussianGeometry, this.gaussianMaterial);
    this.gaussianEllipsoids.name = 'ParticleSpriteRenderModeGaussianEllipsoids';
    this.pointCloud.frustumCulled = false;
    this.gaussianEllipsoids.frustumCulled = false;
    this.points = new THREE.Group();
    this.points.name = 'ParticleSpriteRenderMode';
    this.points.add(this.pointCloud, this.gaussianEllipsoids);
    this.points.visible = false;
    applyParticleSpriteObjectVisibility(this.pointCloud, this.gaussianEllipsoids, this.settings.renderStyle);
  }

  mount(_context: RenderModeLifecycleContext) {
    this.points.visible = true;
  }

  updateTextures() {
    this.material.uniforms.positionTexture.value = this.simulation.positionTexture;
    this.material.uniforms.colorTexture.value = this.simulation.colorTexture;
    this.material.uniforms.velocityTexture.value = this.simulation.state.targets.velocityLife.read.texture;
    this.material.uniforms.metadataTexture.value = this.simulation.state.targets.metadata.read.texture;
    this.gaussianMaterial.uniforms.positionTexture.value = this.simulation.positionTexture;
    this.gaussianMaterial.uniforms.colorTexture.value = this.simulation.colorTexture;
    this.gaussianMaterial.uniforms.velocityTexture.value = this.simulation.state.targets.velocityLife.read.texture;
    this.gaussianMaterial.uniforms.metadataTexture.value = this.simulation.state.targets.metadata.read.texture;
    this.gaussianMaterial.uniforms.scaleTexture.value = this.simulation.sourceScaleTexture;
    this.gaussianMaterial.uniforms.viewportSize.value.set(
      Math.max(window.innerWidth, 1),
      Math.max(window.innerHeight, 1),
    );
    applyParticleSpriteTimeUniform(this.material, performance.now() / 1000);
    applyParticleSpriteTimeUniform(this.gaussianMaterial, performance.now() / 1000);
  }

  setSettings(settings: Partial<ParticleSpriteRenderSettings>) {
    this.settings = {
      ...this.settings,
      ...settings,
    };
    applyParticleSpriteMaterialSettings(this.material, this.settings);
    applyGaussianEllipsoidMaterialSettings(this.gaussianMaterial, this.settings);
    applyParticleSpriteObjectVisibility(this.pointCloud, this.gaussianEllipsoids, this.settings.renderStyle);
  }

  setRenderDomains(renderDomains: RenderDomainState) {
    applyGaussianRenderDomainUniforms(this.gaussianMaterial, renderDomains);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.gaussianGeometry.dispose();
    this.gaussianMaterial.dispose();
  }
}

export type ParticleSpriteColorMode = 'sourceColor' | 'velocity' | 'age';
export type ParticleSpriteBlending = 'normal' | 'additive';
export type ParticleSpriteDebugFlowMode = 'off' | 'normal' | 'exaggerated';
export type ParticleRenderStyle = 'point' | 'gaussianEllipsoid';
export type ParticleFlowFieldType = 'none' | 'wave' | 'vortex' | 'vortexTurbulence' | 'turbulence';
export type ParticleFlowAxis = 'x' | 'y' | 'z';

export type ParticleSpriteRenderSettings = {
  readonly pointSize: number;
  readonly renderStyle: ParticleRenderStyle;
  readonly opacity: number;
  readonly alpha: number;
  readonly colorMode: ParticleSpriteColorMode;
  readonly depthWrite: boolean;
  readonly blending: ParticleSpriteBlending;
  readonly flowStrength: number;
  readonly flowSpeed: number;
  readonly flowScale: number;
  readonly flowDirection: 'x' | 'y' | 'z' | 'radial';
  readonly flowFieldType: ParticleFlowFieldType;
  readonly flowAxis: ParticleFlowAxis;
  readonly vortexStrength: number;
  readonly swirlScale: number;
  readonly axialStrength: number;
  readonly turbulenceStrength: number;
  readonly maxOffsetClamp: number;
  readonly transitionProgress: number;
  readonly debugFlowMode: ParticleSpriteDebugFlowMode;
  readonly noiseAmplitude: number;
  readonly noiseSpeed: number;
  readonly noiseScale: number;
  readonly waveAxis: 'x' | 'y' | 'z' | 'radial';
  readonly scanEnabled: boolean;
  readonly scanProgress: number;
  readonly scanDirection: 'x' | 'y' | 'z';
  readonly scanWidth: number;
  readonly scanEdgeSoftness: number;
  readonly explodeProgress: number;
  readonly explodeStrength: number;
  readonly explodeTurbulence: number;
  readonly returnToNormal: boolean;
  readonly ellipsoidSize: number;
  readonly splatScale: number;
  readonly maxOpacity: number;
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly blurSoftness: number;
  readonly gaussianFalloff: number;
  readonly alphaCutoff: number;
  readonly useSourceOpacity: boolean;
  readonly useSourceScale: boolean;
};

export const DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS: ParticleSpriteRenderSettings = {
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
};

export const PARTICLE_SPRITE_VERTEX_SHADER = `
uniform sampler2D positionTexture;
uniform sampler2D colorTexture;
uniform sampler2D velocityTexture;
uniform sampler2D metadataTexture;
uniform float pointSize;
uniform float opacity;
uniform float alpha;
uniform float time;
uniform float flowStrength;
uniform float flowSpeed;
uniform float flowScale;
uniform int flowFieldType;
uniform int flowAxis;
uniform float vortexStrength;
uniform float swirlScale;
uniform float axialStrength;
uniform float turbulenceStrength;
uniform float maxOffsetClamp;
uniform float transitionProgress;
uniform vec3 boundsCenter;
uniform vec3 boundsSize;
uniform float boundsDiagonal;
uniform int debugFlowMode;
uniform float noiseAmplitude;
uniform float noiseSpeed;
uniform float noiseScale;
uniform int scanEnabled;
uniform float scanProgress;
uniform int scanDirection;
uniform float scanWidth;
uniform float scanEdgeSoftness;
uniform float explodeProgress;
uniform float explodeStrength;
uniform float explodeTurbulence;
uniform int returnToNormal;
uniform int colorMode;
uniform int flowDirection;
attribute vec2 particleUv;
varying vec4 vColor;

vec3 velocityColor(vec3 velocity) {
  float speed = clamp(length(velocity) * 2.5, 0.0, 1.0);
  return mix(vec3(0.1, 0.55, 1.0), vec3(1.0, 0.82, 0.25), speed);
}

vec3 flowAxisVector() {
  if (flowAxis == 0) {
    return vec3(1.0, 0.0, 0.0);
  }
  if (flowAxis == 1) {
    return vec3(0.0, 1.0, 0.0);
  }
  return vec3(0.0, 0.0, 1.0);
}

vec3 safeTangent(vec3 axis, vec3 radial) {
  if (length(radial) > 0.00001) {
    return normalize(cross(axis, radial));
  }
  vec3 reference = abs(axis.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  return normalize(cross(axis, reference));
}

vec3 lowFrequencyNoise(vec3 position, float t, float seed) {
  vec3 q = (position - boundsCenter) / max(boundsSize, vec3(0.0001));
  float phase = (seed - 0.5) * 0.45;
  return vec3(
    sin(dot(q, vec3(1.35, 0.72, 0.41)) * noiseScale + t * 0.53 + phase),
    cos(dot(q, vec3(0.38, 1.28, 0.69)) * noiseScale - t * 0.41 + phase * 0.7),
    sin(dot(q, vec3(0.56, 0.44, 1.42)) * noiseScale + t * 0.37 - phase * 0.5)
  ) / 1.7320508;
}

vec3 waveNoiseOffset(vec3 position, float seed) {
  if (debugFlowMode == 0 || flowFieldType == 0 || abs(flowStrength) <= 0.000001 || transitionProgress <= 0.0) {
    return vec3(0.0);
  }

  float speedMagnitude = abs(flowStrength) / 0.035;
  float signedRotation = time * flowSpeed * flowStrength * 18.0;
  float t = time * flowSpeed;
  vec3 axis = flowAxisVector();
  vec3 p = position - boundsCenter;
  float axialDistance = dot(p, axis);
  vec3 radial = p - axis * axialDistance;
  float radialLength = length(radial);
  vec3 tangent = safeTangent(axis, radial);
  float diagonal = max(boundsDiagonal, 0.0001);
  float normalizedRadius = radialLength / diagonal;
  float phase = signedRotation + normalizedRadius * swirlScale + axialDistance / diagonal * flowScale + (seed - 0.5) * 0.25;
  float angle = phase;
  float cosAngle = cos(angle);
  float sinAngle = sin(angle);
  vec3 rotatedRadial = radial * cosAngle + tangent * radialLength * sinAngle;
  vec3 vortexOffset = (rotatedRadial - radial) * vortexStrength;
  vec3 axialOffset = axis * sin(t * 0.6 + normalizedRadius * 2.0 + (seed - 0.5) * 0.2) * axialStrength;
  vec3 turbulenceOffset = lowFrequencyNoise(position, time * max(noiseSpeed, 0.01), seed) * turbulenceStrength;
  vec3 field = vec3(0.0);

  if (flowFieldType == 1) {
    vec3 tangentB = normalize(cross(axis, tangent));
    field = vortexOffset + tangentB * cos(phase * 0.67) * vortexStrength * 0.08;
  } else if (flowFieldType == 2) {
    field = vortexOffset + axialOffset;
  } else if (flowFieldType == 3) {
    field = vortexOffset + axialOffset + turbulenceOffset;
  } else if (flowFieldType == 4) {
    field = turbulenceOffset;
  }

  if (debugFlowMode == 2) {
    field = (vortexOffset * 4.0 + axialOffset * 3.0 + turbulenceOffset * 2.0) * max(speedMagnitude, 1.0);
  }

  float master = clamp(speedMagnitude, 0.0, 4.0);
  vec3 offset = field * master * transitionProgress * diagonal;
  float clampLimit = (debugFlowMode == 2 ? max(maxOffsetClamp, 0.08) : max(maxOffsetClamp, 0.0)) * diagonal;
  float offsetLength = length(offset);
  if (clampLimit > 0.0 && offsetLength > clampLimit) {
    offset *= clampLimit / offsetLength;
  }
  return offset;
}

float scanAxisValue(vec3 normalizedPosition) {
  if (scanDirection == 0) {
    return normalizedPosition.x;
  }
  if (scanDirection == 1) {
    return normalizedPosition.y;
  }
  return normalizedPosition.z;
}

float scanRevealMask(vec3 position) {
  if (scanEnabled == 0) {
    return 1.0;
  }

  vec3 normalizedPosition = clamp((position - boundsCenter) / max(boundsSize, vec3(0.0001)) + vec3(0.5), vec3(0.0), vec3(1.0));
  float axisValue = scanAxisValue(normalizedPosition);
  float edge = max(scanEdgeSoftness, 0.001);
  return 1.0 - smoothstep(scanProgress, scanProgress + edge, axisValue);
}

float scanEdgeMask(vec3 position) {
  if (scanEnabled == 0) {
    return 0.0;
  }

  vec3 normalizedPosition = clamp((position - boundsCenter) / max(boundsSize, vec3(0.0001)) + vec3(0.5), vec3(0.0), vec3(1.0));
  float axisValue = scanAxisValue(normalizedPosition);
  float bandDistance = abs(axisValue - scanProgress);
  return 1.0 - smoothstep(scanWidth, scanWidth + max(scanEdgeSoftness, 0.001), bandDistance);
}

vec3 exaggeratedExplodeOffset(vec3 position, float seed) {
  if (explodeStrength <= 0.0 || explodeProgress <= 0.0) {
    return vec3(0.0);
  }

  vec3 rel = position - boundsCenter;
  vec3 radial = normalize(rel + vec3(0.001, 0.002, 0.003));
  float progress = clamp(explodeProgress, 0.0, 1.0);
  float envelope = returnToNormal == 1 ? sin(progress * 3.14159265) : progress;
  float t = time * max(flowSpeed, 0.05);
  float n1 = sin(dot(rel, vec3(1.7, 2.3, 0.9)) * explodeTurbulence + seed * 6.2831853 + t);
  float n2 = cos(dot(rel, vec3(0.8, 1.2, 2.1)) * explodeTurbulence - seed * 3.1415926 + t * 0.7);
  vec3 swirl = normalize(cross(radial, vec3(0.0, 1.0, 0.0)) + vec3(0.001, 0.002, 0.003));
  vec3 field = radial * (1.0 + 0.35 * n1) + swirl * 0.45 * n2;
  return field * explodeStrength * envelope * max(boundsDiagonal, 0.0001);
}

void main() {
  vec4 positionAge = texture2D(positionTexture, particleUv);
  vec4 sourceColor = texture2D(colorTexture, particleUv);
  vec4 velocityLife = texture2D(velocityTexture, particleUv);
  vec4 metadata = texture2D(metadataTexture, particleUv);

  float revealMask = scanRevealMask(positionAge.xyz);
  float edgeMask = scanEdgeMask(positionAge.xyz);

  if (colorMode == 1) {
    vColor = vec4(velocityColor(velocityLife.xyz), sourceColor.a * opacity * alpha * revealMask);
  } else if (colorMode == 2) {
    float ageRatio = clamp(positionAge.w / max(velocityLife.w, 0.001), 0.0, 1.0);
    vColor = vec4(mix(vec3(0.35, 0.9, 1.0), vec3(1.0, 0.35, 0.7), ageRatio), sourceColor.a * opacity * alpha * revealMask);
  } else {
    vec3 scanTint = mix(sourceColor.rgb, vec3(0.25, 0.85, 1.0), edgeMask * 0.65);
    vColor = vec4(scanTint, sourceColor.a * opacity * alpha * revealMask);
  }

  vec3 renderedPosition = positionAge.xyz + waveNoiseOffset(positionAge.xyz, metadata.x) + exaggeratedExplodeOffset(positionAge.xyz, metadata.x);
  vec4 mvPosition = modelViewMatrix * vec4(renderedPosition, 1.0);
  gl_PointSize = pointSize <= 0.0 ? 0.0 : pointSize * (36.0 / max(-mvPosition.z, 0.1));
  gl_Position = projectionMatrix * mvPosition;
}
`;

export const PARTICLE_SPRITE_FRAGMENT_SHADER = `
uniform float pointSize;
varying vec4 vColor;

void main() {
  if (pointSize <= 0.0 || vColor.a <= 0.0) {
    discard;
  }

  vec2 centered = gl_PointCoord - vec2(0.5);
  float d = dot(centered, centered);
  float alphaFalloff = smoothstep(0.25, 0.03, d);

  if (d > 0.25) {
    discard;
  }

  gl_FragColor = vec4(vColor.rgb, vColor.a * alphaFalloff);
}
`;

export const GAUSSIAN_ELLIPSOID_VERTEX_SHADER = `
uniform sampler2D positionTexture;
uniform sampler2D colorTexture;
uniform sampler2D velocityTexture;
uniform sampler2D metadataTexture;
uniform sampler2D scaleTexture;
uniform vec2 viewportSize;
uniform float opacity;
uniform float alpha;
uniform float time;
uniform float flowStrength;
uniform float flowSpeed;
uniform float flowScale;
uniform int flowFieldType;
uniform int flowAxis;
uniform float vortexStrength;
uniform float swirlScale;
uniform float axialStrength;
uniform float turbulenceStrength;
uniform float maxOffsetClamp;
uniform float transitionProgress;
uniform vec3 boundsCenter;
uniform vec3 boundsSize;
uniform float boundsDiagonal;
uniform int debugFlowMode;
uniform int scanEnabled;
uniform float scanProgress;
uniform int scanDirection;
uniform float scanWidth;
uniform float scanEdgeSoftness;
uniform float explodeProgress;
uniform float explodeStrength;
uniform float explodeTurbulence;
uniform int returnToNormal;
uniform int colorMode;
uniform int flowDirection;
uniform float noiseSpeed;
uniform float noiseScale;
uniform float ellipsoidSize;
uniform float splatScale;
uniform float minRadius;
uniform float maxRadius;
uniform float blurSoftness;
uniform float gaussianFalloff;
uniform int useSourceOpacity;
uniform int useSourceScale;
uniform int domainCount;
uniform int domainShape[8];
uniform mat4 domainInverseMatrix[8];
uniform vec4 domainParamsA[8];
uniform vec4 domainParamsB[8];
uniform vec4 domainScale[8];
uniform vec4 domainColorTint[8];
attribute vec2 particleUv;
attribute vec2 unitQuad;
varying vec4 vColor;
varying vec2 vLocalUv;
varying float vRevealMask;
varying float vDomainBlurSoftness;
varying float vDomainGaussianFalloff;

vec3 velocityColor(vec3 velocity) {
  float speed = clamp(length(velocity) * 2.5, 0.0, 1.0);
  return mix(vec3(0.1, 0.55, 1.0), vec3(1.0, 0.82, 0.25), speed);
}

vec3 flowAxisVector() {
  if (flowAxis == 0) return vec3(1.0, 0.0, 0.0);
  if (flowAxis == 1) return vec3(0.0, 1.0, 0.0);
  return vec3(0.0, 0.0, 1.0);
}

vec3 safeTangent(vec3 axis, vec3 radial) {
  if (length(radial) > 0.00001) {
    return normalize(cross(axis, radial));
  }
  vec3 reference = abs(axis.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  return normalize(cross(axis, reference));
}

vec3 lowFrequencyNoise(vec3 position, float t, float seed) {
  vec3 q = (position - boundsCenter) / max(boundsSize, vec3(0.0001));
  float phase = (seed - 0.5) * 0.45;
  return vec3(
    sin(dot(q, vec3(1.35, 0.72, 0.41)) * noiseScale + t * 0.53 + phase),
    cos(dot(q, vec3(0.38, 1.28, 0.69)) * noiseScale - t * 0.41 + phase * 0.7),
    sin(dot(q, vec3(0.56, 0.44, 1.42)) * noiseScale + t * 0.37 - phase * 0.5)
  ) / 1.7320508;
}

vec3 waveNoiseOffset(vec3 position, float seed) {
  if (debugFlowMode == 0 || flowFieldType == 0 || abs(flowStrength) <= 0.000001 || transitionProgress <= 0.0) {
    return vec3(0.0);
  }

  float speedMagnitude = abs(flowStrength) / 0.035;
  float signedRotation = time * flowSpeed * flowStrength * 18.0;
  float t = time * flowSpeed;
  vec3 axis = flowAxisVector();
  vec3 p = position - boundsCenter;
  float axialDistance = dot(p, axis);
  vec3 radial = p - axis * axialDistance;
  float radialLength = length(radial);
  vec3 tangent = safeTangent(axis, radial);
  float diagonal = max(boundsDiagonal, 0.0001);
  float normalizedRadius = radialLength / diagonal;
  float phase = signedRotation + normalizedRadius * swirlScale + axialDistance / diagonal * flowScale + (seed - 0.5) * 0.25;
  float angle = phase;
  float cosAngle = cos(angle);
  float sinAngle = sin(angle);
  vec3 rotatedRadial = radial * cosAngle + tangent * radialLength * sinAngle;
  vec3 vortexOffset = (rotatedRadial - radial) * vortexStrength;
  vec3 axialOffset = axis * sin(t * 0.6 + normalizedRadius * 2.0 + (seed - 0.5) * 0.2) * axialStrength;
  vec3 turbulenceOffset = lowFrequencyNoise(position, time * max(noiseSpeed, 0.01), seed) * turbulenceStrength;
  vec3 field = vec3(0.0);

  if (flowFieldType == 1) {
    vec3 tangentB = normalize(cross(axis, tangent));
    field = vortexOffset + tangentB * cos(phase * 0.67) * vortexStrength * 0.08;
  } else if (flowFieldType == 2) {
    field = vortexOffset + axialOffset;
  } else if (flowFieldType == 3) {
    field = vortexOffset + axialOffset + turbulenceOffset;
  } else if (flowFieldType == 4) {
    field = turbulenceOffset;
  }

  if (debugFlowMode == 2) {
    field = (vortexOffset * 4.0 + axialOffset * 3.0 + turbulenceOffset * 2.0) * max(speedMagnitude, 1.0);
  }

  float master = clamp(speedMagnitude, 0.0, 4.0);
  vec3 offset = field * master * transitionProgress * diagonal;
  float clampLimit = (debugFlowMode == 2 ? max(maxOffsetClamp, 0.08) : max(maxOffsetClamp, 0.0)) * diagonal;
  float offsetLength = length(offset);
  if (clampLimit > 0.0 && offsetLength > clampLimit) {
    offset *= clampLimit / offsetLength;
  }
  return offset;
}

float scanAxisValue(vec3 normalizedPosition) {
  if (scanDirection == 0) return normalizedPosition.x;
  if (scanDirection == 1) return normalizedPosition.y;
  return normalizedPosition.z;
}

float scanRevealMask(vec3 position) {
  if (scanEnabled == 0) return 1.0;
  vec3 normalizedPosition = clamp((position - boundsCenter) / max(boundsSize, vec3(0.0001)) + vec3(0.5), vec3(0.0), vec3(1.0));
  float axisValue = scanAxisValue(normalizedPosition);
  return 1.0 - smoothstep(scanProgress, scanProgress + max(scanEdgeSoftness, 0.001), axisValue);
}

float scanEdgeMask(vec3 position) {
  if (scanEnabled == 0) return 0.0;
  vec3 normalizedPosition = clamp((position - boundsCenter) / max(boundsSize, vec3(0.0001)) + vec3(0.5), vec3(0.0), vec3(1.0));
  float axisValue = scanAxisValue(normalizedPosition);
  return 1.0 - smoothstep(scanWidth, scanWidth + max(scanEdgeSoftness, 0.001), abs(axisValue - scanProgress));
}

vec3 exaggeratedExplodeOffset(vec3 position, float seed) {
  if (explodeStrength <= 0.0 || explodeProgress <= 0.0) return vec3(0.0);
  vec3 rel = position - boundsCenter;
  vec3 radial = normalize(rel + vec3(0.001, 0.002, 0.003));
  float progress = clamp(explodeProgress, 0.0, 1.0);
  float envelope = returnToNormal == 1 ? sin(progress * 3.14159265) : progress;
  float t = time * max(flowSpeed, 0.05);
  float n1 = sin(dot(rel, vec3(1.7, 2.3, 0.9)) * explodeTurbulence + seed * 6.2831853 + t);
  float n2 = cos(dot(rel, vec3(0.8, 1.2, 2.1)) * explodeTurbulence - seed * 3.1415926 + t * 0.7);
  vec3 swirl = normalize(cross(radial, vec3(0.0, 1.0, 0.0)) + vec3(0.001, 0.002, 0.003));
  return (radial * (1.0 + 0.35 * n1) + swirl * 0.45 * n2) * explodeStrength * envelope * max(boundsDiagonal, 0.0001);
}

float domainSoftMask(float distanceInside, float softness) {
  float edge = max(softness, 0.0001);
  float t = clamp((distanceInside + edge) / (edge * 2.0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

float domainShapeMask(int shape, vec3 localPosition, vec3 scale, float softness) {
  vec3 halfSize = max(abs(scale) * 0.5, vec3(0.0001));

  if (shape == 1) {
    float normalizedDistance = length(localPosition / halfSize);
    return domainSoftMask(1.0 - normalizedDistance, softness);
  }

  if (shape == 2) {
    float radial = length(localPosition.xz / halfSize.xz);
    float axial = abs(localPosition.y) / halfSize.y;
    return min(domainSoftMask(1.0 - radial, softness), domainSoftMask(1.0 - axial, softness));
  }

  if (shape == 3) {
    return domainSoftMask(1.0 - abs(localPosition.y) / halfSize.y, softness);
  }

  float boxDistance = max(max(abs(localPosition.x) / halfSize.x, abs(localPosition.y) / halfSize.y), abs(localPosition.z) / halfSize.z);
  return domainSoftMask(1.0 - boxDistance, softness);
}

void main() {
  vec4 positionAge = texture2D(positionTexture, particleUv);
  vec4 sourceColor = texture2D(colorTexture, particleUv);
  vec4 velocityLife = texture2D(velocityTexture, particleUv);
  vec4 metadata = texture2D(metadataTexture, particleUv);
  vec4 sourceScale = texture2D(scaleTexture, particleUv);

  float revealMask = scanRevealMask(positionAge.xyz);
  float edgeMask = scanEdgeMask(positionAge.xyz);
  vRevealMask = revealMask;
  vLocalUv = unitQuad;
  vDomainBlurSoftness = blurSoftness;
  vDomainGaussianFalloff = gaussianFalloff;

  if (colorMode == 1) {
    vColor = vec4(velocityColor(velocityLife.xyz), sourceColor.a * opacity * alpha * revealMask);
  } else if (colorMode == 2) {
    float ageRatio = clamp(positionAge.w / max(velocityLife.w, 0.001), 0.0, 1.0);
    vColor = vec4(mix(vec3(0.35, 0.9, 1.0), vec3(1.0, 0.35, 0.7), ageRatio), sourceColor.a * opacity * alpha * revealMask);
  } else {
    vColor = vec4(mix(sourceColor.rgb, vec3(0.25, 0.85, 1.0), edgeMask * 0.65), sourceColor.a * opacity * alpha * revealMask);
  }

  vec3 renderedPosition = positionAge.xyz + waveNoiseOffset(positionAge.xyz, metadata.x) + exaggeratedExplodeOffset(positionAge.xyz, metadata.x);
  float domainSplatScale = splatScale;
  float domainOpacity = 1.0;
  float domainHidden = 0.0;
  vec3 domainTint = vec3(1.0);

  for (int domainIndex = 0; domainIndex < 8; domainIndex += 1) {
    if (domainIndex >= domainCount) {
      break;
    }

    vec3 localPosition = (domainInverseMatrix[domainIndex] * vec4(renderedPosition, 1.0)).xyz;
    float mask = pow(
      domainShapeMask(domainShape[domainIndex], localPosition, domainScale[domainIndex].xyz, domainParamsA[domainIndex].x),
      max(domainParamsA[domainIndex].y, 0.0001)
    );

    if (mask > 0.0) {
      float nextSplatScale = domainParamsA[domainIndex].z >= 0.0 ? domainParamsA[domainIndex].z : domainSplatScale;
      float nextOpacity = domainParamsA[domainIndex].w >= 0.0 ? domainParamsA[domainIndex].w : domainOpacity;
      float nextBlur = domainParamsB[domainIndex].x >= 0.0 ? domainParamsB[domainIndex].x : vDomainBlurSoftness;
      float nextFalloff = domainParamsB[domainIndex].y >= 0.0 ? domainParamsB[domainIndex].y : vDomainGaussianFalloff;
      float nextHidden = domainParamsB[domainIndex].z >= 0.5 ? 1.0 : domainHidden;
      vec3 nextTint = domainColorTint[domainIndex].w > 0.5 ? domainColorTint[domainIndex].rgb : domainTint;
      domainSplatScale = mix(domainSplatScale, nextSplatScale, mask);
      domainOpacity = mix(domainOpacity, nextOpacity, mask);
      vDomainBlurSoftness = mix(vDomainBlurSoftness, nextBlur, mask);
      vDomainGaussianFalloff = mix(vDomainGaussianFalloff, nextFalloff, mask);
      domainHidden = mix(domainHidden, nextHidden, mask);
      domainTint = mix(domainTint, nextTint, mask);
    }
  }

  vColor.rgb *= domainTint;
  vColor.a *= domainOpacity * (1.0 - domainHidden);
  vec4 clipPosition = projectionMatrix * modelViewMatrix * vec4(renderedPosition, 1.0);
  float sourceRadius = clamp(sourceScale.w * 120.0, 0.4, maxRadius);
  float baseRadius = useSourceScale == 1 ? sourceRadius : 4.5;
  float radiusPixels = clamp(baseRadius * max(ellipsoidSize, 0.0) * max(domainSplatScale, 0.0), minRadius, maxRadius);
  clipPosition.xy += unitQuad * radiusPixels * 2.0 / max(viewportSize, vec2(1.0)) * clipPosition.w;
  gl_Position = clipPosition;
}
`;

export const GAUSSIAN_ELLIPSOID_FRAGMENT_SHADER = `
uniform float opacity;
uniform float alpha;
uniform float maxOpacity;
uniform float blurSoftness;
uniform float gaussianFalloff;
uniform float alphaCutoff;
uniform int useSourceOpacity;
varying vec4 vColor;
varying vec2 vLocalUv;
varying float vRevealMask;
varying float vDomainBlurSoftness;
varying float vDomainGaussianFalloff;

void main() {
  float r2 = dot(vLocalUv, vLocalUv);

  if (r2 > 1.0) {
    discard;
  }

  float falloff = max(max(vDomainBlurSoftness, vDomainGaussianFalloff), 0.001);
  float sourceAlpha = useSourceOpacity == 1 ? vColor.a : opacity * alpha * vRevealMask;
  float gaussianAlpha = exp(-r2 * falloff) * maxOpacity * sourceAlpha;

  if (gaussianAlpha <= alphaCutoff) {
    discard;
  }

  gl_FragColor = vec4(vColor.rgb, gaussianAlpha);
}
`;

export function createParticleSpriteGeometry(particleCount: number, textureWidth: number, textureHeight: number) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const uvs = new Float32Array(particleCount * 2);

  for (let index = 0; index < particleCount; index += 1) {
    const x = index % textureWidth;
    const y = Math.floor(index / textureWidth);
    uvs[index * 2] = (x + 0.5) / textureWidth;
    uvs[index * 2 + 1] = (y + 0.5) / textureHeight;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('particleUv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

export function createGaussianEllipsoidParticleGeometry(
  particleCount: number,
  textureWidth: number,
  textureHeight: number,
) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = particleCount;
  const quad = new Float32Array([
    -1, -1,
    1, -1,
    1, 1,
    -1, 1,
  ]);
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        -1, -1, 0,
        1, -1, 0,
        1, 1, 0,
        -1, 1, 0,
      ]),
      3,
    ),
  );
  geometry.setAttribute(
    'unitQuad',
    new THREE.BufferAttribute(quad, 2),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);

  const uvs = new Float32Array(particleCount * 2);

  for (let index = 0; index < particleCount; index += 1) {
    const x = index % textureWidth;
    const y = Math.floor(index / textureWidth);
    uvs[index * 2] = (x + 0.5) / textureWidth;
    uvs[index * 2 + 1] = (y + 0.5) / textureHeight;
  }

  geometry.setAttribute('particleUv', new THREE.InstancedBufferAttribute(uvs, 2));
  return geometry;
}

export function createParticleSpriteMaterial(
  simulation: ParticleSimulationController,
  settings: ParticleSpriteRenderSettings = DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
) {
  const material = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_SPRITE_VERTEX_SHADER,
    fragmentShader: PARTICLE_SPRITE_FRAGMENT_SHADER,
    uniforms: {
      positionTexture: { value: simulation.positionTexture },
      colorTexture: { value: simulation.colorTexture },
      velocityTexture: { value: simulation.state.targets.velocityLife.read.texture },
      metadataTexture: { value: simulation.state.targets.metadata.read.texture },
      pointSize: { value: settings.pointSize },
      opacity: { value: settings.opacity },
      alpha: { value: settings.alpha },
      time: { value: 0 },
      flowStrength: { value: settings.flowStrength },
      flowSpeed: { value: settings.flowSpeed },
      flowScale: { value: settings.flowScale },
      flowFieldType: { value: flowFieldTypeToUniform(settings.flowFieldType) },
      flowAxis: { value: flowAxisToUniform(settings.flowAxis) },
      vortexStrength: { value: settings.vortexStrength },
      swirlScale: { value: settings.swirlScale },
      axialStrength: { value: settings.axialStrength },
      turbulenceStrength: { value: settings.turbulenceStrength },
      maxOffsetClamp: { value: settings.maxOffsetClamp },
      transitionProgress: { value: settings.transitionProgress },
      debugFlowMode: { value: debugFlowModeToUniform(settings.debugFlowMode) },
      boundsCenter: { value: new THREE.Vector3(...simulation.sourceBounds.center) },
      boundsSize: { value: new THREE.Vector3(...simulation.sourceBounds.size) },
      boundsDiagonal: { value: simulation.sourceBounds.diagonal },
      noiseAmplitude: { value: settings.noiseAmplitude },
      noiseSpeed: { value: settings.noiseSpeed },
      noiseScale: { value: settings.noiseScale },
      scanEnabled: { value: settings.scanEnabled ? 1 : 0 },
      scanProgress: { value: settings.scanProgress },
      scanDirection: { value: scanDirectionToUniform(settings.scanDirection) },
      scanWidth: { value: settings.scanWidth },
      scanEdgeSoftness: { value: settings.scanEdgeSoftness },
      explodeProgress: { value: settings.explodeProgress },
      explodeStrength: { value: settings.explodeStrength },
      explodeTurbulence: { value: settings.explodeTurbulence },
      returnToNormal: { value: settings.returnToNormal ? 1 : 0 },
      colorMode: { value: colorModeToUniform(settings.colorMode) },
      flowDirection: { value: waveAxisToUniform(settings.flowDirection) },
      waveAxis: { value: waveAxisToUniform(settings.waveAxis) },
    },
    transparent: true,
    depthWrite: settings.depthWrite,
    blending: blendingToThree(settings.blending),
  });
  return material;
}

export function createGaussianEllipsoidParticleMaterial(
  simulation: ParticleSimulationController,
  settings: ParticleSpriteRenderSettings = DEFAULT_PARTICLE_SPRITE_RENDER_SETTINGS,
) {
  const material = new THREE.ShaderMaterial({
    vertexShader: GAUSSIAN_ELLIPSOID_VERTEX_SHADER,
    fragmentShader: GAUSSIAN_ELLIPSOID_FRAGMENT_SHADER,
    uniforms: {
      positionTexture: { value: simulation.positionTexture },
      colorTexture: { value: simulation.colorTexture },
      velocityTexture: { value: simulation.state.targets.velocityLife.read.texture },
      metadataTexture: { value: simulation.state.targets.metadata.read.texture },
      scaleTexture: { value: simulation.sourceScaleTexture },
      viewportSize: { value: new THREE.Vector2(Math.max(window.innerWidth, 1), Math.max(window.innerHeight, 1)) },
      opacity: { value: settings.opacity },
      alpha: { value: settings.alpha },
      time: { value: 0 },
      flowStrength: { value: settings.flowStrength },
      flowSpeed: { value: settings.flowSpeed },
      flowScale: { value: settings.flowScale },
      flowFieldType: { value: flowFieldTypeToUniform(settings.flowFieldType) },
      flowAxis: { value: flowAxisToUniform(settings.flowAxis) },
      vortexStrength: { value: settings.vortexStrength },
      swirlScale: { value: settings.swirlScale },
      axialStrength: { value: settings.axialStrength },
      turbulenceStrength: { value: settings.turbulenceStrength },
      maxOffsetClamp: { value: settings.maxOffsetClamp },
      transitionProgress: { value: settings.transitionProgress },
      debugFlowMode: { value: debugFlowModeToUniform(settings.debugFlowMode) },
      boundsCenter: { value: new THREE.Vector3(...simulation.sourceBounds.center) },
      boundsSize: { value: new THREE.Vector3(...simulation.sourceBounds.size) },
      boundsDiagonal: { value: simulation.sourceBounds.diagonal },
      noiseSpeed: { value: settings.noiseSpeed },
      noiseScale: { value: settings.noiseScale },
      scanEnabled: { value: settings.scanEnabled ? 1 : 0 },
      scanProgress: { value: settings.scanProgress },
      scanDirection: { value: scanDirectionToUniform(settings.scanDirection) },
      scanWidth: { value: settings.scanWidth },
      scanEdgeSoftness: { value: settings.scanEdgeSoftness },
      explodeProgress: { value: settings.explodeProgress },
      explodeStrength: { value: settings.explodeStrength },
      explodeTurbulence: { value: settings.explodeTurbulence },
      returnToNormal: { value: settings.returnToNormal ? 1 : 0 },
      colorMode: { value: colorModeToUniform(settings.colorMode) },
      flowDirection: { value: waveAxisToUniform(settings.flowDirection) },
      ellipsoidSize: { value: settings.ellipsoidSize },
      splatScale: { value: settings.splatScale },
      maxOpacity: { value: settings.maxOpacity },
      minRadius: { value: settings.minRadius },
      maxRadius: { value: settings.maxRadius },
      blurSoftness: { value: settings.blurSoftness },
      gaussianFalloff: { value: settings.gaussianFalloff },
      alphaCutoff: { value: settings.alphaCutoff },
      useSourceOpacity: { value: settings.useSourceOpacity ? 1 : 0 },
      useSourceScale: { value: settings.useSourceScale ? 1 : 0 },
      ...createGaussianRenderDomainUniforms(),
    },
    transparent: true,
    depthWrite: settings.depthWrite,
    blending: blendingToThree(settings.blending),
  });
  return material;
}

export function applyParticleSpriteMaterialSettings(
  material: THREE.ShaderMaterial,
  settings: ParticleSpriteRenderSettings,
) {
  material.uniforms.pointSize.value = settings.pointSize;
  material.uniforms.opacity.value = settings.opacity;
  material.uniforms.alpha.value = settings.alpha;
  setUniformValue(material, 'flowStrength', settings.flowStrength);
  setUniformValue(material, 'flowSpeed', settings.flowSpeed);
  setUniformValue(material, 'flowScale', settings.flowScale);
  setUniformValue(material, 'flowFieldType', flowFieldTypeToUniform(settings.flowFieldType));
  setUniformValue(material, 'flowAxis', flowAxisToUniform(settings.flowAxis));
  setUniformValue(material, 'vortexStrength', settings.vortexStrength);
  setUniformValue(material, 'swirlScale', settings.swirlScale);
  setUniformValue(material, 'axialStrength', settings.axialStrength);
  setUniformValue(material, 'turbulenceStrength', settings.turbulenceStrength);
  setUniformValue(material, 'maxOffsetClamp', settings.maxOffsetClamp);
  setUniformValue(material, 'transitionProgress', settings.transitionProgress);
  setUniformValue(material, 'debugFlowMode', debugFlowModeToUniform(settings.debugFlowMode));
  material.uniforms.noiseAmplitude.value = settings.noiseAmplitude;
  material.uniforms.noiseSpeed.value = settings.noiseSpeed;
  material.uniforms.noiseScale.value = settings.noiseScale;
  setUniformValue(material, 'scanEnabled', settings.scanEnabled ? 1 : 0);
  setUniformValue(material, 'scanProgress', settings.scanProgress);
  setUniformValue(material, 'scanDirection', scanDirectionToUniform(settings.scanDirection));
  setUniformValue(material, 'scanWidth', settings.scanWidth);
  setUniformValue(material, 'scanEdgeSoftness', settings.scanEdgeSoftness);
  setUniformValue(material, 'explodeProgress', settings.explodeProgress);
  setUniformValue(material, 'explodeStrength', settings.explodeStrength);
  setUniformValue(material, 'explodeTurbulence', settings.explodeTurbulence);
  setUniformValue(material, 'returnToNormal', settings.returnToNormal ? 1 : 0);
  material.uniforms.colorMode.value = colorModeToUniform(settings.colorMode);
  setUniformValue(material, 'flowDirection', waveAxisToUniform(settings.flowDirection));
  setUniformValue(material, 'waveAxis', waveAxisToUniform(settings.waveAxis));
  material.depthWrite = settings.depthWrite;
  material.blending = blendingToThree(settings.blending);
  material.needsUpdate = true;
}

export function applyGaussianEllipsoidMaterialSettings(
  material: THREE.ShaderMaterial,
  settings: ParticleSpriteRenderSettings,
) {
  material.uniforms.opacity.value = settings.opacity;
  material.uniforms.alpha.value = settings.alpha;
  setUniformValue(material, 'flowStrength', settings.flowStrength);
  setUniformValue(material, 'flowSpeed', settings.flowSpeed);
  setUniformValue(material, 'flowScale', settings.flowScale);
  setUniformValue(material, 'flowFieldType', flowFieldTypeToUniform(settings.flowFieldType));
  setUniformValue(material, 'flowAxis', flowAxisToUniform(settings.flowAxis));
  setUniformValue(material, 'vortexStrength', settings.vortexStrength);
  setUniformValue(material, 'swirlScale', settings.swirlScale);
  setUniformValue(material, 'axialStrength', settings.axialStrength);
  setUniformValue(material, 'turbulenceStrength', settings.turbulenceStrength);
  setUniformValue(material, 'maxOffsetClamp', settings.maxOffsetClamp);
  setUniformValue(material, 'transitionProgress', settings.transitionProgress);
  setUniformValue(material, 'debugFlowMode', debugFlowModeToUniform(settings.debugFlowMode));
  setUniformValue(material, 'scanEnabled', settings.scanEnabled ? 1 : 0);
  setUniformValue(material, 'scanProgress', settings.scanProgress);
  setUniformValue(material, 'scanDirection', scanDirectionToUniform(settings.scanDirection));
  setUniformValue(material, 'scanWidth', settings.scanWidth);
  setUniformValue(material, 'scanEdgeSoftness', settings.scanEdgeSoftness);
  setUniformValue(material, 'explodeProgress', settings.explodeProgress);
  setUniformValue(material, 'explodeStrength', settings.explodeStrength);
  setUniformValue(material, 'explodeTurbulence', settings.explodeTurbulence);
  setUniformValue(material, 'returnToNormal', settings.returnToNormal ? 1 : 0);
  setUniformValue(material, 'colorMode', colorModeToUniform(settings.colorMode));
  setUniformValue(material, 'flowDirection', waveAxisToUniform(settings.flowDirection));
  setUniformValue(material, 'noiseSpeed', settings.noiseSpeed);
  setUniformValue(material, 'noiseScale', settings.noiseScale);
  applyGaussianEllipsoidUniformSettings(material, settings);
  material.depthWrite = settings.depthWrite;
  material.blending = blendingToThree(settings.blending);
  material.needsUpdate = true;
}

export function applyGaussianEllipsoidUniformSettings(
  material: THREE.ShaderMaterial,
  settings: Pick<
    ParticleSpriteRenderSettings,
    | 'ellipsoidSize'
    | 'splatScale'
    | 'maxOpacity'
    | 'minRadius'
    | 'maxRadius'
    | 'blurSoftness'
    | 'gaussianFalloff'
    | 'alphaCutoff'
    | 'useSourceOpacity'
    | 'useSourceScale'
  >,
) {
  const radius = clampGaussianRadius(settings.minRadius, settings.maxRadius);
  setUniformValue(material, 'ellipsoidSize', settings.ellipsoidSize);
  setUniformValue(material, 'splatScale', settings.splatScale);
  setUniformValue(material, 'maxOpacity', clamp01(settings.maxOpacity));
  setUniformValue(material, 'minRadius', radius.minRadius);
  setUniformValue(material, 'maxRadius', radius.maxRadius);
  setUniformValue(material, 'blurSoftness', Math.max(settings.blurSoftness, 0.001));
  setUniformValue(material, 'gaussianFalloff', Math.max(settings.gaussianFalloff, 0.001));
  setUniformValue(material, 'alphaCutoff', Math.max(settings.alphaCutoff, 0));
  setUniformValue(material, 'useSourceOpacity', settings.useSourceOpacity ? 1 : 0);
  setUniformValue(material, 'useSourceScale', settings.useSourceScale ? 1 : 0);
}

export function createGaussianRenderDomainUniforms() {
  return {
    domainCount: { value: 0 },
    domainShape: { value: new Array(MAX_RENDER_DOMAINS).fill(0) },
    domainInverseMatrix: { value: Array.from({ length: MAX_RENDER_DOMAINS }, () => new THREE.Matrix4()) },
    domainParamsA: { value: Array.from({ length: MAX_RENDER_DOMAINS }, () => new THREE.Vector4(0, 1, -1, -1)) },
    domainParamsB: { value: Array.from({ length: MAX_RENDER_DOMAINS }, () => new THREE.Vector4(-1, -1, 0, 0)) },
    domainScale: { value: Array.from({ length: MAX_RENDER_DOMAINS }, () => new THREE.Vector4(1, 1, 1, 0)) },
    domainColorTint: { value: Array.from({ length: MAX_RENDER_DOMAINS }, () => new THREE.Vector4(1, 1, 1, 0)) },
  };
}

export function applyGaussianRenderDomainUniforms(
  material: THREE.ShaderMaterial,
  renderDomains: RenderDomainState | null,
) {
  const evaluated = renderDomains ? evaluateRenderDomains(renderDomains) : null;
  const domains = evaluated ? sortRenderDomainsForShader(evaluated.domains) : [];
  setUniformValue(material, 'domainCount', domains.length);

  const shapes = material.uniforms.domainShape.value as number[];
  const inverseMatrices = material.uniforms.domainInverseMatrix.value as THREE.Matrix4[];
  const paramsA = material.uniforms.domainParamsA.value as THREE.Vector4[];
  const paramsB = material.uniforms.domainParamsB.value as THREE.Vector4[];
  const scales = material.uniforms.domainScale.value as THREE.Vector4[];
  const tints = material.uniforms.domainColorTint.value as THREE.Vector4[];

  for (let index = 0; index < MAX_RENDER_DOMAINS; index += 1) {
    const domain = domains[index];
    if (!domain) {
      shapes[index] = 0;
      inverseMatrices[index].identity();
      paramsA[index].set(0, 1, -1, -1);
      paramsB[index].set(-1, -1, 0, 0);
      scales[index].set(1, 1, 1, 0);
      tints[index].set(1, 1, 1, 0);
      continue;
    }

    shapes[index] = domainShapeToUniform(domain.shape);
    inverseMatrices[index].copy(renderDomainToMatrix(domain)).invert();
    paramsA[index].set(
      Math.max(domain.softness, 0.0001),
      Math.max(domain.falloff, 0.0001),
      domain.renderOverride.splatScale ?? -1,
      domain.renderOverride.opacity ?? -1,
    );
    paramsB[index].set(
      domain.renderOverride.blurSoftness ?? -1,
      domain.renderOverride.gaussianFalloff ?? -1,
      domain.renderOverride.hidden ? 1 : 0,
      0,
    );
    scales[index].set(domain.scale.x, domain.scale.y, domain.scale.z, 0);
    tints[index].set(
      domain.renderOverride.colorTint?.[0] ?? 1,
      domain.renderOverride.colorTint?.[1] ?? 1,
      domain.renderOverride.colorTint?.[2] ?? 1,
      domain.renderOverride.colorTint ? 1 : 0,
    );
  }
}

function applyParticleSpriteObjectVisibility(
  pointCloud: THREE.Points,
  gaussianEllipsoids: THREE.Mesh,
  renderStyle: ParticleRenderStyle,
) {
  pointCloud.visible = renderStyle === 'point';
  gaussianEllipsoids.visible = renderStyle === 'gaussianEllipsoid';
}

function setUniformValue(material: THREE.ShaderMaterial, name: string, value: unknown) {
  if (!material.uniforms[name]) {
    material.uniforms[name] = { value };
    return;
  }

  material.uniforms[name].value = value;
}

export function colorModeToUniform(mode: ParticleSpriteColorMode) {
  switch (mode) {
    case 'velocity':
      return 1;
    case 'age':
      return 2;
    case 'sourceColor':
      return 0;
  }
}

export function blendingToThree(blending: ParticleSpriteBlending) {
  return blending === 'additive' ? THREE.AdditiveBlending : THREE.NormalBlending;
}

export function waveAxisToUniform(axis: ParticleSpriteRenderSettings['waveAxis']) {
  switch (axis) {
    case 'x':
      return 0;
    case 'y':
      return 1;
    case 'z':
      return 2;
    case 'radial':
      return 3;
  }
}

export function scanDirectionToUniform(direction: ParticleSpriteRenderSettings['scanDirection']) {
  switch (direction) {
    case 'x':
      return 0;
    case 'y':
      return 1;
    case 'z':
      return 2;
  }
}

export function debugFlowModeToUniform(mode: ParticleSpriteDebugFlowMode) {
  switch (mode) {
    case 'off':
      return 0;
    case 'normal':
      return 1;
    case 'exaggerated':
      return 2;
  }
}

export function flowFieldTypeToUniform(type: ParticleFlowFieldType) {
  switch (type) {
    case 'none':
      return 0;
    case 'wave':
      return 1;
    case 'vortex':
      return 2;
    case 'vortexTurbulence':
      return 3;
    case 'turbulence':
      return 4;
  }
}

export function flowAxisToUniform(axis: ParticleFlowAxis) {
  switch (axis) {
    case 'x':
      return 0;
    case 'y':
      return 1;
    case 'z':
      return 2;
  }
}

export function domainShapeToUniform(shape: 'box' | 'sphere' | 'cylinder' | 'planeBand') {
  switch (shape) {
    case 'sphere':
      return 1;
    case 'cylinder':
      return 2;
    case 'planeBand':
      return 3;
    case 'box':
      return 0;
  }
}

export function applyParticleSpriteTimeUniform(material: THREE.ShaderMaterial, timeSeconds: number) {
  setUniformValue(material, 'time', timeSeconds);
}

export function estimateFlowDisplacementScale(
  flowStrength: number,
  boundsDiagonal: number,
  transitionProgress = 1,
) {
  return Math.abs(flowStrength) * Math.max(0, boundsDiagonal) * Math.min(1, Math.max(0, transitionProgress));
}

export function estimateDebugFlowDisplacementScale(
  mode: ParticleSpriteDebugFlowMode,
  flowStrength: number,
  boundsDiagonal: number,
  transitionProgress = 1,
) {
  if (mode === 'off' || Math.abs(flowStrength) <= 0 || transitionProgress <= 0) {
    return 0;
  }

  const strength = mode === 'exaggerated' ? Math.max(Math.abs(flowStrength), 0.12) : Math.abs(flowStrength);
  return estimateFlowDisplacementScale(strength, boundsDiagonal, transitionProgress);
}

export function estimateVortexFlowDisplacementScale(settings: Pick<
  ParticleSpriteRenderSettings,
  | 'flowFieldType'
  | 'flowStrength'
  | 'vortexStrength'
  | 'axialStrength'
  | 'turbulenceStrength'
  | 'maxOffsetClamp'
  | 'debugFlowMode'
  | 'transitionProgress'
>, boundsDiagonal: number) {
  if (
    settings.flowFieldType === 'none' ||
    settings.debugFlowMode === 'off' ||
    Math.abs(settings.flowStrength) <= 0 ||
    settings.transitionProgress <= 0 ||
    boundsDiagonal <= 0
  ) {
    return 0;
  }

  const unclamped =
    settings.flowFieldType === 'turbulence'
      ? settings.turbulenceStrength
      : settings.flowFieldType === 'vortex'
        ? settings.vortexStrength + settings.axialStrength
        : settings.vortexStrength + settings.axialStrength + settings.turbulenceStrength;
  const master = Math.min(Math.max(Math.abs(settings.flowStrength) / 0.035, 0), 4);
  const clamp = (settings.debugFlowMode === 'exaggerated'
    ? Math.max(settings.maxOffsetClamp, 0.08)
    : Math.max(settings.maxOffsetClamp, 0)) * boundsDiagonal;
  return Math.min(unclamped * master * settings.transitionProgress * boundsDiagonal, clamp || Infinity);
}

export function clampGaussianRadius(minRadius: number, maxRadius: number) {
  const safeMin = Math.max(Number.isFinite(minRadius) ? minRadius : 0, 0);
  const safeMax = Math.max(Number.isFinite(maxRadius) ? maxRadius : safeMin, safeMin);

  return {
    minRadius: Math.min(safeMin, safeMax),
    maxRadius: safeMax,
  };
}

export function estimateGaussianAlpha(
  r2: number,
  maxOpacity: number,
  sourceOpacity: number,
  blurSoftness: number,
  gaussianFalloff: number,
) {
  const falloff = Math.max(Math.max(blurSoftness, gaussianFalloff), 0.001);
  return Math.exp(-Math.max(r2, 0) * falloff) * clamp01(maxOpacity) * clamp01(sourceOpacity);
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}
