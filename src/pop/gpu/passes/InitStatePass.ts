import * as THREE from 'three';
import type { GpuPass } from '@/pop/gpu/GpuPass';
import type { ParticleStateTextures, StateTextureName } from '@/pop/gpu/StateTextures';
import { FullscreenPass, createFullscreenMaterial } from '@/pop/gpu/passes/FullscreenPass';

const COPY_FRAGMENT_SHADER = `
uniform sampler2D sourceTexture;
varying vec2 vUv;

void main() {
  gl_FragColor = texture2D(sourceTexture, vUv);
}
`;

export class InitStatePass extends FullscreenPass implements GpuPass {
  readonly id = 'init-state';
  private readonly material: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, private readonly state: ParticleStateTextures) {
    const material = createFullscreenMaterial(COPY_FRAGMENT_SHADER, {
      sourceTexture: { value: null },
    });
    super(renderer, material);
    this.material = material;
  }

  execute() {
    for (const name of this.state.names) {
      this.copy(name);
    }

    this.state.swapAll();
  }

  private copy(name: StateTextureName) {
    this.material.uniforms.sourceTexture.value = this.state.initialDataTextures[name];
    this.renderTo(this.state.targets[name].write);
  }
}
