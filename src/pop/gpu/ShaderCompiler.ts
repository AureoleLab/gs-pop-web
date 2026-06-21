export type ShaderCompileResult = {
  readonly vertexShader: string;
  readonly fragmentShader: string;
};

export class ShaderCompiler {
  compile(vertexShader: string, fragmentShader: string): ShaderCompileResult {
    validateShaderSource(vertexShader, 'vertex');
    validateShaderSource(fragmentShader, 'fragment');

    return {
      vertexShader,
      fragmentShader,
    };
  }
}

export function validateShaderSource(source: string, shaderType: 'vertex' | 'fragment') {
  if (!source.includes('void main')) {
    throw new Error(`${shaderType} shader is missing void main().`);
  }
}

export const FULLSCREEN_VERTEX_SHADER = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
