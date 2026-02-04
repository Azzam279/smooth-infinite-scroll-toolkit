export class PageLRU {
  constructor(limit = 5) {
    this.limit = limit;
    this.map = new Map();
  }

  touch(cursor) {
    if (this.map.has(cursor)) {
      this.map.delete(cursor);
    }
    this.map.set(cursor, true);

    if (this.map.size > this.limit) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
      return oldest;
    }
    return null;
  }
}
