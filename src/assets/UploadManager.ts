export type UploadAsset = {
  readonly id: string;
  readonly file: File;
  readonly objectUrl: string;
};

export class UploadManager {
  createAsset(file: File): UploadAsset {
    return {
      id: crypto.randomUUID(),
      file,
      objectUrl: URL.createObjectURL(file),
    };
  }

  revoke(asset: UploadAsset) {
    URL.revokeObjectURL(asset.objectUrl);
  }
}
