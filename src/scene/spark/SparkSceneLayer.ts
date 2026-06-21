import * as THREE from 'three';
import type { SplatAsset } from '@/scene/spark/SplatAsset';
import { createSparkRenderer } from '@/scene/spark/createSparkRenderer';
import { SplatMeshController } from '@/scene/spark/SplatMeshController';
import type { SparkLoadResult, SparkViewerQuality } from '@/scene/spark/sparkTypes';

type SparkSceneLayerOptions = {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Object3D;
  readonly placeholder: THREE.Object3D;
};

export class SparkSceneLayer {
  private readonly sparkRenderer: THREE.Object3D;
  private readonly splatController: SplatMeshController;
  private abortController: AbortController | null = null;

  constructor(private readonly options: SparkSceneLayerOptions) {
    this.sparkRenderer = createSparkRenderer(options.renderer);
    this.splatController = new SplatMeshController({ scene: options.scene });
    this.options.scene.add(this.sparkRenderer);
  }

  async loadAsset(asset: SplatAsset): Promise<SparkLoadResult> {
    this.abortCurrentLoad();
    const abortController = new AbortController();
    this.abortController = abortController;

    try {
      const result = await this.splatController.load(asset, abortController.signal);
      return result;
    } finally {
      if (this.abortController === abortController) {
        this.abortController = null;
      }
    }
  }

  clearAsset() {
    this.abortCurrentLoad();
    this.splatController.disposeCurrent();
  }

  applyQuality(quality: SparkViewerQuality) {
    this.options.renderer.setPixelRatio(Math.min(window.devicePixelRatio * quality.pixelRatio, 2));

    const grid = this.options.placeholder.getObjectByName('Phase0PlaceholderGrid');

    if (grid) {
      grid.visible = quality.showGrid;
    }
  }

  setVisible(visible: boolean) {
    this.sparkRenderer.visible = visible;
    this.splatController.setVisible(visible);
  }

  dispose() {
    this.abortCurrentLoad();
    this.splatController.dispose();
    this.options.scene.remove(this.sparkRenderer);

    if ('dispose' in this.sparkRenderer && typeof this.sparkRenderer.dispose === 'function') {
      this.sparkRenderer.dispose();
    }
  }

  private abortCurrentLoad() {
    this.abortController?.abort();
    this.abortController = null;
  }
}
