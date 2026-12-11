/**
 * The picture shown when a link to this site is shared (WhatsApp, LinkedIn, X...).
 * Drawn from code at build time, so it always matches the site's look.
 * Only a subset of CSS works here (flexbox, borders, shadows), not Tailwind classes.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_TAGLINE } from "@/lib/site";

export const alt = "Systems by Farzan Kazi: I design and build the systems behind your app.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#1b1b1b";

/** A small block, like a card on the builder's canvas. */
function Block({
  label,
  name,
  fill,
  color = INK,
}: {
  label: string;
  name: string;
  fill: string;
  color?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 190,
        padding: "14px 16px",
        background: fill,
        color,
        border: `5px solid ${INK}`,
        boxShadow: `8px 8px 0 ${INK}`,
      }}
    >
      <div style={{ fontSize: 18, fontWeight: 500, textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800 }}>{name}</div>
    </div>
  );
}

function Arrow() {
  return <div style={{ width: 40, height: 5, background: INK, margin: "0 6px" }} />;
}

// Read once when the module loads, not inside Image(): a file read inside the handler
// counts as request-time work, which made this image re-render on every request.
// Read here, the image is drawn once at build time and served as a static file.
const FONT_DIR = join(process.cwd(), "src/app/_fonts");
const [medium, extraBold] = await Promise.all([
  readFile(join(FONT_DIR, "Rubik-500.ttf")),
  readFile(join(FONT_DIR, "Rubik-800.ttf")),
]);

export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#fff8ef",
        fontFamily: "Rubik",
        color: INK,
      }}
    >
      {/* Decorations, in the margins around the card */}
      <svg
        width="72"
        height="64"
        viewBox="0 0 40 36"
        style={{ position: "absolute", top: 20, left: 14 }}
      >
        <polygon points="20,3 37,33 3,33" fill="#ffc75f" stroke={INK} strokeWidth="3" />
      </svg>
      <div
        style={{
          position: "absolute",
          right: 12,
          bottom: 18,
          width: 68,
          height: 68,
          borderRadius: 999,
          background: "#ff6f91",
          border: `5px solid ${INK}`,
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 1000,
          padding: "44px 52px",
          background: "#ffffff",
          border: `6px solid ${INK}`,
          boxShadow: "14px 14px 0 #00c2a8",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800, transform: "rotate(-3deg)" }}>
          <span style={{ color: "#ff6f91" }}>S</span>ystems
        </div>
        <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1.1, marginTop: 22 }}>
          {SITE_TAGLINE}
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 40 }}>
          <Block label="Frontend" name="Next.js" fill="#845ec2" color="#ffffff" />
          <Arrow />
          <Block label="Backend" name="API" fill="#ffc75f" />
          <Arrow />
          <Block label="Database" name="Postgres" fill="#00c2a8" />
        </div>
        <div style={{ fontSize: 26, fontWeight: 500, marginTop: 34 }}>
          System Map Builder + four live demos · systems.farzankazi.com
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Rubik", data: medium, weight: 500, style: "normal" },
        { name: "Rubik", data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}
