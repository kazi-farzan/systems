import { CATEGORY_BY_ID, categoryStyle } from "@/data/categories";
import { OPTION_BY_ID } from "@/data/catalog";
import type { Preset } from "@/data/presets";
import { presetToMap } from "@/lib/map-file";

const W = 200;
const H = 92;
const PAD = 24;
const SHADOW = 8;

/** Shadow token → colour (SVG can't read Tailwind classes). */
const SHADOW_HEX: Record<string, string> = {
  "shadow-memphis": "#00c2a8",
  "shadow-memphis-black": "#1b1b1b",
  "shadow-memphis-purple": "#845ec2",
};

/**
 * A read-only picture of a preset's system map: the same layout as the builder,
 * drawn as one SVG so it scales to any width and needs no JavaScript.
 */
export function StaticMap({ preset }: { preset: Preset }) {
  const { nodes, edges } = presetToMap(preset);
  // The builder lays out 130px-tall cards; this compact view uses shorter ones,
  // centred on the same points.
  const boxes = nodes.map((n) => ({
    id: n.id,
    x: n.position.x,
    y: n.position.y + (130 - H) / 2,
    data: n.data,
  }));
  const minX = Math.min(...boxes.map((b) => b.x)) - PAD;
  const minY = Math.min(...boxes.map((b) => b.y)) - PAD;
  const maxX = Math.max(...boxes.map((b) => b.x + W)) + PAD + SHADOW;
  const maxY = Math.max(...boxes.map((b) => b.y + H)) + PAD + SHADOW;
  const byId = new Map(boxes.map((b) => [b.id, b]));

  const names = boxes
    .map(
      (b) =>
        `${CATEGORY_BY_ID[b.data.category].label}: ${OPTION_BY_ID[b.data.optionId ?? ""]?.name}`,
    )
    .join(", ");

  return (
    <svg
      viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
      className="h-auto w-full"
      role="img"
      aria-label={`System map for ${preset.name}. ${names}.`}
    >
      <defs>
        <marker
          id="map-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 z" fill="#1b1b1b" />
        </marker>
      </defs>

      {edges.map((e) => {
        const a = byId.get(e.source);
        const b = byId.get(e.target);
        if (!a || !b) return null;
        // Left-to-right layout: leave from the right edge, arrive at the left edge.
        const x1 = a.x + W;
        const y1 = a.y + H / 2;
        const x2 = b.x - 4;
        const y2 = b.y + H / 2;
        const mid = (x1 + x2) / 2;
        return (
          <path
            key={e.id}
            d={`M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`}
            fill="none"
            stroke="#1b1b1b"
            strokeWidth={2.5}
            markerEnd="url(#map-arrow)"
          />
        );
      })}

      {boxes.map((b) => {
        const style = categoryStyle(b.data.category);
        const option = OPTION_BY_ID[b.data.optionId ?? ""];
        const textFill = style.text === "text-on-accent" ? "#ffffff" : "#1b1b1b";
        return (
          <g key={b.id}>
            <rect
              x={b.x + SHADOW}
              y={b.y + SHADOW}
              width={W}
              height={H}
              fill={SHADOW_HEX[style.shadow] ?? "#1b1b1b"}
            />
            <rect
              x={b.x}
              y={b.y}
              width={W}
              height={H}
              fill={style.hex}
              stroke="#1b1b1b"
              strokeWidth={3}
            />
            <text x={b.x + 14} y={b.y + 30} fill={textFill} fontSize={14} fontWeight={700}>
              {CATEGORY_BY_ID[b.data.category].label}
            </text>
            <text x={b.x + 14} y={b.y + 60} fill={textFill} fontSize={17} fontWeight={800}>
              {option?.name ?? "Empty"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
