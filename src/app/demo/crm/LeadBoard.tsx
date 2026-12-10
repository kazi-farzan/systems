"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition, type DragEvent } from "react";
import { FormMessage } from "@/components/demo/FormMessage";
import { useDemoForm, useQuickAction } from "@/components/demo/useDemoForm";
import { Button, IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input, Select } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import { deleteLead, moveLead, saveLead } from "@/lib/demo/crm/actions";
import {
  CRM_CURRENCIES,
  CRM_LIMITS,
  OWNERS,
  STAGES,
  STAGE_LABELS,
  type Stage,
} from "@/lib/demo/crm/constants";
import type { BoardLead, CrmClient } from "@/lib/demo/crm/queries";
import { formatMoney } from "@/lib/demo/money";

/** Column header colours: the Memphis palette, in pipeline order. */
const STAGE_STYLE: Record<Stage, string> = {
  new: "bg-surface",
  contacted: "bg-yellow",
  proposal: "bg-accent text-on-accent",
  won: "bg-teal",
  lost: "bg-pink",
};

type Editing = { lead: BoardLead | null; stage: Stage; key: number };

/**
 * The pipeline as a kanban board. Drag a card to another column, or use its arrow
 * buttons (keyboard and touch friendly). The card moves at once (optimistic update);
 * if the server says no, React puts it back by itself.
 */
