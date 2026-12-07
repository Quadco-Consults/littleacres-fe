"use client";

// Client-side farm database.
//
// One shared, typed state object persisted to localStorage and synchronised
// across tabs. Every page reads through `useDB` / `useCollection`, so data
// entered on one screen (e.g. mortality in the daily log) shows up everywhere
// (batch counts, dashboard KPIs) and survives a refresh.
//
// This is the seam where a real API goes later: swap the persistence in
// `commit` / `load` for server calls and the page code does not change.

import { useCallback, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { createSeed, DB_VERSION } from "@/lib/data/seed";
import type { CollectionKey, FarmDB } from "@/lib/data/types";

const STORAGE_KEY = "lafms:db";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

type Listener = () => void;

let state: FarmDB | null = null;
let serverSnapshot: FarmDB | null = null;
const listeners = new Set<Listener>();

function revive(_key: string, value: unknown) {
  return typeof value === "string" && ISO_DATE.test(value) ? new Date(value) : value;
}

function load(): FarmDB {
  const seed = createSeed();
  if (typeof window === "undefined") return seed;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw, revive) as Partial<FarmDB>;
    // Schema changed: keep the user signed in, reseed the data.
    if (parsed.version !== DB_VERSION) return { ...seed, session: parsed.session ?? null };
    return { ...seed, ...parsed, settings: { ...seed.settings, ...parsed.settings } };
  } catch {
    return seed;
  }
}

function persist(next: FarmDB) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Quota exceeded or private mode: keep working in memory, but say so.
    toast.error("Couldn’t save on this device", {
      id: "persist-failed",
      description: "Browser storage is full. Remove large photos or export a backup in Settings.",
    });
  }
}

function getSnapshot(): FarmDB {
  if (!state) state = load();
  return state;
}

function getServerSnapshot(): FarmDB {
  if (!serverSnapshot) serverSnapshot = createSeed();
  return serverSnapshot;
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Apply a change to the database. All writes go through here. */
export function updateDB(recipe: (db: FarmDB) => FarmDB) {
  const next = recipe(getSnapshot());
  state = next;
  persist(next);
  emit();
}

export function getDB(): FarmDB {
  return getSnapshot();
}

/** Restore demo data. The current session is kept. */
export function resetDB() {
  const session = getSnapshot().session;
  updateDB(() => ({ ...createSeed(), session }));
}

/** Subscribe to a slice of the database. Selectors must return existing references (derive in useMemo). */
export function useDB<T>(selector: (db: FarmDB) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(getSnapshot()),
    () => selector(getServerSnapshot())
  );
}

type SetCollection<T> = (next: T[] | ((prev: T[]) => T[])) => void;

/**
 * Drop-in replacement for `useState(mockX)`:
 *   const [sales, setSales] = useCollection("sales");
 */
export function useCollection<K extends CollectionKey>(
  key: K
): [FarmDB[K], SetCollection<FarmDB[K][number]>] {
  const items = useDB((db) => db[key]);
  const set = useCallback<SetCollection<FarmDB[K][number]>>(
    (next) =>
      updateDB((db) => ({
        ...db,
        [key]: typeof next === "function" ? next(db[key] as FarmDB[K][number][]) : next,
      })),
    [key]
  );
  return [items, set];
}

const noopSubscribe = () => () => {};

/** False during SSR and hydration, true once the browser store is readable. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}
