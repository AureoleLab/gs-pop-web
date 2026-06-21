import * as THREE from 'three';
import type { GpuPass } from '@/pop/gpu/GpuPass';
import type { ParticleStateTextures } from '@/pop/gpu/StateTextures';
import { FullscreenPass, createFullscreenMaterial } from '@/pop/gpu/passes/FullscreenPass';

const LIFE_FRAGMENT_SHADER = `
uniform sampler2D positionAgeTexture;
uniform sampler2D basePositionAgeTexture;
uniform sampler2D velocityLifeTexture;
uniform float deltaTime;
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
  float life = max(texture2D(velocityLifeTexture, vUv).w, 0.001);
  float nextAge = positionAge.w + deltaTime;

  if (nextAge > life) {
    gl_FragColor = vec4(texture2D(basePositionAgeTexture, vUv).xyz, 0.0);
    return;
  }

  gl_FragColor = vec4(positionAge.xyz, nextAge);
}
`;

export class LifePass extends FullscreenPass implements GpuPass {
  readonly id = 'life';
  private readonly material: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, private readonly state: ParticleStateTextures) {
    const material = createFullscreenMaterial(LIFE_FRAGMENT_SHADER, {
      positionAgeTexture: { value: state.targets.positionAge.read.texture },
      basePositionAgeTexture: { value: state.initialDataTextures.positionAge },
      velocityLifeTexture: { value: state.targets.velocityLife.read.texture },
      deltaTime: { value: 0 },
      particleCount: { value: state.layout.particleCount },
      textureSize: { value: new THREE.Vector2(state.width, state.height) },
    });
    super(renderer, material);
    this.material = material;
  }

  execute(deltaTime: number) {
    this.material.uniforms.positionAgeTexture.value = this.state.targets.positionAge.read.texture;
    this.material.uniforms.velocityLifeTexture.value = this.state.targets.velocityLife.read.texture;
    this.material.uniforms.deltaTime.value = Math.min(deltaTime, 1 / 30);
    this.renderTo(this.state.targets.positionAge.write);
    this.state.targets.positionAge.swap();
  }
}
