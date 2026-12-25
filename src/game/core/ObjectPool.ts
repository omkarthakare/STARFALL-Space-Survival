export interface Poolable {
  active: boolean;
}

export class ObjectPool<T extends Poolable> {
  private items: T[];
  private factory: () => T;
  private maxSize: number;

  constructor(factory: () => T, initialSize: number, maxSize: number) {
    this.factory = factory;
    this.maxSize = maxSize;
    this.items = Array.from({ length: initialSize }, () => factory());
  }

  acquire(): T | null {
    for (let i = 0; i < this.items.length; i++) {
      if (!this.items[i].active) {
        this.items[i].active = true;
        return this.items[i];
      }
    }
    if (this.items.length < this.maxSize) {
      const next = this.factory();
      next.active = true;
      this.items.push(next);
      return next;
    }
    return null;
  }

  forEachActive(cb: (item: T, index: number) => void): void {
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) {
        cb(this.items[i], i);
      }
    }
  }

  getAll(): readonly T[] {
    return this.items;
  }

  clearAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }
}
