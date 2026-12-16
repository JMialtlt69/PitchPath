import { beforeEach, describe, expect, it } from "vitest";
import { Ledger, isAttemptRecord } from "./Ledger.js";

const KEY = "pitch-path.ledger.v1";

/** Minimal in-memory stand-in for window.localStorage. */
class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { return this.data.get(key) ?? null; }
  key(i: number) { return Array.from(this.data.keys())[i] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

const good = {
  id: "a1",
  unitId: "u1",
  unitTitle: "Musical alphabet",
  correct: 5,
  total: 6,
  xp: 50,
  passed: true,
  difficulty: "easy",
  timestamp: 1700000000000,
};

let storage: MemoryStorage;
beforeEach(() => { storage = new MemoryStorage(); });

describe("isAttemptRecord", () => {
  it("accepts a complete record", () => {
    expect(isAttemptRecord(good)).toBe(true);
  });

  it("rejects a record with a wrong field type", () => {
    expect(isAttemptRecord({ ...good, xp: "50" })).toBe(false);
  });

  it("rejects null and non-objects", () => {
    expect(isAttemptRecord(null)).toBe(false);
    expect(isAttemptRecord("record")).toBe(false);
  });
});

describe("Ledger", () => {
  it("starts empty when nothing is saved", () => {
    const ledger = new Ledger(storage);
    expect(ledger.list()).toEqual([]);
    expect(ledger.lastWarning).toBeNull();
  });

  it("recovers from corrupted JSON with a warning instead of throwing", () => {
    storage.setItem(KEY, "{not json");
    const ledger = new Ledger(storage);
    expect(ledger.list()).toEqual([]);
    expect(ledger.lastWarning).toMatch(/damaged/i);
  });

  it("skips damaged records and keeps the good ones", () => {
    storage.setItem(KEY, JSON.stringify([good, { id: "bad" }]));
    const ledger = new Ledger(storage);
    expect(ledger.list()).toHaveLength(1);
    expect(ledger.lastWarning).toMatch(/Skipped 1/);
  });

  it("saves an added attempt and reloads it", () => {
    const first = new Ledger(storage);
    first.add({ unitId: "u1", unitTitle: "Musical alphabet", correct: 6, total: 6, xp: 60, passed: true, difficulty: "hard" });
    const reloaded = new Ledger(storage);
    expect(reloaded.list()).toHaveLength(1);
    expect(reloaded.isCompleted("u1")).toBe(true);
  });
});
