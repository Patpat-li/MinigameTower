export class ObjectPool<T> {
  private readonly free: T[];

  constructor(
    factory: () => T,
    private readonly capacity: number
  ) {
    this.free = Array.from({ length: capacity }, factory);
  }

  acquire(): T {
    const value = this.tryAcquire();
    if (!value) throw new Error('Object pool capacity exceeded');
    return value;
  }

  tryAcquire(): T | null {
    return this.free.pop() ?? null;
  }

  release(value: T): void {
    if (this.free.length < this.capacity) this.free.push(value);
  }
}
