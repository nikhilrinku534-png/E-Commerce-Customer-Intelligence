const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function requestJSON(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => requestJSON("/api/health"),
  getCountries: () => requestJSON("/api/countries"),
  getOverview: (country) =>
    requestJSON(`/api/overview?country=${encodeURIComponent(country)}`),
  getSegments: () => requestJSON("/api/segments"),
  listCustomers: ({ search = "", segment = "", limit = 30 } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (segment) params.set("segment", segment);
    params.set("limit", String(limit));
    return requestJSON(`/api/customers?${params.toString()}`);
  },
  getCustomerDetail: (customerId) =>
    requestJSON(`/api/customers/${encodeURIComponent(customerId)}`),
  getRecommendations: (product = "") => {
    const query = product ? `?product=${encodeURIComponent(product)}` : "";
    return requestJSON(`/api/recommendations${query}`);
  },
  predictSegment: ({ recency, frequency, monetary }) =>
    requestJSON("/api/predict", {
      method: "POST",
      body: JSON.stringify({ recency, frequency, monetary }),
    }),
};
