export interface PointSpriteBridge {
  readonly pointCount: number;
  setPointSize(size: number): void;
  dispose(): void;
}
