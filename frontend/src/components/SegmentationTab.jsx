import React, { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { Search, UserCheck, MapPin, Calendar } from "lucide-react";
import { api } from "../api/client";
import {
  formatGBP,
  formatNumber,
  getSegmentMeta,
} from "../utils/formatters";

const AXIS_PAIRS = [
  {
    id: "recency_monetary",
    label: "Recency vs Monetary",
    xKey: "recency",
    xLabel: "Recency (Days)",
    yKey: "monetary",
    yLabel: "Monetary (£)",
  },
  {
    id: "frequency_monetary",
    label: "Frequency vs Monetary",
    xKey: "frequency",
    xLabel: "Frequency (Orders)",
    yKey: "monetary",
    yLabel: "Monetary (£)",
  },
  {
    id: "recency_frequency",
    label: "Recency vs Frequency",
    xKey: "recency",
    xLabel: "Recency (Days)",
    yKey: "frequency",
    yLabel: "Frequency (Orders)",
  },
];

export default function SegmentationTab() {
  const [segData, setSegData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [axisPairId, setAxisPairId] = useState("recency_monetary");
  const [activeSegment, setActiveSegment] = useState("All Segments");

  // Customer lookup state
  const [searchTerm, setSearchTerm] = useState("");
  const [customerList, setCustomerList] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerDetail, setCustomerDetail] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    api
      .getSegments()
      .then((res) => {
        setSegData(res);
        if (res.points?.length) {
          setSelectedCustomerId(String(res.points[0].customer_id));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api
      .listCustomers({
        search: searchTerm,
        segment: activeSegment,
        limit: 40,
      })
      .then((res) => setCustomerList(res.customers || []))
      .catch(() => {});
  }, [searchTerm, activeSegment]);

  useEffect(() => {
    if (!selectedCustomerId) return;
    setLookupLoading(true);
    api
      .getCustomerDetail(selectedCustomerId)
      .then((res) => setCustomerDetail(res))
      .catch(() => setCustomerDetail(null))
      .finally(() => setLookupLoading(false));
  }, [selectedCustomerId]);

  const activeAxis =
    AXIS_PAIRS.find((p) => p.id === axisPairId) || AXIS_PAIRS[0];

  const groupedPoints = useMemo(() => {
    if (!segData?.points) return {};
    const groups = {};
    for (const pt of segData.points) {
      if (activeSegment !== "All Segments" && pt.segment !== activeSegment) {
        continue;
      }
      if (!groups[pt.segment]) groups[pt.segment] = [];
      // Cap per-segment points for crisp browser rendering while keeping distribution accurate
      if (groups[pt.segment].length < 400) {
        groups[pt.segment].push(pt);
      }
    }
    return groups;
  }, [segData, activeSegment]);

  if (loading) {
    return (
      <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
        Failed to load customer segmentation: {error}
      </div>
    );
  }

  const { summary, total_customers } = segData;

  return (
    <div className="space-y-6">
      {/* Segment Summary Table + Donut */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-white">
                RFM + K-Means Customer Segments
              </h3>
              <p className="text-xs text-slate-400">
                {formatNumber(total_customers)} segmented customers across 4
                K-Means clusters
              </p>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-3.5 py-3 font-semibold">Segment</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Customers
                  </th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Share
                  </th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Avg Recency
                  </th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Avg Orders
                  </th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Avg Spend
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
                {summary.map((row) => {
                  const meta = getSegmentMeta(row.segment);
                  return (
                    <tr
                      key={row.segment}
                      onClick={() =>
                        setActiveSegment((prev) =>
                          prev === row.segment ? "All Segments" : row.segment
                        )
                      }
                      className="cursor-pointer transition hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.bgClass}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                          />
                          {row.segment}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-right font-medium text-slate-200">
                        {formatNumber(row.customers)}
                      </td>
                      <td className="px-3.5 py-3 text-right text-slate-400">
                        {row.share_pct}%
                      </td>
                      <td className="px-3.5 py-3 text-right text-slate-300">
                        {row.avg_recency} d
                      </td>
                      <td className="px-3.5 py-3 text-right text-slate-300">
                        {row.avg_frequency}
                      </td>
                      <td className="px-3.5 py-3 text-right font-semibold text-white">
                        {formatGBP(row.avg_monetary)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Click a segment row to filter the cluster scatter plot and customer
            directory.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 lg:col-span-5">
          <h3 className="text-base font-semibold text-white">
            Customer Share by Segment
          </h3>
          <p className="mb-2 text-xs text-slate-400">
            Distribution of active customer base
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary}
                  dataKey="customers"
                  nameKey="segment"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {summary.map((entry) => (
                    <Cell
                      key={entry.segment}
                      fill={getSegmentMeta(entry.segment).color}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-xl">
                        <p className="font-semibold text-white">
                          {item.segment}
                        </p>
                        <p className="text-slate-300">
                          {formatNumber(item.customers)} customers (
                          {item.share_pct}%)
                        </p>
                      </div>
                    );
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "11px", color: "#cbd5e1" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Interactive RFM Scatter Plot */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              RFM Cluster Distribution
            </h3>
            <p className="text-xs text-slate-400">
              Interactive projection across Recency, Frequency, and Monetary
              dimensions
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {AXIS_PAIRS.map((pair) => (
              <button
                key={pair.id}
                type="button"
                onClick={() => setAxisPairId(pair.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  axisPairId === pair.id
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                {pair.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {["All Segments", ...summary.map((s) => s.segment)].map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setActiveSegment(seg)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                activeSegment === seg
                  ? "bg-slate-200 text-slate-950"
                  : "border border-slate-700 bg-slate-950/70 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {seg}
            </button>
          ))}
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                type="number"
                dataKey={activeAxis.xKey}
                name={activeAxis.xLabel}
                stroke="#64748b"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
              />
              <YAxis
                type="number"
                dataKey={activeAxis.yKey}
                name={activeAxis.yLabel}
                stroke="#64748b"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload;
                  return (
                    <div className="rounded-xl border border-slate-700 bg-slate-900/95 px-3.5 py-2.5 text-xs shadow-xl">
                      <p className="font-semibold text-white">
                        Customer #{pt.customer_id}
                      </p>
                      <p className="mb-1 text-indigo-300">{pt.segment}</p>
                      <p className="text-slate-300">
                        Recency: {pt.recency} days
                      </p>
                      <p className="text-slate-300">
                        Frequency: {pt.frequency} orders
                      </p>
                      <p className="text-slate-300">
                        Monetary: {formatGBP(pt.monetary)}
                      </p>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {Object.entries(groupedPoints).map(([seg, pts]) => (
                <Scatter
                  key={seg}
                  name={seg}
                  data={pts}
                  fill={getSegmentMeta(seg).color}
                  fillOpacity={0.75}
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Customer Lookup */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              Lookup Specific Customer
            </h3>
            <p className="text-xs text-slate-400">
              Search by CustomerID to inspect RFM score and top purchased items
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search CustomerID..."
                className="w-48 rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-52 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {customerList.map((c) => (
                <option key={c.customer_id} value={c.customer_id}>
                  #{c.customer_id} — {c.segment}
                </option>
              ))}
            </select>
          </div>
        </div>

        {lookupLoading && (
          <div className="h-32 animate-pulse rounded-xl bg-slate-950/60" />
        )}

        {!lookupLoading && customerDetail && (
          <div className="grid gap-5 rounded-xl border border-slate-800 bg-slate-950/60 p-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Customer #{customerDetail.customer_id}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="h-3 w-3" />
                      {customerDetail.country}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    getSegmentMeta(customerDetail.segment).bgClass
                  }`}
                >
                  {customerDetail.segment}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[11px] text-slate-400">Recency</p>
                  <p className="mt-1 text-base font-bold text-white">
                    {customerDetail.recency}d
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[11px] text-slate-400">Orders</p>
                  <p className="mt-1 text-base font-bold text-white">
                    {formatNumber(customerDetail.frequency)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-[11px] text-slate-400">Total Spend</p>
                  <p className="mt-1 text-base font-bold text-emerald-300">
                    {formatGBP(customerDetail.monetary)}
                  </p>
                </div>
              </div>

              {customerDetail.last_purchase && (
                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  Last Purchase: {customerDetail.last_purchase} ·{" "}
                  {formatNumber(customerDetail.total_items)} items total
                </p>
              )}

              {customerDetail.guidance?.strategy && (
                <div className="rounded-lg border border-indigo-500/20 bg-indigo-500/10 p-3 text-xs text-indigo-200">
                  <span className="font-semibold">Recommended Action: </span>
                  {customerDetail.guidance.strategy}
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Top Purchased Products
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-800">
                <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Product</th>
                      <th className="px-3.5 py-2.5 text-right font-semibold">
                        Qty
                      </th>
                      <th className="px-3.5 py-2.5 text-right font-semibold">
                        Spend
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {(customerDetail.top_items || []).map((item) => (
                      <tr key={item.description}>
                        <td className="px-3.5 py-2 text-slate-200">
                          {item.description}
                        </td>
                        <td className="px-3.5 py-2 text-right text-slate-300">
                          {formatNumber(item.quantity)}
                        </td>
                        <td className="px-3.5 py-2 text-right font-semibold text-emerald-300">
                          {formatGBP(item.spend)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
