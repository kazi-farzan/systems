"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input, fieldClasses } from "@/components/ui/Input";
import { PRESETS, PRESET_BY_ID, type PresetId } from "@/data/presets";
import { cn } from "@/lib/cn";
import type { SavedMap } from "@/lib/map-file";
import { deleteSavedMap, listSavedMaps } from "@/lib/storage";

type TopBarProps = {
  mapName: string;
  presetId: PresetId | null;
  onLoadPreset: (id: PresetId) => void;
  onTidy: () => void;
  /** Returns an error message, or null on success. */
  onSave: (name: string) => string | null;
  onLoadSaved: (map: SavedMap) => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onReset: () => void;
};

/** Why saved maps can disappear: the brief asks us to say this plainly. */
function StorageNote() {
  return (
    <p className="border-2 border-ink bg-yellow px-3 py-2">
      Maps are saved in <strong>this browser only</strong>. They won&apos;t appear on other devices,
      and clearing your browser data deletes them. Use <strong>Export</strong> to keep a file copy.
    </p>
  );
}

function formatSavedAt(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export function TopBar(props: TopBarProps) {
  const { mapName, presetId } = props;
  const preset = presetId ? PRESET_BY_ID[presetId] : null;
  const [dialog, setDialog] = useState<"save" | "load" | null>(null);
  const [saved, setSaved] = useState<SavedMap[]>([]);
  const [name, setName] = useState(mapName);
  const [saveError, setSaveError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // localStorage is only read when a dialog opens (it doesn't exist during server rendering).
  function openSave() {
    setName(mapName);
    setSaveError(null);
    setSaved(listSavedMaps());
    setDialog("save");
  }

  function openLoad() {
    setConfirmDelete(null);
    setSaved(listSavedMaps());
    setDialog("load");
  }

  function submitSave(event: FormEvent) {
    event.preventDefault();
    const error = props.onSave(name);
    if (error) setSaveError(error);
    else setDialog(null);
  }

  // Deleting a saved map can't be undone, so it takes two clicks.
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  function remove(map: SavedMap) {
    if (confirmDelete !== map.name) {
      setConfirmDelete(map.name);
      return;
    }
    deleteSavedMap(map.name);
    setConfirmDelete(null);
    setSaved(listSavedMaps());
  }

  function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-importing the same file later
    if (file) props.onImportFile(file);
  }

  const willReplace = saved.some((m) => m.name.toLowerCase() === name.trim().toLowerCase());

  return (
    <div className="flex flex-wrap items-center gap-2 border-b-3 border-ink bg-surface px-4 py-2">
      <select
        aria-label="Load a preset"
        className={cn(fieldClasses, "w-auto cursor-pointer py-1.5 font-bold")}
        value={presetId ?? ""}
        onChange={(e) => e.target.value && props.onLoadPreset(e.target.value as PresetId)}
      >
        <option value="">Preset…</option>
        {PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <Button size="sm" variant="secondary" onClick={props.onTidy}>
        Tidy layout
      </Button>

      <span aria-hidden="true" className="mx-1 h-6 border-l-2 border-ink" />

      <Button size="sm" variant="secondary" onClick={openSave}>
        Save
      </Button>
      <Button size="sm" variant="secondary" onClick={openLoad}>
        Load
      </Button>
      <Button size="sm" variant="secondary" onClick={props.onExport}>
        Export .json
      </Button>
      <Button size="sm" variant="secondary" onClick={() => fileInput.current?.click()}>
        Import .json
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onFileChosen}
      />
      <Button size="sm" variant="danger" onClick={props.onReset}>
        Reset
      </Button>

      <p className="ml-auto truncate font-bold" title={mapName}>
        {mapName}
      </p>
      {preset && (
        <ButtonLink href={preset.demo.href} size="sm" variant="ghost">
          See it live →
        </ButtonLink>
      )}

      <Dialog open={dialog === "save"} onClose={() => setDialog(null)} title="Save map">
        <form onSubmit={submitSave} className="flex flex-col gap-4">
          <StorageNote />
          <Input
            label="Map name"
            value={name}
            maxLength={80}
            required
            onChange={(e) => setName(e.target.value)}
            error={saveError ?? undefined}
            hint={willReplace ? "A map with this name exists and will be replaced." : undefined}
          />
          <Button type="submit" className="self-start">
            {willReplace ? "Replace saved map" : "Save"}
          </Button>
        </form>
      </Dialog>

      <Dialog open={dialog === "load"} onClose={() => setDialog(null)} title="Load a saved map">
        <StorageNote />
        {saved.length === 0 ? (
          <p className="text-muted">No saved maps in this browser yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {saved.map((m) => (
              <li
                key={m.name}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-ink p-3"
              >
                <div>
                  <p className="font-bold">{m.name}</p>
                  <p className="text-xs text-muted">
                    {m.nodes.length} blocks · saved {formatSavedAt(m.savedAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      props.onLoadSaved(m);
                      setDialog(null);
                    }}
                  >
                    Load
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    aria-label={
                      confirmDelete === m.name
                        ? `Confirm: permanently delete ${m.name}`
                        : `Delete saved map ${m.name}`
                    }
                    onClick={() => remove(m)}
                  >
                    {confirmDelete === m.name ? "Confirm delete" : "Delete"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </div>
  );
}
