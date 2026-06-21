import type { Vec3 } from '@/pop/bridge/BaseSplatTable';

export type PointerBrushState = {
  readonly center: Vec3;
  readonly radius: number;
  readonly strength: number;
  readonly mode: 'attract' | 'repel' | 'paint';
};

export class PointerBrush {
  state: PointerBrushState = {
    center: [0, 0, 0],
    radius: 1,
    strength: 1,
    mode: 'attract',
  };

  update(state: Partial<PointerBrushState>) {
    this.state = { ...this.state, ...state };
  }
}
