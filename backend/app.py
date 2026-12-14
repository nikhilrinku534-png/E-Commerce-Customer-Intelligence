"""Flask REST API backend for E-Commerce Customer Intelligence."""

from functools import lru_cache
import os
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"

SEGMENT_RANK_LABELS = [
    "Champions (VIP)",
    "Loyal Customers",
    "Potential / Regular",
    "At-Risk / Hibernating",
]

SEGMENT_RECOMMENDATIONS = {
    "Champions (VIP)": {
        "badge": "VIP Tier",
        "strategy": "Reward loyalty with early access, exclusive bundles, and VIP concierge perks.",
    },
    "Loyal Customers": {
        "badge": "Core Retention",
        "strategy": "Upsell higher-margin collections and invite into referral or points programs.",
    },
    "Potential / Regular": {
        "badge": "Growth Opportunity",
        "strategy": "Nurture repeat purchase cadence with personalized cross-sell recommendations.",
    },
    "At-Risk / Hibernating": {
        "badge": "Win-Back Focus",
        "strategy": "Trigger time-sensitive win-back offers and highlight top seasonal bestsellers.",
    },
}

DAY_ORDER = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]


def _resolve_retail_dataset() -> Path:
    """Return the cleaned retail dataset path, falling back to the gzipped copy."""
    for candidate in (DATA_DIR / "cleaned_retail.csv", DATA_DIR / "cleaned_retail.csv.gz"):
        if candidate.exists():
            return candidate
    raise FileNotFoundError(
        f"Expected cleaned_retail.csv or cleaned_retail.csv.gz in {DATA_DIR}"
    )


def _parse_cors_origins() -> str | list[str]:
    """Parse allowed CORS origins from CORS_ORIGINS env var."""
    raw = os.environ.get("CORS_ORIGINS", "*").strip()
    if not raw or raw == "*":
        return "*"
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def load_resources() -> dict[str, Any]:
    """Load datasets and trained ML artifacts once and cache in memory."""
    retail_df = pd.read_csv(_resolve_retail_dataset())
    rfm_df = pd.read_csv(DATA_DIR / "customer_segments.csv")
    rules_df = pd.read_csv(DATA_DIR / "association_rules.csv")
    kmeans = joblib.load(MODELS_DIR / "kmeans_rfm.pkl")
    scaler = joblib.load(MODELS_DIR / "rfm_scaler.pkl")

    cluster_avg = (
        rfm_df.groupby("Cluster")["Monetary"]
        .mean()
        .sort_values(ascending=False)
    )
    cluster_map = {
        int(cid): name for cid, name in zip(cluster_avg.index, SEGMENT_RANK_LABELS)
    }

    return {
        "retail": retail_df,
        "rfm": rfm_df,
        "rules": rules_df,
        "kmeans": kmeans,
        "scaler": scaler,
        "cluster_map": cluster_map,
    }


