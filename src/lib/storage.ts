import { SavedMapSchema, type SavedMap } from "./map-file";

/*
 * Saved maps live in the browser's localStorage: a small (~5 MB) key-value store
 * per website. It survives reloads, but it's tied to THIS browser on THIS device,
 * and clearing site data deletes it. The UI says so.
 *
 * Only call these from event handlers or effects: localStorage doesn't exist on the server.
 */

const KEY = "systems.savedMaps.v1";

type Result = { ok: true } | { ok: false; error: string };

/** All saved maps, newest first. Invalid entries (edited by hand, old format) are skipped. */
export function listSavedMaps(): SavedMap[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .map((entry) => SavedMapSchema.safeParse(entry))
      .filter((r) => r.success)
      .map((r) => r.data)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return []; // storage blocked (private mode) or corrupt JSON
  }
}

function writeAll(maps: SavedMap[]): Result {
  try {
    localStorage.setItem(KEY, JSON.stringify(maps));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Couldn't save: browser storage is full or blocked (e.g. private browsing).",
    };
  }
}

/** Save a map; a map with the same name (any capitalisation) is replaced. */
export function saveMap(map: SavedMap): Result {
  const others = listSavedMaps().filter((m) => m.name.toLowerCase() !== map.name.toLowerCase());
  return writeAll([map, ...others]);
}

export function deleteSavedMap(name: string): Result {
  return writeAll(listSavedMaps().filter((m) => m.name !== name));
}
