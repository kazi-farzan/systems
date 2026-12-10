"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART, axisProps, tooltipProps } from "@/components/demo/chart-theme";

type Campaign = { name: string; channel: string; conversions: number };

/** Conversions per campaign, best first. The table next to it has the full numbers. */
export function CampaignChart({ campaigns }: { campaigns: Campaign[] }) {
  return (
    <div className="h-72" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={campaigns}
          layout="vertical"
          margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
        >
          <CartesianGrid horizontal={false} stroke={CHART.grid} />
          <XAxis type="number" allowDecimals={false} {...axisProps} />
          <YAxis type="category" dataKey="name" width={150} {...axisProps} />
          <Tooltip {...tooltipProps} />
          <Bar
            dataKey="conversions"
            name="Conversions"
            fill={CHART.teal}
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
