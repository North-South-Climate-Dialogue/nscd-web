/**
 * Level scores: Supabase when signed in, localStorage otherwise.
 * Same idea as lib/progress/index.ts, which does this for learned words.
 *
 * Unlike learned words, errors are thrown so the UI can tell the player their
 * score wasn't saved.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { getBrowserSupabase } from "@/lib/auth/browser";
import { getAuth } from "@/lib/progress";
import { getUnitProgress, recordUnitScore } from "@/lib/supabase/learning";
import type { UnitProgressRow } from "@/lib/supabase/types";
import { PASS_MARK, scorePercent, type UnitProgress, type UnitRecord } from "@/lib/units/rules";

const STORAGE_KEY = "nscd.units.v1";
const CHANGE_EVENT = "nscd:units-changed";
const TRACK = "learn_mandarin"; // the only track until the Mandarin-speaker version

// ── Browser storage ──────────────────────────────────────────

function readLocal(): UnitProgress {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as UnitProgress) : {};
  } catch {
    return {};
  }
}

function writeLocal(progress: UnitProgress): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function saveLocal(unitId: string, score: number): UnitRecord {
  const all = readLocal();
  const prev = all[unitId];
  const record: UnitRecord = {
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    attempts: (prev?.attempts ?? 0) + 1,
    passedAt: prev?.passedAt ?? (score >= PASS_MARK ? new Date().toISOString() : null),
  };
  writeLocal({ ...all, [unitId]: record });
  return record;
}

// ── Moving browser scores to the account after sign-in ───────

let migration: Promise<void> | null = null;

function migrateLocal(client: SupabaseClient): Promise<void> {
  // Shared, so two components loading at once don't send scores twice
  migration ??= (async () => {
    for (const [unitId, record] of Object.entries(readLocal())) {
      await recordUnitScore(client, {
        track: TRACK,
        unitId,
        correct: record.bestScore,
        total: 100,
      });
      const { [unitId]: _sent, ...rest } = readLocal();
      writeLocal(rest);
    }
  })().finally(() => {
    migration = null;
  });
  return migration;
}

// ── Public API ───────────────────────────────────────────────

function toRecord(row: UnitProgressRow): UnitRecord {
  return { bestScore: row.best_score, attempts: row.attempts, passedAt: row.passed_at };
}

export async function loadUnitProgress(): Promise<{ signedIn: boolean; units: UnitProgress }> {
  const auth = await getAuth();
  if (!auth) return { signedIn: false, units: readLocal() };
  await migrateLocal(auth.client);
  const rows = await getUnitProgress(auth.client, TRACK);
  return {
    signedIn: true,
    units: Object.fromEntries(rows.map((r) => [r.unit_id, toRecord(r)])),
  };
}

/** Save a finished quiz. Keeps the best score; a pass is never taken away. */
export async function saveUnitScore(
  unitId: string,
  correct: number,
  total: number,
): Promise<UnitRecord> {
  const auth = await getAuth();
  const record = auth
    ? toRecord(await recordUnitScore(auth.client, { track: TRACK, unitId, correct, total }))
    : saveLocal(unitId, scorePercent(correct, total));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  return record;
}

/** Fires after a save, on changes from another tab, and on sign-in or sign-out. */
export function subscribeUnitProgress(handler: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) handler();
  };
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", onStorage);
  // Deferred: calling Supabase from inside its own auth callback can deadlock
  const sub = getBrowserSupabase()?.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT") setTimeout(handler, 0);
  });
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", onStorage);
    sub?.data.subscription.unsubscribe();
  };
}
