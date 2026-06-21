export type RenderModeId = 'gaussian' | 'particle' | 'debug' | 'hybrid';

export type RenderModeLifecycleContext = {
  readonly canvas: HTMLCanvasElement;
};

export interface RenderMode {
  readonly id: RenderModeId;
  readonly label: string;
  mount(context: RenderModeLifecycleContext): void;
  dispose(): void;
}
