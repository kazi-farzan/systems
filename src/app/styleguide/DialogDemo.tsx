"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Example dialog">
        <p>
          Built on the native &lt;dialog&gt; element: focus stays inside, Escape or the backdrop
          closes it.
        </p>
        <Button className="self-start" onClick={() => setOpen(false)}>
          Got it
        </Button>
      </Dialog>
    </>
  );
}
