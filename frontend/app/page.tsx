"use client";

import { useState, useEffect } from "react";
import { ForestDashboard } from "@/components/forest-dashboard";
import { mockForestRegions } from "@/lib/mock-forest-data";
import {
  analyzeByPlace,
  apiResponseToForestRegion,
  checkApiHealth,
  type ForestRegionData,
} from "@/lib/api";
import type { ForestRegion } from "@/types/forest";

// Indian forest regions to analyze
const REGIONS_TO_ANALYZE = [
  "Sundarbans Reserve Forest",
  "Gir Forest National Park",
  "Western Ghats Karnataka",
  "Jim Corbett National Park",
  "Kaziranga National Park",
  "Aarey Colony Mumbai",
];

export default function Page() {
  const [regions, setRegions] = useState<ForestRegion[]>(mockForestRegions);
  const [loading, setLoading] = useState(true);
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    async function loadData() {
      // Check if API is available
      const isHealthy = await checkApiHealth();
      setApiConnected(isHealthy);

      if (!isHealthy) {
        console.log("API not available, using mock data");
        setLoading(false);
        return;
      }

      try {
        // Fetch live data for each region
        const liveRegions: ForestRegion[] = [];

        for (const place of REGIONS_TO_ANALYZE) {
          try {
            const response = await analyzeByPlace(place, 10);
            const regionData = apiResponseToForestRegion(response);
            liveRegions.push(regionData as ForestRegion);
          } catch (err) {
            console.warn(`Failed to fetch ${place}:`, err);
          }
        }

        if (liveRegions.length > 0) {
          setRegions(liveRegions);
        }
      } catch (err) {
        console.error("Error fetching live data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="text-muted-foreground">Loading forest data...</p>
          <p className="text-sm text-muted-foreground">
            {apiConnected
              ? "Fetching live satellite data"
              : "Connecting to API..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {!apiConnected && (
        <div className="fixed top-0 left-0 right-0 bg-yellow-500/90 text-black text-center py-1 text-sm z-50">
          ⚠️ API offline - showing demo data. Start backend:{" "}
          <code className="bg-black/20 px-1 rounded">
            uvicorn app.main:app --port 8001
          </code>
        </div>
      )}
      <ForestDashboard regions={regions} />
    </>
  );
}
