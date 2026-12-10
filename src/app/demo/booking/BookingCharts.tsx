"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardTitle } from "@/components/ui/Card";

/**
 * Stack order (bottom → top) is deliberate: teal / purple / pink passes the
 * colour-blindness checks; pink directly next to teal did not.
 */
const SERIES = [
  { key: "completed", label: "Completed", color: "#00c2a8" },
  { key: "booked", label: "Booked", color: "#845ec2" },
  { key: "cancelled", label: "Cancelled", color: "#ff6f91" },
] as const;

const INK = "#1b1b1b";
const MUTED = "#444444";
const axis = { stroke: MUTED, fontSize: 13, tickLine: false } as const;

type PerDay = { label: string; completed: number; booked: number; cancelled: number };
type PerStaff = { name: string; n: number };

const tooltipStyle = {
  contentStyle: { border: `3px solid ${INK}`, borderRadius: 0, boxShadow: `4px 4px 0 ${INK}` },
  labelStyle: { fontWeight: 800, color: INK },
  itemStyle: { color: INK },
} as const;

export function BookingCharts({ perDay, perStaff }: { perDay: PerDay[]; perStaff: PerStaff[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card as="section" aria-labelledby="per-day-title">
        <CardTitle id="per-day-title">Bookings per day this week</CardTitle>
        <div className="h-64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perDay} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke="#e5ddd2" />
              <XAxis dataKey="label" {...axis} />
              <YAxis allowDecimals={false} {...axis} />
              <Tooltip cursor={{ fill: "#fff8ef" }} {...tooltipStyle} />
              <Legend
                iconType="square"
                wrapperStyle={{ color: INK, fontSize: 13 }}
                formatter={(v) => <span style={{ color: INK }}>{v}</span>}
              />
              {SERIES.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stackId="status"
                  fill={s.color}
                  // A 2px white edge separates stacked segments.
                  stroke="#ffffff"
                  strokeWidth={2}
                  maxBarSize={36}
                  radius={i === SERIES.length - 1 ? [4, 4, 0, 0] : 0}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="sr-only">
          <table>
            <caption>Bookings per day this week, by status</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {SERIES.map((s) => (
                  <th key={s.key} scope="col">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perDay.map((d) => (
                <tr key={d.label}>
                  <th scope="row">{d.label}</th>
                  {SERIES.map((s) => (
                    <td key={s.key}>{d[s.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card as="section" aria-labelledby="per-staff-title" shadow="purple">
        <CardTitle id="per-staff-title">Bookings per staff member this week</CardTitle>
        {perStaff.length === 0 ? (
          <p className="text-muted">No bookings this week yet.</p>
        ) : (
          <div className="h-64" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={perStaff}
                layout="vertical"
                margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
              >
                <CartesianGrid horizontal={false} stroke="#e5ddd2" />
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="name" width={110} {...axis} />
                <Tooltip cursor={{ fill: "#fff8ef" }} {...tooltipStyle} />
                <Bar
                  dataKey="n"
                  name="Bookings"
                  fill="#845ec2"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="sr-only">
          <table>
            <caption>Bookings per staff member this week, cancelled excluded</caption>
            <tbody>
              {perStaff.map((s) => (
                <tr key={s.name}>
                  <th scope="row">{s.name}</th>
                  <td>{s.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