export function LeadBoard({
  leads,
  clients,
  focusId,
  closeHref,
}: {
  leads: BoardLead[];
  clients: CrmClient[];
  /** A lead to open straight away (from the table's Edit link). */
  focusId: string | null;
  /** The current URL without ?lead=, for when that dialog closes. */
  closeHref: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [, startTransition] = useTransition();
  const [board, applyMove] = useOptimistic(leads, (state, move: { id: string; stage: Stage }) =>
    state.map((l) =>
      l.id === move.id ? { ...l, stage: move.stage, stageChangedAt: new Date() } : l,
    ),
  );
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const [editing, setEditing] = useState<Editing | null>(() => {
    const lead = focusId ? leads.find((l) => l.id === focusId) : undefined;
    return lead ? { lead, stage: lead.stage, key: 1 } : null;
  });

  function close() {
    setEditing(null);
    // Opened from a link? Drop ?lead= so a refresh doesn't open it again.
    if (focusId) router.replace(closeHref, { scroll: false });
  }

  const open = (lead: BoardLead | null, stage: Stage) =>
    setEditing((prev) => ({ lead, stage, key: (prev?.key ?? 0) + 1 }));

  function move(id: string, stage: Stage) {
    const lead = board.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    startTransition(async () => {
      applyMove({ id, stage });
      const result = await moveLead(id, stage);
      if (!result.ok)
        toast({ tone: "bad", title: "Couldn't move it", description: result.message });
    });
  }

  function onDrop(e: DragEvent<HTMLElement>, stage: Stage) {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData("text/plain");
    if (id) move(id, stage);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => open(null, "new")}>+ New lead</Button>
        <p className="border-2 border-ink bg-surface px-2 py-1 text-muted">
          Drag a card to change its stage, or use its arrows. Click a title to edit.
        </p>
      </div>

      <div className="relative overflow-x-auto pb-2">
        <div className="grid min-w-250 grid-cols-5 gap-3">
          {STAGES.map((stage, i) => {
            const cards = board
              .filter((l) => l.stage === stage)
              .sort((a, b) => +new Date(b.stageChangedAt) - +new Date(a.stageChangedAt));
            return (
              <section
                key={stage}
                aria-labelledby={`stage-${stage}`}
                onDragOver={(e) => {
                  e.preventDefault(); // allow dropping here
                  e.dataTransfer.dropEffect = "move";
                  if (dragOver !== stage) setDragOver(stage);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null);
                }}
                onDrop={(e) => onDrop(e, stage)}
                className={cn(
                  "flex min-h-80 flex-col border-3 border-ink bg-paper",
                  dragOver === stage && "outline-4 outline-offset-2 outline-ink outline-dashed",
                )}
              >
                <h3
                  id={`stage-${stage}`}
                  className={cn(
                    "flex items-center justify-between border-b-3 border-ink px-3 py-2 font-extrabold",
                    STAGE_STYLE[stage],
                  )}
                >
                  {STAGE_LABELS[stage]}
                  <span className="tabular-nums">{cards.length}</span>
                </h3>
                <ul className="flex max-h-130 flex-col gap-2 overflow-y-auto p-2">
                  {cards.map((lead) => (
                    <li
                      key={lead.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", lead.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      className="flex cursor-grab flex-col gap-1 border-2 border-ink bg-surface p-2 shadow-[3px_3px_0_var(--color-ink)] active:cursor-grabbing"
                    >
                      <button
                        type="button"
                        onClick={() => open(lead, lead.stage)}
                        className="text-left leading-snug font-bold hover:underline"
                      >
                        {lead.title}
                      </button>
                      <p className="text-[13px] text-muted">
                        {lead.clientName ?? "Prospect"}
                        {lead.owner && ` · ${lead.owner}`}
                      </p>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold tabular-nums">
                          {formatMoney(lead.value, lead.currency)}
                        </span>
                        <span className="flex gap-1">
                          {i > 0 && (
                            <IconButton
                              icon="‹"
                              label={`Move "${lead.title}" to ${STAGE_LABELS[STAGES[i - 1]]}`}
                              onClick={() => move(lead.id, STAGES[i - 1])}
                            />
                          )}
                          {i < STAGES.length - 1 && (
                            <IconButton
                              icon="›"
                              label={`Move "${lead.title}" to ${STAGE_LABELS[STAGES[i + 1]]}`}
                              onClick={() => move(lead.id, STAGES[i + 1])}
                            />
                          )}
                        </span>
                      </div>
                    </li>
                  ))}
                  {cards.length === 0 && (
                    <li className="p-2 text-center text-muted">Drop a card here</li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      <Dialog
        open={editing !== null}
        onClose={close}
        title={editing?.lead ? "Edit lead" : "New lead"}
      >
        {editing && (
          <LeadForm
            key={editing.key}
            lead={editing.lead}
            stage={editing.stage}
            clients={clients}
            onDone={close}
          />
        )}
      </Dialog>
    </div>
  );
}

function LeadForm({
  lead,
  stage,
  clients,
  onDone,
}: {
  lead: BoardLead | null;
  stage: Stage;
  clients: CrmClient[];
  onDone: () => void;
}) {
  const { state, pending, onSubmit, err } = useDemoForm(saveLead, onDone);
  const { busy, run } = useQuickAction(onDone);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {lead && <input type="hidden" name="id" value={lead.id} />}
      <Input
        label="Title"
        name="title"
        defaultValue={lead?.title}
        maxLength={CRM_LIMITS.title}
        hint="What's the deal? e.g. Website revamp: Acme"
        error={err("title")}
        required
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Client"
          name="clientId"
          defaultValue={lead?.clientId ?? ""}
          error={err("clientId")}
        >
          <option value="">Prospect (not a client yet)</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select label="Stage" name="stage" defaultValue={lead?.stage ?? stage} error={err("stage")}>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Deal value"
          name="value"
          inputMode="decimal"
          defaultValue={lead ? String(lead.value / 100) : ""}
          hint="e.g. 250000"
          error={err("value")}
          required
        />
        <Select
          label="Currency"
          name="currency"
          defaultValue={lead?.currency ?? "INR"}
          error={err("currency")}
        >
          {CRM_CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Select
          label="Owner"
          name="owner"
          defaultValue={lead?.owner ?? OWNERS[0]}
          error={err("owner")}
        >
          <option value="">Nobody yet</option>
          {OWNERS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      </div>
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || busy}>
          {pending ? "Saving…" : lead ? "Save changes" : "Add lead"}
        </Button>
        {lead && (
          <Button
            type="button"
            variant="danger"
            disabled={pending || busy}
            onClick={() =>
              confirmDelete ? run(() => deleteLead(lead.id)) : setConfirmDelete(true)
            }
          >
            {confirmDelete ? "Yes, delete it" : "Delete"}
          </Button>
        )}
      </div>
    </form>
  );
}
