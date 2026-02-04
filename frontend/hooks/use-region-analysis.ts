/**
 * React hook for fetching region analysis from Digital Guardian backend
 */
"use client"

import { useState, useCallback } from "react"
import { guardianAPI, type AreaAnalysisResponse } from "@/lib/api"
import type { ForestRegion, ForestRegionAnalysis } from "@/types/forest"
import { transformAnalysisToRegion } from "@/types/forest"

interface UseRegionAnalysisState {
  data: ForestRegionAnalysis | null
  isLoading: boolean
  error: string | null
}

interface UseRegionAnalysisReturn extends UseRegionAnalysisState {
  fetchAnalysis: (region: ForestRegion) => Promise<ForestRegionAnalysis | null>
  clearAnalysis: () => void
}

export function useRegionAnalysis(): UseRegionAnalysisReturn {
  const [state, setState] = useState<UseRegionAnalysisState>({
    data: null,
    isLoading: false,
    error: null,
  })

  const fetchAnalysis = useCallback(async (region: ForestRegion): Promise<ForestRegionAnalysis | null> => {
    setState({ data: null, isLoading: true, error: null })

    try {
      // Use center coordinates of the region
      const [lat, lon] = region.center
      
      // Calculate approximate radius from polygon (half the diagonal)
      const lats = region.coordinates.map(c => c[0])
      const lons = region.coordinates.map(c => c[1])
      const latSpan = Math.max(...lats) - Math.min(...lats)
      const lonSpan = Math.max(...lons) - Math.min(...lons)
      const radiusKm = Math.max(latSpan, lonSpan) * 111 / 2 // Approx km per degree

      const response = await guardianAPI.analyzeArea(lat, lon, Math.min(radiusKm, 50))
      const enrichedRegion = transformAnalysisToRegion(region, response)

      setState({ data: enrichedRegion, isLoading: false, error: null })
      return enrichedRegion
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch analysis"
      console.error(`[Guardian] Backend error:`, errorMessage)
      setState({ data: null, isLoading: false, error: errorMessage })
      
      // Return region with error state (no analysis)
      const fallbackRegion: ForestRegionAnalysis = {
        ...region,
        isLoading: false,
        error: errorMessage,
      }
      return fallbackRegion
    }
  }, [])

  const clearAnalysis = useCallback(() => {
    setState({ data: null, isLoading: false, error: null })
  }, [])

  return {
    ...state,
    fetchAnalysis,
    clearAnalysis,
  }
}

// Hook for checking backend health
export function useBackendHealth() {
  const [isOnline, setIsOnline] = useState<boolean | null>(null)
  const [isChecking, setIsChecking] = useState(false)

  const checkHealth = useCallback(async () => {
    setIsChecking(true)
    try {
      const healthy = await guardianAPI.healthCheck()
      setIsOnline(healthy)
    } catch {
      setIsOnline(false)
    } finally {
      setIsChecking(false)
    }
  }, [])

  return { isOnline, isChecking, checkHealth }
}
