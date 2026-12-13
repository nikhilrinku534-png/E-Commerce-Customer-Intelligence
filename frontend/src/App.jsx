import React, { useEffect, useState } from "react";
import { api } from "./api/client";
import Layout from "./components/Layout";
import OverviewTab from "./components/OverviewTab";
import SegmentationTab from "./components/SegmentationTab";
import RecommenderTab from "./components/RecommenderTab";
import PredictorTab from "./components/PredictorTab";

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [countries, setCountries] = useState(["All Countries"]);
  const [selectedCountry, setSelectedCountry] = useState("All Countries");
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .getHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth(null));

    api
      .getCountries()
      .then((res) => {
        if (res.countries?.length) {
          setCountries(res.countries);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      countries={countries}
      selectedCountry={selectedCountry}
      onCountryChange={setSelectedCountry}
      health={health}
    >
      {activeTab === "overview" && (
        <OverviewTab selectedCountry={selectedCountry} />
      )}
      {activeTab === "segments" && <SegmentationTab />}
      {activeTab === "recommender" && <RecommenderTab />}
      {activeTab === "predictor" && <PredictorTab />}
    </Layout>
  );
}
