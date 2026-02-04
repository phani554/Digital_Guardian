import type { AreaAnalysisResponse, NDVIData, SoilData, WeatherData, ForestMonitoring, ClimateBaseline, ScoreComponents } from "@/lib/api"

export type RiskLevel = "Low" | "Medium" | "High"

export interface ForestRegion {
  id: string
  name: string
  coordinates: [number, number][] // polygon coordinates [lat, lng]
  center: [number, number]
  healthScore: number
  riskLevel: RiskLevel
  weather: {
    rainfall: string
    temperature: string
  }
  soilType: string
  vegetationIndex: number
}

// Extended region with full backend analysis data
export interface ForestRegionAnalysis extends ForestRegion {
  // Backend analysis data (populated when fetched)
  analysis?: {
    ndvi: NDVIData
    soil: SoilData
    weather: WeatherData
    forestMonitoring: ForestMonitoring
    climateBaseline: ClimateBaseline | null
    droughtRisk: number
    mortalityRisk: number
    scoreComponents: ScoreComponents
    generatedAt: string
  }
  // Loading/error states
  isLoading?: boolean
  error?: string | null
}

export interface ForestRegionProps {
  regions: ForestRegion[]
  onRegionSelect?: (region: ForestRegion) => void
}

// Helper to compute risk level from health score
export function computeRiskLevel(healthScore: number): RiskLevel {
  if (healthScore >= 70) return "Low"
  if (healthScore >= 45) return "Medium"
  return "High"
}

// Transform backend response to ForestRegionAnalysis
export function transformAnalysisToRegion(
  baseRegion: ForestRegion,
  analysis: AreaAnalysisResponse
): ForestRegionAnalysis {
  return {
    ...baseRegion,
    healthScore: Math.round(analysis.area_health_score),
    riskLevel: computeRiskLevel(analysis.area_health_score),
    vegetationIndex: analysis.ndvi.mean,
    weather: {
      rainfall: `${analysis.weather.rainfall_mm} mm`,
      temperature: `${analysis.weather.temp_c}°C`,
    },
    analysis: {
      ndvi: analysis.ndvi,
      soil: analysis.soil,
      weather: analysis.weather,
      forestMonitoring: analysis.forest_monitoring,
      climateBaseline: analysis.climate_baseline,
      droughtRisk: analysis.drought_risk,
      mortalityRisk: analysis.mortality_risk,
      scoreComponents: analysis.score_components,
      generatedAt: analysis.generated_at,
    },
  }
}
