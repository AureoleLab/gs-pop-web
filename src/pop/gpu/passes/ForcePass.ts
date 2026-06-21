import * as THREE from 'three';
import type { GpuPass } from '@/pop/gpu/GpuPass';
import type { ParticleStateTextures } from '@/pop/gpu/StateTextures';
import { FullscreenPass, createFullscreenMaterial } from '@/pop/gpu/passes/FullscreenPass';

const FORCE_FRAGMENT_SHADER = `
uniform sampler2D positionAgeTexture;
uniform sampler2D basePositionAgeTexture;
uniform sampler2D velocityLifeTexture;
uniform sampler2D metadataTexture;
uniform vec3 gravity;
uniform vec3 attractor;
uniform vec3 wind;
uniform float radialStrength;
uniform float vortexStrength;
uniform int vortexAxis;
uniform float curlStrength;
uniform float turbulenceStrength;
uniform float restSpringStrength;
uniform float dampingStrength;
uniform float elapsedTime;
uniform float particleCount;
uniform vec2 textureSize;
varying vec2 vUv;

vec3 axisVector(int axis) {
  if (axis == 0) {
    return vec3(1.0, 0.0, 0.0);
  }
  if (axis == 2) {
    return vec3(0.0, 0.0, 1.0);
  }
  return vec3(0.0, 1.0, 0.0);
}

float hash31(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
}

float valueNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z) * 2.0 - 1.0;
}

vec3 noiseVector(vec3 p) {
  return vec3(
    valueNoise(p + vec3(11.5, 0.0, 0.0)),
    valueNoise(p + vec3(0.0, 19.7, 0.0)),
    valueNoise(p + vec3(0.0, 0.0, 29.3))
  );
}

vec3 curlNoise(vec3 p) {
  float e = 0.12;
  vec3 dx = vec3(e, 0.0, 0.0);
  vec3 dy = vec3(0.0, e, 0.0);
  vec3 dz = vec3(0.0, 0.0, e);
  vec3 py1 = noiseVector(p + dy);
  vec3 py0 = noiseVector(p - dy);
  vec3 pz1 = noiseVector(p + dz);
  vec3 pz0 = noiseVector(p - dz);
  vec3 px1 = noiseVector(p + dx);
  vec3 px0 = noiseVector(p - dx);
  float x = (py1.z - py0.z) - (pz1.y - pz0.y);
  float y = (pz1.x - pz0.x) - (px1.z - px0.z);
  float z = (px1.y - px0.y) - (py1.x - py0.x);
  return normalize(vec3(x, y, z) + vec3(0.0001));
}

void main() {
  vec2 pixel = floor(vUv * textureSize);
  float index = pixel.y * textureSize.x + pixel.x;

  if (index >= particleCount) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 position = texture2D(positionAgeTexture, vUv).xyz;
  vec3 restPosition = texture2D(basePositionAgeTexture, vUv).xyz;
  vec3 velocity = texture2D(velocityLifeTexture, vUv).xyz;
  float seed = texture2D(metadataTexture, vUv).x;
  vec3 toAttractor = attractor - position;
  float distanceToAttractor = max(length(toAttractor), 0.001);
  vec3 radial = normalize(toAttractor) * radialStrength / (1.0 + distanceToAttractor);

  vec3 axis = axisVector(vortexAxis);
  vec3 offsetFromAxis = position - attractor;
  vec3 radialFromAxis = offsetFromAxis - axis * dot(offsetFromAxis, axis);
  vec3 tangent = cross(axis, radialFromAxis);
  float tangentLength = length(tangent);
  vec3 vortex = tangentLength > 0.0001
    ? tangent / tangentLength * vortexStrength * smoothstep(0.02, 0.5, length(radialFromAxis))
    : vec3(0.0);

  vec3 animatedP = position * 1.65 + vec3(elapsedTime * 0.18, seed * 7.1, -elapsedTime * 0.13);
  vec3 curl = curlNoise(animatedP) * curlStrength;
  vec3 turbulence = noiseVector(animatedP * 1.7 + seed * 13.0) * turbulenceStrength;
  vec3 restSpring = (restPosition - position) * restSpringStrength;
  vec3 damping = -velocity * dampingStrength;
  vec3 force = gravity + wind + radial + vortex + curl + turbulence + restSpring + damping;
  gl_FragColor = vec4(force, 1.0);
}
`;

export type ForcePassSettings = {
  readonly gravityStrength: number;
  readonly radialStrength: number;
  readonly wind?: readonly [number, number, number];
  readonly vortexStrength?: number;
  readonly vortexAxis?: 'x' | 'y' | 'z';
  readonly curlStrength?: number;
  readonly turbulenceStrength?: number;
  readonly restSpringStrength?: number;
  readonly dampingStrength?: number;
};

export class ForcePass extends FullscreenPass implements GpuPass {
  readonly id = 'force';
  private readonly material: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, private readonly state: ParticleStateTextures) {
    const material = createFullscreenMaterial(FORCE_FRAGMENT_SHADER, {
      positionAgeTexture: { value: state.targets.positionAge.read.texture },
      basePositionAgeTexture: { value: state.initialDataTextures.positionAge },
      velocityLifeTexture: { value: state.targets.velocityLife.read.texture },
      metadataTexture: { value: state.targets.metadata.read.texture },
      gravity: { value: new THREE.Vector3(0, -0.25, 0) },
      attractor: { value: new THREE.Vector3(0, 0, 0) },
      wind: { value: new THREE.Vector3(0, 0, 0) },
      radialStrength: { value: 0.4 },
      vortexStrength: { value: 0 },
      vortexAxis: { value: 1 },
      curlStrength: { value: 0 },
      turbulenceStrength: { value: 0 },
      restSpringStrength: { value: 0 },
      dampingStrength: { value: 0 },
      elapsedTime: { value: 0 },
      particleCount: { value: state.layout.particleCount },
      textureSize: { value: new THREE.Vector2(state.width, state.height) },
    });
    super(renderer, material);
    this.material = material;
  }

  setSettings(settings: ForcePassSettings) {
    this.material.uniforms.gravity.value.set(0, -settings.gravityStrength, 0);
    this.material.uniforms.radialStrength.value = settings.radialStrength;
    const wind = settings.wind ?? [0, 0, 0];
    this.material.uniforms.wind.value.set(wind[0], wind[1], wind[2]);
    this.material.uniforms.vortexStrength.value = settings.vortexStrength ?? 0;
    this.material.uniforms.vortexAxis.value = axisToUniform(settings.vortexAxis ?? 'y');
    this.material.uniforms.curlStrength.value = settings.curlStrength ?? 0;
    this.material.uniforms.turbulenceStrength.value = settings.turbulenceStrength ?? 0;
    this.material.uniforms.restSpringStrength.value = settings.restSpringStrength ?? 0;
    this.material.uniforms.dampingStrength.value = settings.dampingStrength ?? 0;
  }

  execute(deltaTime = 1 / 60) {
    this.material.uniforms.positionAgeTexture.value = this.state.targets.positionAge.read.texture;
    this.material.uniforms.velocityLifeTexture.value = this.state.targets.velocityLife.read.texture;
    this.material.uniforms.metadataTexture.value = this.state.targets.metadata.read.texture;
    this.material.uniforms.elapsedTime.value += Math.min(Math.max(deltaTime, 0), 1 / 30);
    this.renderTo(this.state.targets.forceMass.write);
    this.state.targets.forceMass.swap();
  }
}

function axisToUniform(axis: 'x' | 'y' | 'z') {
  if (axis === 'x') {
    return 0;
  }
  if (axis === 'z') {
    return 2;
  }
  return 1;
}
