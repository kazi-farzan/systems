import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink, IconButton } from "@/components/ui/Button";
import { Card, CardTitle, type CardShadow } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Progress } from "@/components/ui/Progress";
import { Tabs } from "@/components/ui/Tabs";
import { cn } from "@/lib/cn";
import { DialogDemo } from "./DialogDemo";
import { ToastDemo } from "./ToastDemo";

export const metadata: Metadata = {
  title: "Styleguide",
  description: "Every Memphis design token and UI primitive used on this site.",
  robots: { index: false }, // internal reference page: keep it out of search results
};

const COLORS = [
  { name: "paper", hex: "#fff8ef", role: "Page background", fill: "bg-paper", text: "text-ink" },
  { name: "surface", hex: "#ffffff", role: "Cards, panels", fill: "bg-surface", text: "text-ink" },
  { name: "ink", hex: "#1b1b1b", role: "Text, borders", fill: "bg-ink", text: "text-white" },
  { name: "muted", hex: "#444444", role: "Secondary text", fill: "bg-muted", text: "text-white" },
  {
    name: "accent",
    hex: "#845ec2",
    role: "Main actions",
    fill: "bg-accent",
    text: "text-on-accent",
  },
  { name: "teal", hex: "#00c2a8", role: "Default shadow", fill: "bg-teal", text: "text-ink" },
  {
    name: "yellow",
    hex: "#ffc75f",
    role: "Ghost buttons, hover",
    fill: "bg-yellow",
    text: "text-ink",
  },
  { name: "pink", hex: "#ff6f91", role: "Underlines, danger", fill: "bg-pink", text: "text-ink" },
];

// Preview of Phase 2: each hue has one role on the builder canvas.
const CATEGORY_ROLES: Array<{ name: string; fill: string; text: string; shadow: string }> = [
  { name: "Frontend", fill: "bg-accent", text: "text-on-accent", shadow: "shadow-memphis" },
  { name: "Backend", fill: "bg-yellow", text: "text-ink", shadow: "shadow-memphis" },
  { name: "Database", fill: "bg-teal", text: "text-ink", shadow: "shadow-memphis-black" },
  { name: "Auth", fill: "bg-pink", text: "text-ink", shadow: "shadow-memphis" },
  { name: "Services", fill: "bg-surface", text: "text-ink", shadow: "shadow-memphis-black" },
  { name: "Hosting", fill: "bg-yellow", text: "text-ink", shadow: "shadow-memphis-purple" },
];

const SHADOWS: CardShadow[] = ["teal", "pink", "purple", "black"];

function Section({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <Card as="section" className={cn(wide && "md:col-span-2")}>
      <CardTitle>{title}</CardTitle>
      <div className="mt-2">{children}</div>
    </Card>
  );
}