def create_app() -> Flask:
    """Create and configure the Flask application."""
    static_folder = str(FRONTEND_DIST_DIR) if FRONTEND_DIST_DIR.exists() else None
    app = Flask(__name__, static_folder=static_folder, static_url_path="")
    CORS(app, resources={r"/api/*": {"origins": _parse_cors_origins()}})

    @app.get("/api/health")
    def health():
        res = load_resources()
        return jsonify(
            {
                "status": "ok",
                "transactions": int(len(res["retail"])),
                "customers": int(len(res["rfm"])),
                "rules": int(len(res["rules"])),
            }
        )

    @app.get("/api/countries")
    def get_countries():
        df = load_resources()["retail"]
        countries = ["All Countries"] + sorted(df["Country"].dropna().unique().tolist())
        return jsonify({"countries": countries})

    @app.get("/api/overview")
    def get_overview():
        df = load_resources()["retail"]
        selected_country = request.args.get("country", "All Countries")

        if selected_country and selected_country != "All Countries":
            filtered_df = df[df["Country"] == selected_country]
            if filtered_df.empty:
                return jsonify({"error": f"Unknown country: {selected_country}"}), 404
        else:
            selected_country = "All Countries"
            filtered_df = df

        total_revenue = float(filtered_df["TotalPrice"].sum())
        completed_orders = int(filtered_df["InvoiceNo"].nunique())
        unique_customers = int(filtered_df["CustomerID"].nunique())
        total_items_sold = int(filtered_df["Quantity"].sum())
        avg_order_value = total_revenue / completed_orders if completed_orders > 0 else 0.0

        monthly = (
            filtered_df.groupby("YearMonth", as_index=False)
            .agg(
                revenue=("TotalPrice", "sum"),
                orders=("InvoiceNo", "nunique"),
            )
            .sort_values("YearMonth")
        )
        monthly_records = [
            {
                "year_month": row["YearMonth"],
                "revenue": round(float(row["revenue"]), 2),
                "orders": int(row["orders"]),
            }
            for _, row in monthly.iterrows()
        ]

        top_products = (
            filtered_df.groupby("Description", as_index=False)
            .agg(
                revenue=("TotalPrice", "sum"),
                quantity=("Quantity", "sum"),
                orders=("InvoiceNo", "nunique"),
            )
            .sort_values("revenue", ascending=False)
            .head(10)
        )
        top_products_records = [
            {
                "description": row["Description"],
                "revenue": round(float(row["revenue"]), 2),
                "quantity": int(row["quantity"]),
                "orders": int(row["orders"]),
            }
            for _, row in top_products.iterrows()
        ]

        top_countries = (
            df.groupby("Country", as_index=False)
            .agg(
                revenue=("TotalPrice", "sum"),
                orders=("InvoiceNo", "nunique"),
                customers=("CustomerID", "nunique"),
            )
            .sort_values("revenue", ascending=False)
            .head(10)
        )
        top_countries_records = [
            {
                "country": row["Country"],
                "revenue": round(float(row["revenue"]), 2),
                "orders": int(row["orders"]),
                "customers": int(row["customers"]),
            }
            for _, row in top_countries.iterrows()
        ]

        dow_grouped = (
            filtered_df.groupby("DayOfWeek", as_index=False)
            .agg(revenue=("TotalPrice", "sum"), orders=("InvoiceNo", "nunique"))
        )
        dow_lookup = {
            row["DayOfWeek"]: {
                "day": row["DayOfWeek"],
                "revenue": round(float(row["revenue"]), 2),
                "orders": int(row["orders"]),
            }
            for _, row in dow_grouped.iterrows()
        }
        day_of_week = [dow_lookup[d] for d in DAY_ORDER if d in dow_lookup]

        return jsonify(
            {
                "selected_country": selected_country,
                "kpis": {
                    "total_revenue": round(total_revenue, 2),
                    "completed_orders": completed_orders,
                    "unique_customers": unique_customers,
                    "avg_order_value": round(avg_order_value, 2),
                    "total_items_sold": total_items_sold,
                },
                "monthly_revenue": monthly_records,
                "top_products": top_products_records,
                "top_countries": top_countries_records,
                "day_of_week": day_of_week,
            }
        )

    @app.get("/api/segments")
    def get_segments():
        rfm = load_resources()["rfm"]
        total_customers = len(rfm)

        seg_summary = (
            rfm.groupby(["Segment", "Cluster"], as_index=False)
            .agg(
                customers=("CustomerID", "count"),
                avg_recency=("Recency", "mean"),
                avg_frequency=("Frequency", "mean"),
                avg_monetary=("Monetary", "mean"),
                total_monetary=("Monetary", "sum"),
            )
            .sort_values("avg_monetary", ascending=False)
        )

        summary_records = [
            {
                "segment": row["Segment"],
                "cluster": int(row["Cluster"]),
                "customers": int(row["customers"]),
                "share_pct": round(float(row["customers"]) / total_customers * 100, 1),
                "avg_recency": round(float(row["avg_recency"]), 2),
                "avg_frequency": round(float(row["avg_frequency"]), 2),
                "avg_monetary": round(float(row["avg_monetary"]), 2),
                "total_monetary": round(float(row["total_monetary"]), 2),
            }
            for _, row in seg_summary.iterrows()
        ]

        scatter_points = [
            {
                "customer_id": int(row["CustomerID"]),
                "recency": int(row["Recency"]),
                "frequency": int(row["Frequency"]),
                "monetary": round(float(row["Monetary"]), 2),
                "cluster": int(row["Cluster"]),
                "segment": row["Segment"],
            }
            for _, row in rfm.iterrows()
        ]

        return jsonify(
            {
                "total_customers": total_customers,
                "summary": summary_records,
                "points": scatter_points,
            }
        )

    @app.get("/api/customers")
    def list_customers():
        rfm = load_resources()["rfm"]
        search = request.args.get("search", "").strip()
        segment = request.args.get("segment", "").strip()
        limit = min(max(int(request.args.get("limit", 50)), 1), 200)

        filtered = rfm
        if segment and segment != "All Segments":
            filtered = filtered[filtered["Segment"] == segment]
        if search:
            filtered = filtered[filtered["CustomerID"].astype(str).str.contains(search)]

        filtered = filtered.sort_values("CustomerID").head(limit)
        items = [
            {
                "customer_id": int(row["CustomerID"]),
                "recency": int(row["Recency"]),
                "frequency": int(row["Frequency"]),
                "monetary": round(float(row["Monetary"]), 2),
                "cluster": int(row["Cluster"]),
                "segment": row["Segment"],
            }
            for _, row in filtered.iterrows()
        ]
        return jsonify({"customers": items, "count": len(items)})

    @app.get("/api/customers/<int:customer_id>")
    def get_customer_detail(customer_id: int):
        res = load_resources()
        rfm = res["rfm"]
        retail = res["retail"]

        match = rfm[rfm["CustomerID"] == customer_id]
        if match.empty:
            return jsonify({"error": f"Customer {customer_id} not found"}), 404

        row = match.iloc[0]
        cust_orders = retail[retail["CustomerID"] == customer_id]
        country = (
            str(cust_orders["Country"].mode().iloc[0])
            if not cust_orders.empty
            else "Unknown"
        )
        top_items = (
            cust_orders.groupby("Description", as_index=False)
            .agg(quantity=("Quantity", "sum"), spend=("TotalPrice", "sum"))
            .sort_values("spend", ascending=False)
            .head(5)
        )

        return jsonify(
            {
                "customer_id": int(row["CustomerID"]),
                "recency": int(row["Recency"]),
                "frequency": int(row["Frequency"]),
                "monetary": round(float(row["Monetary"]), 2),
                "cluster": int(row["Cluster"]),
                "segment": row["Segment"],
                "country": country,
                "total_items": int(cust_orders["Quantity"].sum()) if not cust_orders.empty else 0,
                "last_purchase": (
                    str(cust_orders["InvoiceDate"].max()) if not cust_orders.empty else None
                ),
                "top_items": [
                    {
                        "description": item["Description"],
                        "quantity": int(item["quantity"]),
                        "spend": round(float(item["spend"]), 2),
                    }
                    for _, item in top_items.iterrows()
                ],
                "guidance": SEGMENT_RECOMMENDATIONS.get(row["Segment"], {}),
            }
        )

    @app.get("/api/recommendations")
    def get_recommendations():
        rules = load_resources()["rules"]
        products = sorted(rules["antecedents"].unique().tolist())
        selected = request.args.get("product") or (products[0] if products else "")

        matched = rules[rules["antecedents"] == selected].sort_values(
            by="lift", ascending=False
        )
        recs = [
            {
                "antecedent": row["antecedents"],
                "consequent": row["consequents"],
                "confidence": round(float(row["confidence"]) * 100, 1),
                "lift": round(float(row["lift"]), 2),
                "support": round(float(row["support"]) * 100, 2),
            }
            for _, row in matched.iterrows()
        ]

        top_bundles = rules.sort_values(by="lift", ascending=False).head(8)
        bundles = [
            {
                "antecedent": row["antecedents"],
                "consequent": row["consequents"],
                "confidence": round(float(row["confidence"]) * 100, 1),
                "lift": round(float(row["lift"]), 2),
                "support": round(float(row["support"]) * 100, 2),
            }
            for _, row in top_bundles.iterrows()
        ]

        return jsonify(
            {
                "products": products,
                "selected_product": selected,
                "recommendations": recs,
                "top_bundles": bundles,
            }
        )

    @app.post("/api/predict")
    def predict_segment():
        payload = request.get_json(silent=True) or {}
        try:
            recency = float(payload.get("recency"))
            frequency = float(payload.get("frequency"))
            monetary = float(payload.get("monetary"))
        except (TypeError, ValueError):
            return (
                jsonify({"error": "recency, frequency, and monetary must be numeric."}),
                400,
            )

        if not (1 <= recency <= 400 and 1 <= frequency <= 250 and 1.0 <= monetary <= 300000.0):
            return (
                jsonify(
                    {
                        "error": (
                            "Inputs out of range: recency [1, 400], "
                            "frequency [1, 250], monetary [1, 300000]."
                        )
                    }
                ),
                400,
            )

        res = load_resources()
        scaler = res["scaler"]
        kmeans = res["kmeans"]
        rfm = res["rfm"]
        cluster_map = res["cluster_map"]

        input_df = pd.DataFrame(
            np.log1p([[recency, frequency, monetary]]),
            columns=["Recency", "Frequency", "Monetary"],
        )
        input_scaled = scaler.transform(input_df)
        pred_cluster = int(kmeans.predict(input_scaled)[0])
        predicted_segment = cluster_map[pred_cluster]

        seg_rows = rfm[rfm["Segment"] == predicted_segment]
        segment_benchmark = {
            "customers": int(len(seg_rows)),
            "avg_recency": round(float(seg_rows["Recency"].mean()), 1),
            "avg_frequency": round(float(seg_rows["Frequency"].mean()), 1),
            "avg_monetary": round(float(seg_rows["Monetary"].mean()), 2),
        }

        return jsonify(
            {
                "cluster": pred_cluster,
                "segment": predicted_segment,
                "input": {
                    "recency": recency,
                    "frequency": frequency,
                    "monetary": monetary,
                },
                "benchmark": segment_benchmark,
                "guidance": SEGMENT_RECOMMENDATIONS.get(predicted_segment, {}),
            }
        )

    @app.get("/")
    def serve_index():
        if FRONTEND_DIST_DIR.exists():
            return send_from_directory(str(FRONTEND_DIST_DIR), "index.html")
        return jsonify(
            {
                "message": "E-Commerce Customer Intelligence API is running.",
                "frontend_status": "Build frontend in ./frontend (npm install && npm run build) or run Vite dev server.",
            }
        )

    @app.errorhandler(404)
    def fallback_spa(err):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Endpoint not found"}), 404
        if FRONTEND_DIST_DIR.exists():
            return send_from_directory(str(FRONTEND_DIST_DIR), "index.html")
        return jsonify({"error": "Not found"}), 404

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
