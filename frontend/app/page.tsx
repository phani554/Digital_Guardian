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

// Indian forest regions to analyze - using geocode-friendly names
const REGIONS_TO_ANALYZE = [
  "Sundarbans, West Bengal, India",
  "Gir Forest, Gujarat, India",
  "Coorg, Karnataka, India",
  "Jim Corbett, Uttarakhand, India",
  "Kaziranga, Assam, India",
  "Aarey Forest, Mumbai, India",
];

export default function Page() {
  const [regions, setRegions] = useState<ForestRegion[]>(mockForestRegions);
  const [loading, setLoading] = useState(true);
  const [apiConnected, setApiConnected] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);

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
        // Fetch live data for each region in parallel for better performance
        const liveRegions: ForestRegion[] = [];
        
        const results = await Promise.allSettled(
          REGIONS_TO_ANALYZE.map(async (place) => {
            const response = await analyzeByPlace(place, 15);
            return apiResponseToForestRegion(response);
          })
        );

        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            liveRegions.push(result.value as ForestRegion);
            setLoadedCount((prev) => prev + 1);
          } else {
            console.warn(`Failed to fetch ${REGIONS_TO_ANALYZE[index]}:`, result.reason);
          }
        });

        if (liveRegions.length > 0) {
          setRegions(liveRegions);
        } else {
          console.log("No live data fetched, using mock data");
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
              ? `Fetching live satellite data (${loadedCount}/${REGIONS_TO_ANALYZE.length})`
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
