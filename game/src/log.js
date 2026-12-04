// STARFALL CHARTER — log.js
// The discovery log: a visible, capped record of every find. Entries carry
// the game tick so the log is deterministic and replayable.

export class Log {
  constructor(cap) {
    this.cap = cap || 9;
    this.entries = [];
  }
  add(text, tick) {
    this.entries.push({ text, tick: tick || 0 });
    while (this.entries.length > this.cap) this.entries.shift();
  }
  recent(n) {
    return this.entries.slice(-n);
  }
  clear() {
    this.entries = [];
  }
}
