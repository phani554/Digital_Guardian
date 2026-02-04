/**
 * Digital Guardian API Client
 * Connects frontend to FastAPI backend for environmental analysis
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

// ============ Response Types ============

export interface Coordinates {
  lat: number
  lon: number
}

export interface BoundingBox {
  min_lat: number
  max_lat: number
  min_lon: number
  max_lon: number
  bbox_list: number[]
}

export interface NDVIData {
  mean: number
  min: number | null
  max: number | null
  std: number | null
  anomaly: boolean
  valid_pixels: number | null
  source: string
}

export interface SoilData {
  ph: number
  nitrogen: number
  moisture: number
  raw_values: Record<string, unknown> | null
  source: string
}

export interface WeatherData {
  temp_c: number
  rainfall_mm: number
  humidity: number
  description: string | null
  wind_speed_ms: number | null
  cloud_cover_pct: number | null
  source: string
}

export interface ForestMonitoring {
  tree_cover_loss_ha: number
  alerts_count: number
  deforestation_risk: number
  estimated: boolean | null
  source: string
}

export interface ClimateBaseline {
  climate_zone: string
  avg_temp_c: number
  annual_rainfall_mm: number
  expected_monthly_rainfall_mm: number
  source: string
}

export interface ScoreComponents {
  ndvi_score: number
  soil_score: number
  water_score: number
  temp_score: number
  risk_penalty: number
  weights: Record<string, number>
}

export interface AreaAnalysisResponse {
  sector: string
  radius_km: number
  coordinates: Coordinates
  bbox: BoundingBox
  ndvi: NDVIData
  soil: SoilData
  weather: WeatherData
  forest_monitoring: ForestMonitoring
  climate_baseline: ClimateBaseline | null
  drought_risk: number
  mortality_risk: number
  area_health_score: number
  health_status: string
  score_components: ScoreComponents
  generated_at: string
}

export interface APIError {
  detail: string
}

// ============ API Client ============

class GuardianAPIClient {
  private baseUrl: string
  private timeout: number

  constructor(baseUrl: string = API_BASE_URL, timeout: number = 30000) {
    this.baseUrl = baseUrl
    this.timeout = timeout
  }

  private async fetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const error: APIError = await response.json().catch(() => ({ detail: "Unknown error" }))
        throw new Error(error.detail || `HTTP ${response.status}`)
      }

      return response.json()
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("Request timed out - backend may be processing satellite data")
      }
      throw error
    }
  }

  /**
   * Check if the API is online
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.fetch<{ status: string }>("/api/health")
      return response.status === "healthy"
    } catch {
      return false
    }
  }

  /**
   * Analyze environmental health of an area by coordinates
   */
  async analyzeArea(
    lat: number,
    lon: number,
    radiusKm: number = 20
  ): Promise<AreaAnalysisResponse> {
    const params = new URLSearchParams({
      lat: lat.toString(),
      lon: lon.toString(),
      radius_km: radiusKm.toString(),
    })
    const url = `/api/analyze-area?${params}`
    return this.fetch<AreaAnalysisResponse>(url)
  }

  /**
   * Analyze environmental health of an area by place name
   */
  async analyzeAreaByPlace(
    place: string,
    radiusKm: number = 20
  ): Promise<AreaAnalysisResponse> {
    const params = new URLSearchParams({
      place,
      radius_km: radiusKm.toString(),
    })
    return this.fetch<AreaAnalysisResponse>(`/api/analyze-area?${params}`)
  }
}

// Export singleton instance
export const guardianAPI = new GuardianAPIClient()

// Export class for custom instances
export { GuardianAPIClient }
