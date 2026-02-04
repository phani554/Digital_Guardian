"use client"

import { useState, useCallback, useEffect } from "react"
import dynamic from "next/dynamic"
import type { ForestRegion, ForestRegionAnalysis } from "@/types/forest"
import { DashboardHeader } from "@/components/dashboard-header"
import { ControlPanel } from "@/components/control-panel"
import { ForestInfoPanel } from "@/components/forest-info-panel"
import { SummaryStats } from "@/components/summary-stats"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useRegionAnalysis, useBackendHealth } from "@/hooks/use-region-analysis"

// Dynamically import the map to avoid SSR issues with Leaflet
const ForestMap = dynamic(
  () => import("@/components/forest-map").then((mod) => mod.ForestMap),
  {
    ssr: false,
    loading: () => (
      <Card className="h-full flex items-center justify-center bg-muted/20">
        <div className="space-y-4 p-8 text-center">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
          <div className="flex justify-center gap-2">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-3 w-3 rounded-full" />
          </div>
        </div>
      </Card>
    ),
  }
)

interface ForestDashboardProps {
  regions: ForestRegion[]
}

export function ForestDashboard({ regions }: ForestDashboardProps) {
  const [regionsData, setRegionsData] = useState<ForestRegionAnalysis[]>(regions)
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  const [selectedYear, setSelectedYear] = useState("2024-2025")
  const [selectedView, setSelectedView] = useState("health")
  const [visibleLayers, setVisibleLayers] = useState(["forest-regions", "state-boundaries"])
  const [isDarkMode, setIsDarkMode] = useState(false)

  // API hooks
  const { fetchAnalysis, isLoading, error } = useRegionAnalysis()
  const { isOnline, checkHealth } = useBackendHealth()

  // Check backend health on mount
  useEffect(() => {
    checkHealth()
  }, [checkHealth])

  const selectedRegion = selectedRegionId
    ? regionsData.find((region) => region.id === selectedRegionId) ?? null
    : null

  const handleThemeToggle = useCallback(() => {
    setIsDarkMode((prev) => !prev)
  }, [])

  const handleRegionSelect = useCallback(async (region: ForestRegion) => {
    setSelectedRegionId(region.id)
    setRegionsData((prev) =>
      prev.map((item) => (item.id === region.id ? { ...item, isLoading: true } : item))
    )
    
    // Fetch live data from backend
    const result = await fetchAnalysis(region)
    if (result) {
      setRegionsData((prev) =>
        prev.map((item) => (item.id === region.id ? result : item))
      )
    } else {
      setRegionsData((prev) =>
        prev.map((item) => (item.id === region.id ? region : item))
      )
    }
  }, [fetchAnalysis])

  const handleLayerToggle = useCallback((layer: string) => {
    setVisibleLayers((prev) =>
      prev.includes(layer) ? prev.filter((l) => l !== layer) : [...prev, layer]
    )
  }, [])

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      {/* Header */}
      <DashboardHeader
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        selectedView={selectedView}
        onViewChange={setSelectedView}
        isDarkMode={isDarkMode}
        onThemeToggle={handleThemeToggle}
      />

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Control Panel */}
        <div className="w-64 shrink-0 border-r border-border">
          <ControlPanel
            regions={regionsData}
            selectedRegion={selectedRegion}
            onRegionSelect={handleRegionSelect}
            visibleLayers={visibleLayers}
            onLayerToggle={handleLayerToggle}
          />
        </div>

        {/* Center - Map */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Summary Stats Bar */}
          <SummaryStats regions={regionsData} />

          {/* Map Area */}
          <div className="flex-1 p-3 min-h-0">
            <ForestMap
              regions={regionsData}
              selectedRegion={selectedRegion}
              onRegionSelect={handleRegionSelect}
              isDarkMode={isDarkMode}
              onThemeToggle={handleThemeToggle}
            />
          </div>
        </div>

        {/* Right Sidebar - Info Panel */}
        <div className="w-80 shrink-0 border-l border-border">
          <ForestInfoPanel 
            region={selectedRegion}
            isLoading={isLoading}
            error={error}
            isBackendOnline={isOnline ?? false}
          />
        </div>
      </div>
    </div>
  )
}
