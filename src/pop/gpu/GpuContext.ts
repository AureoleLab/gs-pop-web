import type * as THREE from 'three';

export type GpuContext = {
  readonly renderer?: THREE.WebGLRenderer;
  readonly gl: WebGL2RenderingContext;
  readonly maxTextureSize: number;
  readonly supportsFloatTextures: boolean;
};

export function createGpuContext(canvas: HTMLCanvasElement): GpuContext {
  const gl = canvas.getContext('webgl2');

  if (!gl) {
    throw new Error('WebGL2 is required for GPU particle simulation.');
  }

  return {
    gl,
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    supportsFloatTextures: Boolean(gl.getExtension('EXT_color_buffer_float')),
  };
}

export function createGpuContextFromRenderer(renderer: THREE.WebGLRenderer): GpuContext {
  const gl = renderer.getContext();

  if (!(gl instanceof WebGL2RenderingContext)) {
    throw new Error('WebGL2 is required for GPU particle simulation.');
  }

  return {
    renderer,
    gl,
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    supportsFloatTextures: Boolean(gl.getExtension('EXT_color_buffer_float')),
  };
}
