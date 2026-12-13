import React, { useEffect, useMemo, useState } from "react";
import { ShoppingBag, Sparkles, ArrowRight, Search } from "lucide-react";
import { api } from "../api/client";

export default function RecommenderTab() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [filterText, setFilterText] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [topBundles, setTopBundles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .getRecommendations(selectedProduct)
      .then((res) => {
        setProducts(res.products || []);
        if (!selectedProduct && res.selected_product) {
          setSelectedProduct(res.selected_product);
        }
        setRecommendations(res.recommendations || []);
        setTopBundles(res.top_bundles || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedProduct]);

  const filteredProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.toLowerCase().includes(q));
  }, [products, filterText]);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
        Failed to load recommendations: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Selector Card */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              Frequently Bought Together (FP-Growth Rules)
            </h3>
            <p className="text-xs text-slate-400">
              Select a product in the customer&apos;s cart to uncover high-lift
              cross-sell add-ons
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <ShoppingBag className="h-3.5 w-3.5" />
            {products.length} Indexed Basket Items
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter cart products..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-8">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {filteredProducts.map((prod) => (
                <option key={prod} value={prod}>
                  {prod}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Recommendations Table */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Top Recommended Add-On Products
          </p>
          <h4 className="mt-1 text-sm font-medium text-slate-200">
            Cart contains:{" "}
            <span className="font-semibold text-white">{selectedProduct}</span>
          </h4>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-950/60" />
        ) : recommendations.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
            No strong association rules found for this item.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    Recommended Product
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Confidence
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Lift Score
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
                {recommendations.map((rec, idx) => (
                  <tr
                    key={`${rec.consequent}-${idx}`}
                    className="transition hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-medium text-slate-100">
                      {rec.consequent}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                        {rec.confidence}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-indigo-300">
                      {rec.lift}x
                    </td>
                    <td className="px-4 py-3 text-right text-slate-300">
                      {rec.support}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Global Top Bundles */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Strongest Global Cross-Sell Bundles
          </h3>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {topBundles.map((bundle, i) => (
            <button
              key={`${bundle.antecedent}-${bundle.consequent}-${i}`}
              type="button"
              onClick={() => setSelectedProduct(bundle.antecedent)}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-left transition hover:border-indigo-500/50 hover:bg-slate-900"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-200">
                <span className="rounded-md bg-slate-800 px-2 py-1">
                  {bundle.antecedent}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span className="rounded-md bg-indigo-500/15 px-2 py-1 text-indigo-200">
                  {bundle.consequent}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-4 text-[11px] text-slate-400">
                <span>
                  Confidence:{" "}
                  <strong className="text-emerald-300">
                    {bundle.confidence}%
                  </strong>
                </span>
                <span>
                  Lift:{" "}
                  <strong className="text-indigo-300">{bundle.lift}x</strong>
                </span>
                <span>Support: {bundle.support}%</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
