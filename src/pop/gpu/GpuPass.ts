export interface GpuPass {
  readonly id: string;
  readonly ready?: boolean;
  execute(deltaTime: number): void;
  dispose(): void;
}

export type GpuPassError = {
  readonly passId: string;
  readonly message: string;
};
