"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadUnitProgress, subscribeUnitProgress } from "@/lib/progress/units";
import type { UnitProgress } from "@/lib/units/rules";

export type UnitProgressState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; signedIn: boolean; units: UnitProgress };

/** Level scores for the current player, kept up to date after each quiz. */
export function useUnitProgress(): { state: UnitProgressState; reload: () => void } {
  const [state, setState] = useState<UnitProgressState>({ status: "loading" });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    let next: UnitProgressState;
    try {
      next = { status: "ready", ...(await loadUnitProgress()) };
    } catch (e) {
      console.error("Could not load level progress:", e);
      next = { status: "error" };
    }
    // Ignore a slow answer that a newer request has overtaken
    if (request === latest.current) setState(next);
  }, []);

  useEffect(() => {
    void reload();
    const off = subscribeUnitProgress(() => void reload());
    return () => {
      latest.current++;
      off();
    };
  }, [reload]);

  return { state, reload: () => void reload() };
}
