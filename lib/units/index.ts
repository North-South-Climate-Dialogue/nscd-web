import unitData from "@/data/units.json";
import { getVocabById } from "@/lib/vocabulary";
import type { VocabEntry } from "@/types/vocabulary";

/**
 * Learning-path levels, in play order. Edit data/units.json to change them.
 * A unit's id must never change once people have played it: scores use it.
 */
export interface UnitSummary {
  id: string;
  level: number; // 1-based position on the path
  title: string;
  titleZh: string;
  wordCount: number;
}

export interface Unit extends UnitSummary {
  entries: VocabEntry[];
}

const units: Unit[] = unitData.map((u, i) => {
  const entries = u.terms.map((termId) => {
    const entry = getVocabById(termId);
    // Fail the build rather than silently drop a word from a level
    if (!entry) throw new Error(`data/units.json: "${termId}" in "${u.id}" is not in vocabulary.json`);
    return entry;
  });
  return {
    id: u.id,
    level: i + 1,
    title: u.title,
    titleZh: u.titleZh,
    wordCount: entries.length,
    entries,
  };
});

export function getUnitSummaries(): UnitSummary[] {
  return units.map(({ entries: _entries, ...summary }) => summary);
}

export function getUnit(id: string): Unit | undefined {
  return units.find((u) => u.id === id);
}
