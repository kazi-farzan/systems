"use client";

import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import type { CategoryId } from "@/data/categories";
import { downloadText } from "@/lib/download";
import type { StarterFile, StarterFiles } from "@/lib/generators";

type GeneratedFile = StarterFile & { content: string };

const MIME: Record<StarterFile["language"], string> = {
  sql: "application/sql",
  json: "application/json",
  yaml: "application/yaml",
  env: "text/plain",
  text: "text/plain",
};

/** Copy + Download actions, shared by the file list and the viewer. */
function useFileActions() {
  const { toast } = useToast();
  return {
    copy: async (file: GeneratedFile) => {
      try {
        await navigator.clipboard.writeText(file.content);
        toast({ tone: "success", title: `Copied ${file.filename}` });
      } catch {
        toast({
          tone: "bad",
          title: "Couldn't copy",
          description: "Your browser blocked the clipboard. Use Download instead.",
        });
      }
    },
    download: (file: GeneratedFile) =>
      downloadText(file.filename, file.content, MIME[file.language]),
  };
}

/**
 * Light colouring for comments, so the explanations stand out from the code.
 * Only whole comments are coloured: no full syntax highlighter needed.
 */
function CodeLine({ line, language }: { line: string; language: StarterFile["language"] }) {
  if (language === "json") return <>{line}</>;
  const marker = language === "sql" ? "--" : "#";
  const trimmed = line.trimStart();
  if (trimmed.startsWith(marker)) return <span className="text-teal">{line}</span>;
  // Inline "# note" after code (YAML, the folder tree). Not for SQL, where -- could be inside a string.
  const at = language === "sql" ? -1 : line.indexOf(" # ");
  if (at === -1) return <>{line}</>;
  return (
    <>
      {line.slice(0, at)}
      <span className="text-teal">{line.slice(at)}</span>
    </>
  );
}

function CodeViewer({ file }: { file: GeneratedFile }) {
  const lines = file.content.replace(/\n$/, "").split("\n");
  return (
    <div
      className="relative max-h-[60vh] overflow-auto border-3 border-ink bg-ink font-mono text-[13px] leading-relaxed text-paper"
      // Scrollable regions must be reachable by keyboard.
      tabIndex={0}
      role="region"
      aria-label={`${file.filename} contents`}
    >
      <div className="flex min-w-max">
        <pre
          aria-hidden="true"
          className="sticky left-0 border-r-2 border-muted bg-ink px-3 py-3 text-right text-paper/60 select-none"
        >
          {lines.map((_, i) => i + 1).join("\n")}
        </pre>
        <pre className="px-4 py-3">
          <code>
            {lines.map((line, i) => (
              <span key={i}>
                <CodeLine line={line} language={file.language} />
                {"\n"}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}

function FileCard({
  file,
  relevant,
  onView,
  actions,
}: {
  file: StarterFile;
  relevant: boolean;
  onView: (file: GeneratedFile) => void;
  actions: ReturnType<typeof useFileActions>;
}) {
  return (
    <li
      className={file.skipped ? "border-2 border-dashed border-ink p-3" : "border-2 border-ink p-3"}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-mono font-bold">{file.filename}</h4>
        {relevant && (
          <Badge color="yellow" tilt="right">
            This block
          </Badge>
        )}
      </div>
      <p className="mt-1 text-muted">{file.description}</p>
      {file.skipped !== undefined ? (
        <p className="mt-2">
          <span className="font-bold">Not generated: </span>
          {file.skipped}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => onView(file)} aria-label={`View ${file.filename}`}>
            View
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => actions.copy(file)}
            aria-label={`Copy ${file.filename}`}
          >
            Copy
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => actions.download(file)}
            aria-label={`Download ${file.filename}`}
          >
            Download
          </Button>
        </div>
      )}
    </li>
  );
}

type StarterFilesTabProps = {
  starter: StarterFiles;
  /** The selected block's category: its files are listed first. */
  focus: CategoryId;
  /** e.g. "Booking / appointments", or null when no preset is loaded. */
  presetName: string | null;
};

export function StarterFilesTab({ starter, focus, presetName }: StarterFilesTabProps) {
  const [viewing, setViewing] = useState<GeneratedFile | null>(null);
  const actions = useFileActions();

  // Files about the selected block first; otherwise keep the usual order.
  const relevant = (f: StarterFile) => f.categories.includes(focus);
  const ordered = starter.files.toSorted((a, b) => Number(relevant(b)) - Number(relevant(a)));

  let intro: ReactNode = "Generated from the whole map. They change as you swap blocks.";
  if (presetName)
    intro = (
      <>
        Generated from the whole map and the {presetName} records. They change as you swap blocks.
      </>
    );

  return (
    <div className="flex flex-col gap-3">
      <p>{intro}</p>
      {starter.usingSample && (
        <p className="border-2 border-ink bg-yellow p-3">
          No preset is loaded, so the schema uses a small example (users and projects). Load a
          preset to see a real business schema.
        </p>
      )}
      {starter.notes.map((n) => (
        <p key={n} className="border-2 border-ink bg-paper p-3">
          {n}
        </p>
      ))}
      <ul className="flex flex-col gap-3">
        {ordered.map((f) => (
          <FileCard
            key={f.id}
            file={f}
            relevant={relevant(f)}
            onView={setViewing}
            actions={actions}
          />
        ))}
      </ul>
      <p className="text-muted">Templates, not AI: the same map always gives the same files.</p>

      <Dialog
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.filename ?? ""}
        size="lg"
      >
        {viewing && (
          <>
            <p className="text-muted">{viewing.description}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={() => actions.copy(viewing)}>
                Copy
              </Button>
              <Button size="sm" variant="secondary" onClick={() => actions.download(viewing)}>
                Download
              </Button>
            </div>
            <CodeViewer file={viewing} />
          </>
        )}
      </Dialog>
    </div>
  );
}
