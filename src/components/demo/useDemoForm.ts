"use client";

import { useActionState, useTransition, type FormEvent } from "react";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/demo/guard";

type FormAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

/**
 * Wires a demo form to its Server Action: a success shows a toast and calls `onDone`
 * (usually "close the dialog"); a failure keeps the form open with its messages.
 *
 * The form is submitted by hand (onSubmit, not `action=`) because React resets a form
 * after its action runs, which would wipe what the visitor typed when the server
 * finds a mistake.
 */
export function useDemoForm(action: FormAction, onDone?: () => void) {
  const { toast } = useToast();
  const [, startTransition] = useTransition();
  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await action(prev, formData);
      if (result.ok) {
        toast({ tone: "success", title: result.message });
        onDone?.();
      }
      return result;
    },
    null,
  );

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return {
    state,
    pending,
    onSubmit,
    /** The server's message for one field, if any. */
    err: (field: string) => state?.fieldErrors?.[field],
  };
}

/** One-click actions (Mark paid, Delete...): run, toast the result, call onDone on success. */
export function useQuickAction(onDone?: () => void) {
  const { toast } = useToast();
  const [busy, startTransition] = useTransition();
  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action();
      toast({ tone: result.ok ? "success" : "bad", title: result.message });
      if (result.ok) onDone?.();
    });
  }
  return { busy, run };
}
