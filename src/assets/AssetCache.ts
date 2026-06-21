export class AssetCache<TAsset> {
  private readonly assets = new Map<string, TAsset>();

  set(id: string, asset: TAsset) {
    this.assets.set(id, asset);
  }

  get(id: string) {
    return this.assets.get(id);
  }

  clear(dispose?: (asset: TAsset) => void) {
    if (dispose) {
      for (const asset of this.assets.values()) {
        dispose(asset);
      }
    }

    this.assets.clear();
  }
}
