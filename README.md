# 🛒 E-Commerce Sales Analysis & Customer Intelligence System

An end-to-end Data Science & Machine Learning solution built on the **UCI Online Retail Dataset (541,909 transactions)** to uncover revenue drivers, segment customers using **RFM + K-Means Clustering**, generate product recommendations via **FP-Growth Market Basket Analysis**, and serve live insights through a **Flask REST API + React & Tailwind CSS Web Application**.

---

## 🎯 Key Business Results

* **Total Clean Transactions Analyzed:** 392,692 completed orders across 37 countries (after removing ~25% missing `CustomerID` records, duplicates, cancelled `C`-prefixed invoices, and non-positive quantities/prices).
* **Core Revenue KPIs:** **£8,887,208.89** Total Revenue | **18,532** Orders | **4,338** Unique Customers | **£479.56** Average Order Value.
* **Seasonality & Markets:** Strong Q4 pre-Christmas surge peaking in November (~£1.16M); top international markets outside the UK include **Netherlands (~£285k)**, **EIRE (~£265k)**, **Germany (~£228k)**, and **France (~£209k)**.
* **Customer Segmentation (K-Means on Log-Scaled RFM):**
  * **Champions (VIP) — 713 customers (~16%):** Avg Recency 12 days | Avg 13.8 orders | Avg Spend **£8,088**.
  * **Loyal Customers — 1,166 customers (~27%):** Avg Recency 72 days | Avg 4.1 orders | Avg Spend **£1,802**.
  * **Potential / Regular — 837 customers (~19%):** Avg Recency 18 days | Avg 2.2 orders | Avg Spend **£557**.
  * **At-Risk / Hibernating — 1,622 customers (~37%):** Avg Recency 182 days | Avg 1.3 orders | Avg Spend **£341**.
* **Market Basket Recommendations (FP-Growth):** Discovered high-lift cross-sell bundles such as *Roses + Pink Regency Teacup & Saucer → Green Regency Teacup & Saucer* (**89.0% Confidence, 21.6x Lift**) and *Wooden Star → Wooden Heart Christmas Scandinavian* (**74.8% Confidence, 25.6x Lift**).

---

## 📂 Project Architecture

```text
E-Commerce-Customer-Intelligence/
├── data/
│   ├── OnlineRetail.csv          # Raw UCI Online Retail dataset
│   ├── cleaned_retail.csv        # Cleaned & feature-engineered dataset
│   ├── customer_segments.csv     # RFM scores & K-Means cluster labels
│   └── association_rules.csv     # FP-Growth product recommendation rules
├── models/
│   ├── kmeans_rfm.pkl            # Trained K-Means clustering model
│   └── rfm_scaler.pkl            # Fitted StandardScaler for live inference
├── notebooks/
│   ├── 01_data_understanding.ipynb
│   ├── 02_data_cleaning.ipynb
│   ├── 03_eda_analysis.ipynb
│   ├── 04_rfm_segmentation.ipynb
│   └── 05_market_basket.ipynb
├── reports/                      # Exported interactive Plotly HTML charts
├── backend/
│   └── app.py                    # Flask REST API & ML inference service
├── frontend/                     # React + Vite + Tailwind CSS application
│   ├── package.json
│   ├── tailwind.config.js
│   └── src/
├── requirements.txt
└── README.md
```

---

## 🚀 Running Locally

1. **Start the Python Flask API** (serves `/api/*` on port `5000`):
   ```bash
   pip install -r requirements.txt
   python backend/app.py
   ```
2. **Start the React + Tailwind CSS Frontend** (requires Node.js 18+):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://127.0.0.1:5000`).
