"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** md: forms and short messages. lg: wide content such as a code viewer. */
  size?: "md" | "lg";
  className?: string;
};

/**
 * Modal dialog built on the browser's native <dialog> element, which gives us
 * focus trapping, Escape to close and an inert background for free.
 * Memphis look: square corners, 3px border, hard purple shadow.
 */
export function Dialog({ open, onClose, title, children, size = "md", className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Keep the native dialog in sync with the `open` prop.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose} // fires on Escape too
      // Clicking the dimmed backdrop (the dialog element itself, outside the panel) closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        size === "lg" ? "w-[min(960px,calc(100vw-2rem))]" : "w-[min(520px,calc(100vw-2rem))]",
        "m-auto border-3 border-ink bg-surface p-0 text-ink shadow-memphis-purple",
        "backdrop:bg-ink/50",
        className,
      )}
    >
      <div className="flex max-h-[80vh] flex-col gap-4 overflow-y-auto p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="card-title">
            {title}
          </h2>
          <IconButton label="Close dialog" icon="✕" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
