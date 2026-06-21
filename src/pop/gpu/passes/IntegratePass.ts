import * as THREE from 'three';
import type { GpuPass } from '@/pop/gpu/GpuPass';
import type { ParticleStateTextures } from '@/pop/gpu/StateTextures';
import { FullscreenPass, createFullscreenMaterial } from '@/pop/gpu/passes/FullscreenPass';

const POSITION_FRAGMENT_SHADER = `
uniform sampler2D positionAgeTexture;
uniform sampler2D basePositionAgeTexture;
uniform sampler2D velocityLifeTexture;
uniform float deltaTime;
uniform float maxDisplacement;
uniform float particleCount;
uniform vec2 textureSize;
varying vec2 vUv;

void main() {
  vec2 pixel = floor(vUv * textureSize);
  float index = pixel.y * textureSize.x + pixel.x;

  if (index >= particleCount) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec4 positionAge = texture2D(positionAgeTexture, vUv);
  vec3 restPosition = texture2D(basePositionAgeTexture, vUv).xyz;
  vec3 velocity = texture2D(velocityLifeTexture, vUv).xyz;
  vec3 nextPosition = positionAge.xyz + velocity * deltaTime;

  if (maxDisplacement > 0.0) {
    vec3 fromRest = nextPosition - restPosition;
    float distanceFromRest = length(fromRest);
    if (distanceFromRest > maxDisplacement) {
      nextPosition = restPosition + fromRest / max(distanceFromRest, 0.0001) * maxDisplacement;
    }
  }

  gl_FragColor = vec4(nextPosition, positionAge.w);
}
`;

const VELOCITY_FRAGMENT_SHADER = `
uniform sampler2D positionAgeTexture;
uniform sampler2D basePositionAgeTexture;
uniform sampler2D velocityLifeTexture;
uniform sampler2D forceMassTexture;
uniform float deltaTime;
uniform float drag;
uniform float maxDisplacement;
uniform float particleCount;
uniform vec2 textureSize;
varying vec2 vUv;

void main() {
  vec2 pixel = floor(vUv * textureSize);
  float index = pixel.y * textureSize.x + pixel.x;

  if (index >= particleCount) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec4 velocityLife = texture2D(velocityLifeTexture, vUv);
  vec4 forceMass = texture2D(forceMassTexture, vUv);
  vec3 position = texture2D(positionAgeTexture, vUv).xyz;
  vec3 restPosition = texture2D(basePositionAgeTexture, vUv).xyz;
  float mass = max(forceMass.w, 0.001);
  vec3 velocity = velocityLife.xyz + forceMass.xyz / mass * deltaTime;

  if (maxDisplacement > 0.0) {
    vec3 fromRest = position - restPosition;
    float distanceFromRest = length(fromRest);
    if (distanceFromRest >= maxDisplacement * 0.98) {
      vec3 outward = fromRest / max(distanceFromRest, 0.0001);
      velocity -= outward * max(dot(velocity, outward), 0.0);
    }
  }

  velocity *= max(0.0, 1.0 - drag * deltaTime);
  gl_FragColor = vec4(velocity, velocityLife.w);
}
`;

export class IntegratePass implements GpuPass {
  readonly id = 'integrate';
  private readonly positionPass: InlineFullscreenPass;
  private readonly velocityPass: InlineFullscreenPass;
  private readonly positionMaterial: THREE.ShaderMaterial;
  private readonly velocityMaterial: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, private readonly state: ParticleStateTextures) {
    this.positionMaterial = createFullscreenMaterial(POSITION_FRAGMENT_SHADER, {
      positionAgeTexture: { value: state.targets.positionAge.read.texture },
      basePositionAgeTexture: { value: state.initialDataTextures.positionAge },
      velocityLifeTexture: { value: state.targets.velocityLife.read.texture },
      deltaTime: { value: 0 },
      maxDisplacement: { value: 0 },
      particleCount: { value: state.layout.particleCount },
      textureSize: { value: new THREE.Vector2(state.width, state.height) },
    });
    this.velocityMaterial = createFullscreenMaterial(VELOCITY_FRAGMENT_SHADER, {
      positionAgeTexture: { value: state.targets.positionAge.read.texture },
      basePositionAgeTexture: { value: state.initialDataTextures.positionAge },
      velocityLifeTexture: { value: state.targets.velocityLife.read.texture },
      forceMassTexture: { value: state.targets.forceMass.read.texture },
      deltaTime: { value: 0 },
      drag: { value: 0.08 },
      maxDisplacement: { value: 0 },
      particleCount: { value: state.layout.particleCount },
      textureSize: { value: new THREE.Vector2(state.width, state.height) },
    });
    this.positionPass = new InlineFullscreenPass(renderer, this.positionMaterial);
    this.velocityPass = new InlineFullscreenPass(renderer, this.velocityMaterial);
  }

  setDrag(drag: number) {
    this.velocityMaterial.uniforms.drag.value = Math.max(0, drag);
  }

  setMaxDisplacement(maxDisplacement: number) {
    const value = Math.max(0, maxDisplacement);
    this.positionMaterial.uniforms.maxDisplacement.value = value;
    this.velocityMaterial.uniforms.maxDisplacement.value = value;
  }

  execute(deltaTime: number) {
    const clampedDeltaTime = Math.min(deltaTime, 1 / 30);
    this.velocityMaterial.uniforms.positionAgeTexture.value = this.state.targets.positionAge.read.texture;
    this.velocityMaterial.uniforms.velocityLifeTexture.value = this.state.targets.velocityLife.read.texture;
    this.velocityMaterial.uniforms.forceMassTexture.value = this.state.targets.forceMass.read.texture;
    this.velocityMaterial.uniforms.deltaTime.value = clampedDeltaTime;
    this.velocityPass.render(this.state.targets.velocityLife.write);
    this.state.targets.velocityLife.swap();

    this.positionMaterial.uniforms.positionAgeTexture.value = this.state.targets.positionAge.read.texture;
    this.positionMaterial.uniforms.velocityLifeTexture.value = this.state.targets.velocityLife.read.texture;
    this.positionMaterial.uniforms.deltaTime.value = clampedDeltaTime;
    this.positionPass.render(this.state.targets.positionAge.write);
    this.state.targets.positionAge.swap();
  }

  dispose() {
    this.positionPass.dispose();
    this.velocityPass.dispose();
  }
}

class InlineFullscreenPass extends FullscreenPass {
  constructor(renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial) {
    super(renderer, material);
  }

  render(target: THREE.WebGLRenderTarget) {
    this.renderTo(target);
  }
}
