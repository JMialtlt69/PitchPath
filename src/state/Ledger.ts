// Ledger.ts: the transactional part. Each finished game is saved as a dated record
// in localStorage, and records can be listed, filtered, deleted and reset.
import { isDifficulty, type Difficulty } from "../engine/Difficulty.js";

export interface AttemptRecord {
  id: string;
  unitId: string;
  unitTitle: string;
  correct: number;
  total: number;
  xp: number;
  passed: boolean;
  difficulty: Difficulty;
  timestamp: number;
}

export class StorageError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "StorageError";
  }
}

const STORAGE_KEY = "pitch-path.ledger.v1";

/** Type guard: checks a value loaded from storage really is an AttemptRecord. */
export function isAttemptRecord(value: unknown): value is AttemptRecord {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.unitId === "string" &&
    typeof r.unitTitle === "string" &&
    typeof r.correct === "number" &&
    typeof r.total === "number" &&
    typeof r.xp === "number" &&
    typeof r.passed === "boolean" &&
    isDifficulty(r.difficulty) &&
    typeof r.timestamp === "number"
  );
}

export class Ledger {
  private records: AttemptRecord[] = [];
  /** Set when saved data was unreadable and had to be skipped. */
  public lastWarning: string | null = null;

  constructor(private readonly storage: Storage = window.localStorage) {
    this.load();
  }

  load(): void {
    this.lastWarning = null;
    let raw: string | null;
    try {
      raw = this.storage.getItem(STORAGE_KEY);
    } catch (err) {
      this.records = [];
      this.lastWarning = "Storage is not available. Progress will not be saved.";
      return;
    }
    if (!raw) {
      this.records = [];
      return;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new StorageError("Saved ledger is not a list");
      const valid = parsed.filter(isAttemptRecord);
      if (valid.length !== parsed.length) {
        this.lastWarning = `Skipped ${parsed.length - valid.length} damaged record(s).`;
      }
      this.records = valid;
    } catch (err) {
      this.records = [];
      this.lastWarning = "Saved progress was damaged and has been cleared.";
    }
  }

  private save(): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (err) {
      throw new StorageError("Could not save progress (storage full or blocked).", err);
    }
  }

  /** Create: add a new attempt and save. */
  add(entry: Omit<AttemptRecord, "id" | "timestamp">): AttemptRecord {
    const record: AttemptRecord = {
      ...entry,
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    this.records.push(record);
    this.save();
    return record;
  }

  /** Read: all records, newest first, optionally for one unit. */
  list(unitId?: string): AttemptRecord[] {
    const items = unitId ? this.records.filter((r) => r.unitId === unitId) : this.records;
    return [...items].sort((a, b) => b.timestamp - a.timestamp);
  }

  /** Delete one record. */
  remove(id: string): boolean {
    const before = this.records.length;
    this.records = this.records.filter((r) => r.id !== id);
    if (this.records.length === before) return false;
    this.save();
    return true;
  }

  /** Delete everything. */
  reset(): void {
    this.records = [];
    this.save();
  }

  totalXp(): number {
    return this.records.reduce((sum, r) => sum + r.xp, 0);
  }

  isCompleted(unitId: string): boolean {
    return this.records.some((r) => r.unitId === unitId && r.passed);
  }

  bestScore(unitId: string): AttemptRecord | undefined {
    return this.list(unitId).sort((a, b) => b.correct / b.total - a.correct / a.total)[0];
  }
}
