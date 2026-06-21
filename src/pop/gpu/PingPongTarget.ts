export type DisposableTarget = {
  dispose(): void;
};

export class PingPongTarget<TTarget extends DisposableTarget> {
  constructor(
    public read: TTarget,
    public write: TTarget,
  ) {}

  swap() {
    const previousRead = this.read;
    this.read = this.write;
    this.write = previousRead;
  }

  dispose() {
    this.read.dispose();

    if (this.write !== this.read) {
      this.write.dispose();
    }
  }
}
