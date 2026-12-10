/**
 * One look for every demo chart (Recharts takes colours as values, not CSS classes).
 * Categorical order is fixed: teal → purple → pink → yellow, never cycled.
 * Teal/purple/pink in that order passed the colour-blindness checks.
 */
export const CHART = {
  ink: "#1b1b1b",
  muted: "#444444",
  grid: "#e5ddd2",
  paper: "#fff8ef",
  teal: "#00c2a8",
  purple: "#845ec2",
  pink: "#ff6f91",
  yellow: "#ffc75f",
} as const;

export const axisProps = { stroke: CHART.muted, fontSize: 13, tickLine: false } as const;

export const tooltipProps = {
  cursor: { fill: CHART.paper },
  contentStyle: {
    border: `3px solid ${CHART.ink}`,
    borderRadius: 0,
    boxShadow: `4px 4px 0 ${CHART.ink}`,
  },
  labelStyle: { fontWeight: 800, color: CHART.ink },
  itemStyle: { color: CHART.ink },
} as const;

export const legendProps = {
  iconType: "square" as const,
  wrapperStyle: { color: CHART.ink, fontSize: 13 },
};
