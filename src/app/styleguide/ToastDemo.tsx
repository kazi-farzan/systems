"use client";

import { Button, type ButtonVariant } from "@/components/ui/Button";
import { useToast, type ToastTone } from "@/components/ui/Toast";

const DEMOS: Array<{
  tone: ToastTone;
  variant: ButtonVariant;
  title: string;
  description: string;
}> = [
  {
    tone: "info",
    variant: "secondary",
    title: "Firestore → PostgreSQL",
    description: "+relational joins, +SQL reports, −realtime sync built in",
  },
  {
    tone: "success",
    variant: "secondary",
    title: "Map saved",
    description: "Saved as “Clinic v2”.",
  },
  {
    tone: "warn",
    variant: "ghost",
    title: "2 new warnings",
    description: "Vercel + MariaDB without pooling may hit connection limits.",
  },
  {
    tone: "bad",
    variant: "danger",
    title: "Import failed",
    description: "That file isn't a valid system map.",
  },
];

export function ToastDemo() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-3">
      {DEMOS.map(({ tone, variant, title, description }) => (
        <Button key={tone} variant={variant} onClick={() => toast({ tone, title, description })}>
          Show {tone} toast
        </Button>
      ))}
    </div>
  );
}
