"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/demo/guard";

/**
 * "Reset demo data": two clicks (the first one asks to confirm), then calls the
 * demo's reset Server Action and shows the result as a toast.
 */
export function ResetDemoButton({ action }: { action: () => Promise<ActionResult> }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function onClick() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      const result = await action();
      setConfirming(false);
      toast({
        tone: result.ok ? "success" : "bad",
        title: result.ok ? "Reset done" : "Couldn't reset",
        description: result.message,
      });
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="danger" onClick={onClick} disabled={pending}>
        {pending ? "Resetting…" : confirming ? "Yes, reset everything" : "Reset demo data"}
      </Button>
      {confirming && !pending && (
        <Button variant="secondary" onClick={() => setConfirming(false)}>
          Keep my changes
        </Button>
      )}
    </div>
  );
}
