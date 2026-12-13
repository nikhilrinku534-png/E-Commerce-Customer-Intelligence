export const SEGMENT_META = {
  "Champions (VIP)": {
    color: "#10b981",
    bgClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    dotClass: "bg-emerald-400",
  },
  "Loyal Customers": {
    color: "#6366f1",
    bgClass: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    dotClass: "bg-indigo-400",
  },
  "Potential / Regular": {
    color: "#f59e0b",
    bgClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-400",
  },
  "At-Risk / Hibernating": {
    color: "#f43f5e",
    bgClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    dotClass: "bg-rose-400",
  },
};

export function getSegmentMeta(segment) {
  return (
    SEGMENT_META[segment] || {
      color: "#94a3b8",
      bgClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
      dotClass: "bg-slate-400",
    }
  );
}

export function formatGBP(value, maximumFractionDigits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "£0.00";
  }
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits,
  }).format(Number(value));
}

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "0";
  }
  return new Intl.NumberFormat("en-GB").format(Number(value));
}

export function formatCompactGBP(value) {
  const num = Number(value) || 0;
  if (num >= 1_000_000) return `£${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `£${(num / 1_000).toFixed(0)}k`;
  return `£${num.toFixed(0)}`;
}
