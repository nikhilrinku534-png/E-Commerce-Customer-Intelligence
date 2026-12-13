import React, { useState } from "react";
import {
  BarChart3,
  Users,
  ShoppingBag,
  Sparkles,
  Globe,
  Menu,
  X,
  Activity,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "Business Overview", icon: BarChart3 },
  { id: "segments", label: "Customer Segmentation", icon: Users },
  { id: "recommender", label: "Product Recommender", icon: ShoppingBag },
  { id: "predictor", label: "Live Segment Predictor", icon: Sparkles },
];

export default function Layout({
  activeTab,
  onTabChange,
  countries,
  selectedCountry,
  onCountryChange,
  health,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
            <ShoppingBag className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">
              Retail Intelligence
            </h1>
            <p className="text-xs text-slate-400">RFM &amp; Market Basket AI</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Analytics Modules
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Global Country Filter */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
          <label
            htmlFor="country-filter"
            className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            <Globe className="h-3.5 w-3.5 text-indigo-400" />
            Global Market Filter
          </label>
          <select
            id="country-filter"
            value={selectedCountry}
            onChange={(e) => onCountryChange(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[11px] text-slate-500">
            Applies to Business Overview KPIs, revenue trends, and top products.
          </p>
        </div>
      </div>

      {/* API Health Footer */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            ML API Status
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              health
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {health ? "Connected" : "Connecting"}
          </span>
        </div>
        {health && (
          <p className="mt-1.5 text-[11px] text-slate-500">
            {health.transactions.toLocaleString()} orders ·{" "}
            {health.customers.toLocaleString()} customers · {health.rules} rules
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-800/80 bg-slate-900/40 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
            <ShoppingBag className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold text-white">
            E-Commerce Intelligence
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-900"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-72 border-r border-slate-800 bg-slate-900">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <header className="mb-6 flex flex-col gap-2 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                E-Commerce Sales Analysis &amp; Customer Intelligence
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                End-to-End Analytics, RFM + K-Means Customer Segmentation &amp;
                FP-Growth Recommendation Engine
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300 sm:self-auto">
              <Globe className="h-3.5 w-3.5 text-indigo-400" />
              <span>Market: {selectedCountry}</span>
            </div>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
