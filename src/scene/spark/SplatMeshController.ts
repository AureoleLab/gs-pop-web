import { SplatMesh } from '@sparkjsdev/spark';
import * as THREE from 'three';
import type { SplatAsset } from '@/scene/spark/SplatAsset';
import { SPARK_FILE_TYPE_BY_EXTENSION } from '@/scene/spark/sparkTypes';

type SplatMeshControllerOptions = {
  readonly scene: THREE.Object3D;
};

export class SplatMeshController {
  private mesh: SplatMesh | null = null;

  constructor(private readonly options: SplatMeshControllerOptions) {}

  async load(asset: SplatAsset, signal?: AbortSignal) {
    this.disposeCurrent();
    this.assertNotAborted(signal);

    if (asset.sourceKind === 'remote') {
      await this.assertRemoteAssetExists(asset.url, signal);
    }

    const mesh =
      asset.sourceKind === 'local'
        ? await this.createLocalMesh(asset, signal)
        : await this.createRemoteMesh(asset, signal);

    this.assertNotAborted(signal);
    this.mesh = mesh;
    this.options.scene.add(mesh);
    this.frameLoadedMesh(mesh);

    return {
      splatCount: this.readSplatCount(mesh),
    };
  }

  disposeCurrent() {
    if (!this.mesh) {
      return;
    }

    this.options.scene.remove(this.mesh);
    this.mesh.dispose();
    this.mesh = null;
  }

  setVisible(visible: boolean) {
    if (this.mesh) {
      this.mesh.visible = visible;
    }
  }

  dispose() {
    this.disposeCurrent();
  }

  private async createRemoteMesh(asset: SplatAsset, signal?: AbortSignal) {
    if (asset.sourceKind !== 'remote') {
      throw new Error('Expected remote splat asset.');
    }

    const mesh = new SplatMesh({
      url: asset.url,
      fileName: asset.name,
      fileType: SPARK_FILE_TYPE_BY_EXTENSION[asset.extension],
    });

    await this.waitForMesh(mesh, signal);
    return mesh;
  }

  private async createLocalMesh(asset: SplatAsset, signal?: AbortSignal) {
    if (asset.sourceKind !== 'local') {
      throw new Error('Expected local splat asset.');
    }

    const fileBytes = await asset.file.arrayBuffer();
    this.assertNotAborted(signal);

    const mesh = new SplatMesh({
      fileBytes,
      fileName: asset.name,
      fileType: SPARK_FILE_TYPE_BY_EXTENSION[asset.extension],
    });

    await this.waitForMesh(mesh, signal);
    return mesh;
  }

  private async waitForMesh(mesh: SplatMesh, signal?: AbortSignal) {
    await mesh.initialized;
    this.assertNotAborted(signal);
  }

  private async assertRemoteAssetExists(url: string, signal?: AbortSignal) {
    if (!url.startsWith('/')) {
      return;
    }

    const response = await fetch(url, { method: 'HEAD', signal });

    if (!response.ok) {
      throw new Error(`Demo splat not found at ${url}. Add a supported file there or choose a local splat.`);
    }
  }

  private assertNotAborted(signal?: AbortSignal) {
    if (signal?.aborted) {
      throw new DOMException('Splat load was cancelled.', 'AbortError');
    }
  }

  private frameLoadedMesh(mesh: SplatMesh) {
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.setScalar(1);
  }

  private readSplatCount(mesh: SplatMesh) {
    try {
      return mesh.splats?.getNumSplats() ?? mesh.packedSplats?.numSplats ?? null;
    } catch {
      return null;
    }
  }
}
