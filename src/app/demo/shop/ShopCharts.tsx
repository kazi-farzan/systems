"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART, axisProps, tooltipProps } from "@/components/demo/chart-theme";
import { Card, CardTitle } from "@/components/ui/Card";
import { formatMoney } from "@/lib/demo/money";

type PerDay = { label: string; total: number };
type PerStatus = { status: string; n: number };

const compactInr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function ShopCharts({ perDay, perStatus }: { perDay: PerDay[]; perStatus: PerStatus[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card as="section" aria-labelledby="revenue-title">
        <CardTitle id="revenue-title">Revenue per day, last 14 days (INR)</CardTitle>
        <div className="h-64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perDay} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
              <YAxis
                {...axisProps}
                width={64}
                tickFormatter={(v: number) => compactInr.format(v / 100)}
              />
              <Tooltip
                {...tooltipProps}
                formatter={(v) => [formatMoney(Number(v), "INR"), "Revenue"]}
              />
              <Bar dataKey="total" fill={CHART.teal} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-muted">Paid and shipped orders. USD orders are counted above.</p>
        <div className="sr-only">
          <table>
            <caption>Revenue per day in rupees, last 14 days</caption>
            <tbody>
              {perDay.map((d) => (
                <tr key={d.label}>
                  <th scope="row">{d.label}</th>
                  <td>{formatMoney(d.total, "INR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card as="section" aria-labelledby="status-title" shadow="purple">
        <CardTitle id="status-title">Orders by status, last 30 days</CardTitle>
        <div className="h-64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={perStatus}
              layout="vertical"
              margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
            >
              <CartesianGrid horizontal={false} stroke={CHART.grid} />
              <XAxis type="number" allowDecimals={false} {...axisProps} />
              <YAxis type="category" dataKey="status" width={84} {...axisProps} />
              <Tooltip {...tooltipProps} />
              <Bar
                dataKey="n"
                name="Orders"
                fill={CHART.purple}
                radius={[0, 4, 4, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-muted">An order only moves forward: pending → paid → shipped.</p>
        <div className="sr-only">
          <table>
            <caption>Orders by status, last 30 days</caption>
            <tbody>
              {perStatus.map((s) => (
                <tr key={s.status}>
                  <th scope="row">{s.status}</th>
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
