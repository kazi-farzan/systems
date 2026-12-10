import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import type { DemoInfo } from "@/data/demos";

/** One demo, as a card. The whole title is the link; the card itself never rotates. */
export function DemoCard({ demo, headingLevel = 3 }: { demo: DemoInfo; headingLevel?: 2 | 3 }) {
  return (
    <Card shadow={demo.shadow} className="flex h-full flex-col gap-3">
      <div>
        <Badge color="white" tilt="right">
          {demo.business}
        </Badge>
      </div>
      <CardTitle level={headingLevel} className="self-start">
        <Link href={demo.href} className="hover:underline">
          {demo.title}
          <span aria-hidden="true"> →</span>
        </Link>
      </CardTitle>
      <p>{demo.summary}</p>
      <ul className="flex list-inside list-['✓_'] flex-col gap-1 text-muted">
        {demo.highlights.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 font-bold">
        <Link href={demo.href} className="text-accent underline underline-offset-4">
          Open the live demo<span className="sr-only">: {demo.title}</span>
        </Link>
        <Link href={`/builder?preset=${demo.presetId}`} className="underline underline-offset-4">
          See its system map<span className="sr-only"> for {demo.title}</span>
        </Link>
      </p>
    </Card>
  );
}