export default function StyleguidePage() {
  return (
    <Container className="grid grid-cols-1 gap-10 md:grid-cols-2">
      <Card as="section" shadow="purple" className="md:col-span-2">
        <h1 className="text-big">Styleguide</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Every Memphis token and UI primitive in one place. Tokens live in{" "}
          <code className="font-mono">src/app/globals.css</code>; components live in{" "}
          <code className="font-mono">src/components/ui/</code>.
        </p>
      </Card>

      <Section title="Colors" wide>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {COLORS.map((c) => (
            <li key={c.name} className="border-3 border-ink">
              <div className={cn("flex h-20 items-end p-2 text-big", c.fill, c.text)}>Aa</div>
              <div className="border-t-3 border-ink bg-surface p-2">
                <p className="font-bold">{c.name}</p>
                <p className="font-mono text-muted">{c.hex}</p>
                <p className="text-muted">{c.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Category roles (builder nodes)" wide>
        <p className="mb-4 text-muted">Each hue has one job. Builder nodes (Phase 2) use these.</p>
        <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_ROLES.map((r) => (
            <li
              key={r.name}
              className={cn("border-3 border-ink p-3 font-extrabold", r.fill, r.text, r.shadow)}
            >
              {r.name}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography">
        <div className="flex flex-col gap-4">
          <p>Body: Rubik 14px, line-height 1.5. The quick brown fox jumps over the lazy dog.</p>
          <p className="text-muted">Muted text (#444) for hints and secondary info.</p>
          <p className="self-start card-title">Card title 19px / 800</p>
          <p className="text-big">₹42,500</p>
          <p className="font-medium">Nav links: weight 500</p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="danger">Delete</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button disabled>Disabled</Button>
            <ButtonLink href="/" variant="ghost">
              Link button →
            </ButtonLink>
            <IconButton label="Delete node" icon="✕" variant="danger" />
            <IconButton label="Add node" icon="+" />
          </div>
          <p className="text-muted">
            Hover a button: it tilts −3° and grows 4% (off if you prefer reduced motion).
          </p>
        </div>
      </Section>

      <Section title="Cards and shadows" wide>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {SHADOWS.map((shadow) => (
            <Card key={shadow} shadow={shadow}>
              <CardTitle level={3}>{shadow}</CardTitle>
              <p className="text-muted">8px 8px 0, no blur</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap items-center gap-3">
          <Badge color="yellow" tilt="left">
            NEW
          </Badge>
          <Badge color="pink" tilt="right">
            2 warnings
          </Badge>
          <Badge color="teal">relational</Badge>
          <Badge color="purple" tilt="left">
            serverless
          </Badge>
          <Badge color="white" tilt="right">
            $0/mo
          </Badge>
        </div>
      </Section>

      <Section title="Progress">
        <div className="flex flex-col gap-4">
          <Progress label="Free-tier storage used" value={30} />
          <Progress label="Demo rows (cap 500)" value={75} />
        </div>
      </Section>

      <Section title="Inputs" wide>
        <form className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input label="Client name" placeholder="e.g. Sunrise Dental" />
          <Input label="Email" type="email" hint="We'll only use this for booking reminders." />
          <Input label="Price (₹)" defaultValue="-50" error="Price can't be negative." />
          <Select label="Database" defaultValue="postgresql">
            <option value="postgresql">PostgreSQL</option>
            <option value="mariadb">MariaDB</option>
            <option value="firestore">Firebase Firestore</option>
          </Select>
          <Input label="Disabled" disabled defaultValue="Can't edit me" />
        </form>
      </Section>

      <Section title="Tabs" wide>
        <Tabs
          label="Inspector example"
          items={[
            {
              id: "tradeoffs",
              label: "Tradeoffs",
              content: <p>PostgreSQL: strong for reports that join many tables.</p>,
            },
            {
              id: "warnings",
              label: "Warnings",
              badge: (
                <Badge color="pink" tilt="right">
                  2
                </Badge>
              ),
              content: (
                <p>Serverless hosting + a database without pooling may hit connection limits.</p>
              ),
            },
            { id: "cost", label: "Cost", content: <p>Rough estimate: $0 at small scale.</p> },
            { id: "files", label: "Starter files", content: <p>schema.sql, .env.example…</p> },
          ]}
        />
        <p className="mt-3 text-muted">Keyboard: Tab into the tabs, then use ← → Home End.</p>
      </Section>

      <Section title="Toasts">
        <ToastDemo />
      </Section>

      <Section title="Dialog">
        <DialogDemo />
      </Section>

      <Section title="Patterns" wide>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="border-3 border-ink">
            <div className="h-24 bg-dots" />
            <p className="border-t-3 border-ink bg-surface p-2">Dot grid: page and canvas</p>
          </div>
          <div className="border-3 border-ink">
            <div className="h-24 bg-stripes" />
            <p className="border-t-3 border-ink bg-surface p-2">Stripes: progress fill</p>
          </div>
        </div>
        <p className="mt-3 text-muted">Text never sits on a pattern, only on solid fills.</p>
      </Section>
    </Container>
  );
}
