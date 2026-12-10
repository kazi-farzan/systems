import type { ActionResult } from "@/lib/demo/guard";

/** The form-level error from a Server Action (field errors show under each field). */
export function FormMessage({ state }: { state: ActionResult | null }) {
  if (!state || state.ok) return null;
  return (
    <p role="alert" className="border-2 border-ink bg-pink p-3 font-bold">
      {state.message}
    </p>
  );
}
