import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  PoundSterling,
  ShoppingCart,
  Users,
  TrendingUp,
  Package,
} from "lucide-react";
import { api } from "../api/client";
import { formatGBP, formatNumber, formatCompactGBP } from "../utils/formatters";

function KpiCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 shadow-sm transition hover:border-slate-700">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label, valueFormatter = formatGBP }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900/95 px-3.5 py-2.5 text-xs shadow-xl">
      <p className="mb-1 font-semibold text-slate-200">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-slate-300">
          <span className="capitalize text-slate-400">{entry.name}: </span>
          <span className="font-semibold text-white">
            {entry.dataKey === "orders"
              ? formatNumber(entry.value)
              : valueFormatter(entry.value)}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function OverviewTab({ selectedCountry }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .getOverview(selectedCountry)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCountry]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
        Failed to load overview metrics: {error}
      </div>
    );
  }

  const { kpis, monthly_revenue, top_products, top_countries, day_of_week } =
    data;

  const shortProducts = top_products.map((item) => ({
    ...item,
    shortName:
      item.description.length > 28
        ? `${item.description.slice(0, 26)}…`
        : item.description,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Revenue"
          value={formatGBP(kpis.total_revenue)}
          subtitle={`${formatNumber(kpis.total_items_sold)} units sold`}
          icon={PoundSterling}
          accent="bg-emerald-500/15 text-emerald-400"
        />
        <KpiCard
          title="Completed Orders"
          value={formatNumber(kpis.completed_orders)}
          subtitle={`Market: ${selectedCountry}`}
          icon={ShoppingCart}
          accent="bg-indigo-500/15 text-indigo-400"
        />
        <KpiCard
          title="Unique Customers"
          value={formatNumber(kpis.unique_customers)}
          subtitle="Identified CustomerIDs"
          icon={Users}
          accent="bg-amber-500/15 text-amber-400"
        />
        <KpiCard
          title="Average Order Value"
          value={formatGBP(kpis.avg_order_value)}
          subtitle="Revenue / completed orders"
          icon={TrendingUp}
          accent="bg-sky-500/15 text-sky-400"
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Trend */}
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Monthly Revenue Trend
              </h3>
              <p className="text-xs text-slate-400">
                Revenue trajectory ({selectedCountry})
              </p>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthly_revenue}
                margin={{ top: 10, right: 16, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="year_month"
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <YAxis
                  stroke="#64748b"
                  tickFormatter={formatCompactGBP}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Top 10 Products */}
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Top 10 Revenue-Generating Products
              </h3>
              <p className="text-xs text-slate-400">
                Highest-grossing SKUs in {selectedCountry}
              </p>
            </div>
            <Package className="h-4 w-4 text-slate-500" />
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={shortProducts}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  stroke="#64748b"
                  tickFormatter={formatCompactGBP}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={155}
                  stroke="#64748b"
                  tick={{ fill: "#cbd5e1", fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-700 bg-slate-900/95 px-3.5 py-2.5 text-xs shadow-xl">
                        <p className="mb-1 max-w-xs font-semibold text-white">
                          {item.description}
                        </p>
                        <p className="text-slate-300">
                          Revenue:{" "}
                          <span className="font-semibold text-emerald-300">
                            {formatGBP(item.revenue)}
                          </span>
                        </p>
                        <p className="text-slate-400">
                          Units: {formatNumber(item.quantity)} · Orders:{" "}
                          {formatNumber(item.orders)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#10b981"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Secondary Row: Day of Week & Global Top Markets */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">
              Revenue by Day of Week
            </h3>
            <p className="text-xs text-slate-400">
              Purchasing cadence across the week ({selectedCountry})
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={day_of_week}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="day"
                  stroke="#64748b"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  tickFormatter={(d) => d.slice(0, 3)}
                />
                <YAxis
                  stroke="#64748b"
                  tickFormatter={formatCompactGBP}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#38bdf8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">
              Top 10 Global Markets
            </h3>
            <p className="text-xs text-slate-400">
              Global revenue ranking across all 37 countries
            </p>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-800/80">
            <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
              <thead className="sticky top-0 bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Country</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">
                    Orders
                  </th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">
                    Customers
                  </th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
                {top_countries.map((row) => (
                  <tr
                    key={row.country}
                    className={`transition hover:bg-slate-800/40 ${
                      selectedCountry === row.country ? "bg-indigo-500/10" : ""
                    }`}
                  >
                    <td className="px-3.5 py-2.5 font-medium text-slate-200">
                      {row.country}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-slate-300">
                      {formatNumber(row.orders)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-slate-300">
                      {formatNumber(row.customers)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-emerald-300">
                      {formatGBP(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
