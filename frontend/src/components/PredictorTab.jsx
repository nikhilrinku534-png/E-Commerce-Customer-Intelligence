import React, { useState } from "react";
import { Sparkles, Sliders, CheckCircle2, ArrowUpRight } from "lucide-react";
import { api } from "../api/client";
import { formatGBP, formatNumber, getSegmentMeta } from "../utils/formatters";

const PRESETS = [
  { label: "VIP Buyer", recency: 10, frequency: 14, monetary: 8200 },
  { label: "Steady Loyal", recency: 65, frequency: 5, monetary: 1850 },
  { label: "Rising Regular", recency: 18, frequency: 2, monetary: 550 },
  { label: "Dormant Shopper", recency: 210, frequency: 1, monetary: 280 },
];

export default function PredictorTab() {
  const [recency, setRecency] = useState(15);
  const [frequency, setFrequency] = useState(10);
  const [monetary, setMonetary] = useState(5000);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runPrediction(params) {
    setLoading(true);
    setError("");
    try {
      const res = await api.predictSegment(params);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runPrediction({ recency, frequency, monetary });
  }

  function applyPreset(preset) {
    setRecency(preset.recency);
    setFrequency(preset.frequency);
    setMonetary(preset.monetary);
    runPrediction({
      recency: preset.recency,
      frequency: preset.frequency,
      monetary: preset.monetary,
    });
  }

  const segMeta = result ? getSegmentMeta(result.segment) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Input Form */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 lg:col-span-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Predict Customer Segment Using Trained K-Means Model
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Applies log1p scaling and StandardScaler + K-Means inference in
              real time
            </p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Sliders className="h-4 w-4" />
          </div>
        </div>

        {/* Presets */}
        <div className="mb-5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Test Personas
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-500/60 hover:text-white"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Recency */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="recency-input" className="font-medium text-slate-200">
                Recency (Days since last purchase)
              </label>
              <span className="font-mono text-slate-400">1 – 400 days</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={400}
                value={recency}
                onChange={(e) => setRecency(Number(e.target.value))}
                className="h-2 flex-1 cursor-pointer accent-indigo-500"
              />
              <input
                id="recency-input"
                type="number"
                min={1}
                max={400}
                value={recency}
                onChange={(e) => setRecency(Number(e.target.value))}
                className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-right text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Frequency */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="frequency-input" className="font-medium text-slate-200">
                Frequency (Total completed orders)
              </label>
              <span className="font-mono text-slate-400">1 – 250 orders</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={250}
                value={frequency}
                onChange={(e) => setFrequency(Number(e.target.value))}
                className="h-2 flex-1 cursor-pointer accent-indigo-500"
              />
              <input
                id="frequency-input"
                type="number"
                min={1}
                max={250}
                value={frequency}
                onChange={(e) => setFrequency(Number(e.target.value))}
                className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-right text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Monetary */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="monetary-input" className="font-medium text-slate-200">
                Monetary (Total spend in £)
              </label>
              <span className="font-mono text-slate-400">£1 – £300,000</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={1}
                max={50000}
                step={10}
                value={Math.min(monetary, 50000)}
                onChange={(e) => setMonetary(Number(e.target.value))}
                className="h-2 flex-1 cursor-pointer accent-indigo-500"
              />
              <input
                id="monetary-input"
                type="number"
                min={1}
                max={300000}
                step="0.01"
                value={monetary}
                onChange={(e) => setMonetary(Number(e.target.value))}
                className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-right text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Running K-Means Inference..." : "Predict Segment"}
          </button>
        </form>
      </section>

      {/* Prediction Output */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 lg:col-span-5">
        <h3 className="text-base font-semibold text-white">
          Inference Result
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Model classification &amp; cohort comparison
        </p>

        {!result ? (
          <div className="mt-6 flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center">
            <Sparkles className="mb-3 h-8 w-8 text-indigo-400/70" />
            <p className="text-sm font-medium text-slate-300">
              Adjust RFM values and click Predict Segment
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Or choose one of the test personas to run instant inference.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  Predicted Segment
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Cluster #{result.cluster}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold ${segMeta.bgClass}`}
                >
                  {result.segment}
                </span>
              </div>
              {result.guidance?.strategy && (
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {result.guidance.strategy}
                </p>
              )}
            </div>

            <div>
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <ArrowUpRight className="h-3.5 w-3.5 text-indigo-400" />
                Cohort Benchmark ({formatNumber(result.benchmark.customers)}{" "}
                customers)
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-400">Avg Recency</p>
                  <p className="mt-1 text-sm font-bold text-white">
                    {result.benchmark.avg_recency}d
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Input: {result.input.recency}d
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-400">Avg Orders</p>
                  <p className="mt-1 text-sm font-bold text-white">
                    {result.benchmark.avg_frequency}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Input: {result.input.frequency}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-400">Avg Spend</p>
                  <p className="mt-1 text-sm font-bold text-emerald-300">
                    {formatGBP(result.benchmark.avg_monetary, 0)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Input: {formatGBP(result.input.monetary, 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
