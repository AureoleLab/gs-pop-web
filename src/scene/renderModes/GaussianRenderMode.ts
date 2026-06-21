import type { RenderMode, RenderModeLifecycleContext } from '@/scene/renderModes/RenderMode';

export class GaussianRenderMode implements RenderMode {
  readonly id = 'gaussian';
  readonly label = 'Gaussian';
  readonly adapter = 'spark';

  mount(_context: RenderModeLifecycleContext) {
    // SparkSceneLayer is the Phase 1 adapter for original 3DGS rendering.
  }

  dispose() {
    // No resources in Phase 0.
  }
}
