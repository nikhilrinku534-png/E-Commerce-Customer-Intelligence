import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import joblib

# Page Configuration
st.set_page_config(
    page_title="E-Commerce Customer Intelligence",
    page_icon="🛒",
    layout="wide"
)

# Data aur Models Load Karne ka Cached Function
@st.cache_data
def load_data():
    df = pd.read_csv("data/cleaned_retail.csv")
    rfm = pd.read_csv("data/customer_segments.csv")
    rules = pd.read_csv("data/association_rules.csv")
    return df, rfm, rules

@st.cache_resource
def load_models():
    kmeans = joblib.load("models/kmeans_rfm.pkl")
    scaler = joblib.load("models/rfm_scaler.pkl")
    return kmeans, scaler

df, rfm, rules = load_data()
kmeans, scaler = load_models()

# Header
st.title("🛒 E-Commerce Sales Analysis & Customer Intelligence System")
st.markdown("End-to-End Analytics, RFM + K-Means Customer Segmentation & FP-Growth Recommendation Engine")

# Sidebar Filters
st.sidebar.header("🌍 Global Filters")
countries = ["All Countries"] + sorted(df["Country"].unique().tolist())
selected_country = st.sidebar.selectbox("Select Country", countries)

if selected_country != "All Countries":
    filtered_df = df[df["Country"] == selected_country]
else:
    filtered_df = df

# Navigation Tabs
tab1, tab2, tab3, tab4 = st.tabs([
    "📊 Business Overview",
    "👥 Customer Segmentation (RFM)",
    "🛍️ Product Recommender",
    "🤖 Live Segment Predictor"
])

# --- TAB 1: BUSINESS OVERVIEW ---
with tab1:
    col1, col2, col3, col4 = st.columns(4)
    total_rev = filtered_df["TotalPrice"].sum()
    total_ord = filtered_df["InvoiceNo"].nunique()
    total_cust = filtered_df["CustomerID"].nunique()
    aov = total_rev / total_ord if total_ord > 0 else 0

    col1.metric("Total Revenue", f"£{total_rev:,.2f}")
    col2.metric("Completed Orders", f"{total_ord:,}")
    col3.metric("Unique Customers", f"{total_cust:,}")
    col4.metric("Avg Order Value", f"£{aov:,.2f}")

    st.divider()
    c1, c2 = st.columns(2)

    with c1:
        monthly = filtered_df.groupby("YearMonth")["TotalPrice"].sum().reset_index()
        fig_month = px.line(
            monthly, x="YearMonth", y="TotalPrice", markers=True,
            title=f"Monthly Revenue Trend ({selected_country})",
            labels={"YearMonth": "Month", "TotalPrice": "Revenue (£)"}
        )
        st.plotly_chart(fig_month, use_container_width=True)

    with c2:
        top_prod = (
            filtered_df.groupby("Description")["TotalPrice"]
            .sum().sort_values(ascending=False).head(10).reset_index()
        )
        fig_prod = px.bar(
            top_prod, x="TotalPrice", y="Description", orientation="h",
            title="Top 10 Revenue-Generating Products",
            labels={"TotalPrice": "Revenue (£)", "Description": "Product"}
        )
        fig_prod.update_layout(yaxis={"categoryorder": "total ascending"})
        st.plotly_chart(fig_prod, use_container_width=True)

# --- TAB 2: CUSTOMER SEGMENTATION ---
with tab2:
    st.subheader("RFM + K-Means Customer Segments")
    seg_summary = rfm.groupby("Segment").agg(
        Customers=("CustomerID", "count"),
        Avg_Recency_Days=("Recency", "mean"),
        Avg_Orders=("Frequency", "mean"),
        Avg_Spend_GBP=("Monetary", "mean")
    ).round(2).reset_index()

    c1, c2 = st.columns([1, 1.3])
    with c1:
        st.dataframe(seg_summary, use_container_width=True, hide_index=True)
        fig_pie = px.pie(
            seg_summary, names="Segment", values="Customers",
            title="Customer Share by Segment", hole=0.4
        )
        st.plotly_chart(fig_pie, use_container_width=True)

    with c2:
        fig_3d = px.scatter_3d(
            rfm, x="Recency", y="Frequency", z="Monetary", color="Segment",
            title="3D RFM Cluster Distribution", opacity=0.75
        )
        st.plotly_chart(fig_3d, use_container_width=True)

    st.subheader("🔍 Lookup Specific Customer")
    cust_id = st.selectbox("Select CustomerID", sorted(rfm["CustomerID"].unique()))
    cust_info = rfm[rfm["CustomerID"] == cust_id]
    st.dataframe(cust_info, use_container_width=True, hide_index=True)

# --- TAB 3: PRODUCT RECOMMENDER ---
with tab3:
    st.subheader("🛍️ Frequently Bought Together (FP-Growth Rules)")
    product_list = sorted(rules["antecedents"].unique().tolist())
    selected_product = st.selectbox("Choose a Product in Cart:", product_list)

    recs = rules[rules["antecedents"] == selected_product].sort_values(by="lift", ascending=False)
    if not recs.empty:
        st.success(f"Top Recommended Add-On Products for **{selected_product}**:")
        display_recs = recs[["consequents", "confidence", "lift", "support"]].copy()
        display_recs["confidence"] = (display_recs["confidence"] * 100).round(1).astype(str) + "%"
        display_recs["lift"] = display_recs["lift"].round(2)
        display_recs["support"] = (display_recs["support"] * 100).round(2).astype(str) + "%"
        display_recs.columns = ["Recommended Product", "Confidence", "Lift Score", "Support"]
        st.dataframe(display_recs, use_container_width=True, hide_index=True)
    else:
        st.info("No strong association rules found for this item.")

# --- TAB 4: LIVE SEGMENT PREDICTOR ---
with tab4:
    st.subheader("🤖 Predict Customer Segment Using Trained K-Means Model")
    st.write("Enter customer RFM metrics below to classify them in real time:")

    col_a, col_b, col_c = st.columns(3)
    rec_input = col_a.number_input("Recency (Days since last purchase)", min_value=1, max_value=400, value=15)
    freq_input = col_b.number_input("Frequency (Total completed orders)", min_value=1, max_value=250, value=10)
    mon_input = col_c.number_input("Monetary (Total spend in £)", min_value=1.0, max_value=300000.0, value=5000.0)

    if st.button("Predict Segment", type="primary"):
        input_log = np.log1p([[rec_input, freq_input, mon_input]])
        input_scaled = scaler.transform(input_log)
        pred_cluster = kmeans.predict(input_scaled)[0]

        cluster_avg = rfm.groupby("Cluster")["Monetary"].mean().sort_values(ascending=False)
        segment_names = ["Champions (VIP)", "Loyal Customers", "Potential / Regular", "At-Risk / Hibernating"]
        cluster_map = {cid: name for cid, name in zip(cluster_avg.index, segment_names)}
        predicted_segment = cluster_map[pred_cluster]

        st.success(f"Predicted Customer Segment: **{predicted_segment}**")