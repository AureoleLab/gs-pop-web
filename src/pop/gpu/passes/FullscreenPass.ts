import * as THREE from 'three';
import { FULLSCREEN_VERTEX_SHADER } from '@/pop/gpu/ShaderCompiler';

export abstract class FullscreenPass {
  protected readonly scene = new THREE.Scene();
  protected readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  protected readonly mesh: THREE.Mesh;

  protected constructor(protected readonly renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.scene.add(this.mesh);
  }

  protected renderTo(target: THREE.WebGLRenderTarget) {
    const previousTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(previousTarget);
  }

  dispose() {
    this.mesh.geometry.dispose();

    if (Array.isArray(this.mesh.material)) {
      for (const material of this.mesh.material) {
        material.dispose();
      }
    } else {
      this.mesh.material.dispose();
    }
  }
}

export function createFullscreenMaterial(fragmentShader: string, uniforms: THREE.ShaderMaterialParameters['uniforms']) {
  return new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
}
