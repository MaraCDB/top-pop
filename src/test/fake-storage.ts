/**
 * A storage kept in memory that can refuse writes, as when it is full, or any access, as when it is blocked.
 */
export class FakeStorage implements Storage {
  isFull = false;
  isBlocked = false;
  writes: string[] = [];
  private readonly entries: Map<string, string>;

  constructor(entries: Record<string, string> = {}) {
    this.entries = new Map(Object.entries(entries));
  }

  private open(): Map<string, string> {
    if (this.isBlocked) throw new DOMException('Access denied', 'SecurityError');
    return this.entries;
  }

  get length() {
    return this.open().size;
  }

  key(index: number) {
    return [...this.open().keys()][index] ?? null;
  }

  getItem(key: string) {
    return this.open().get(key) ?? null;
  }

  setItem(key: string, value: string) {
    if (this.isFull) throw new DOMException('Storage is full', 'QuotaExceededError');
    this.open().set(key, value);
    this.writes.push(key);
  }

  removeItem(key: string) {
    this.open().delete(key);
  }

  clear() {
    this.open().clear();
  }
}
