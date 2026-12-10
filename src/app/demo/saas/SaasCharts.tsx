"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART, axisProps, tooltipProps } from "@/components/demo/chart-theme";
import { Card, CardTitle } from "@/components/ui/Card";

type Point = { label: string; n: number };

/**
 * Two charts, not one with two axes: signups (a handful a day) and active users
 * (dozens a day) on one chart would need two scales, which is easy to misread.
 */
export function SaasCharts({ signups, active }: { signups: Point[]; active: Point[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card as="section" aria-labelledby="signups-title">
        <CardTitle id="signups-title">Signups per day, last 30 days</CardTitle>
        <div className="h-64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={signups} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip {...tooltipProps} />
              <Bar
                dataKey="n"
                name="Signups"
                fill={CHART.teal}
                radius={[4, 4, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <DataTableSr caption="New accounts per day, last 30 days" points={signups} />
      </Card>

      <Card as="section" aria-labelledby="dau-title" shadow="purple">
        <CardTitle id="dau-title">Daily active users, last 30 days</CardTitle>
        <div className="h-64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={active} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip {...tooltipProps} cursor={{ stroke: CHART.muted, strokeWidth: 1 }} />
              <Line
                type="monotone"
                dataKey="n"
                name="Active users"
                stroke={CHART.purple}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-muted">People who did at least one thing in the app that day.</p>
        <DataTableSr caption="Daily active users, last 30 days" points={active} />
      </Card>
    </div>
  );
}

function DataTableSr({ caption, points }: { caption: string; points: Point[] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.label}>
              <th scope="row">{p.label}</th>
              <td>{p.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
