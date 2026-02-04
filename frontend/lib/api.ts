// API configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001";

export interface AnalysisResponse {
  sector: string;
  radius_km: number;
  coordinates: {
    lat: number;
    lon: number;
  };
  bbox: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
    bbox_list: number[];
  };
  ndvi: {
    mean: number;
    min?: number;
    max?: number;
    std?: number;
    anomaly: boolean;
    valid_pixels?: number;
    source: string;
  };
  soil: {
    ph: number;
    nitrogen: number;
    moisture: number;
    raw_values?: Record<string, number | null>;
    source: string;
  };
  weather: {
    temp_c: number;
    rainfall_mm: number;
    humidity: number;
    description?: string;
    wind_speed_ms?: number;
    cloud_cover_pct?: number;
    source: string;
  };
  forest_monitoring: {
    tree_cover_loss_ha: number;
    alerts_count: number;
    deforestation_risk: number;
    estimated?: boolean;
    source: string;
  };
  climate_baseline?: {
    climate_zone: string;
    avg_temp_c: number;
    annual_rainfall_mm: number;
    expected_monthly_rainfall_mm: number;
    source: string;
  };
  drought_risk: number;
  mortality_risk: number;
  area_health_score: number;
  health_status: string;
  score_components: {
    ndvi_score: number;
    soil_score: number;
    water_score: number;
    temp_score: number;
    risk_penalty: number;
    weights: Record<string, number>;
  };
  generated_at: string;
}

export interface ForestRegionData {
  id: string;
  name: string;
  coordinates: [number, number][];
  center: [number, number];
  healthScore: number;
  riskLevel: "Low" | "Medium" | "High";
  weather: {
    rainfall: string;
    temperature: string;
  };
  soilType: string;
  vegetationIndex: number;
  rawData?: AnalysisResponse;
}

/**
 * Analyze area by place name
 */
export async function analyzeByPlace(
  place: string,
  radiusKm: number = 20
): Promise<AnalysisResponse> {
  const url = `${API_BASE_URL}/api/analyze-area?place=${encodeURIComponent(
    place
  )}&radius_km=${radiusKm}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Analyze area by coordinates
 */
export async function analyzeByCoordinates(
  lat: number,
  lon: number,
  radiusKm: number = 20
): Promise<AnalysisResponse> {
  const url = `${API_BASE_URL}/api/analyze-area?lat=${lat}&lon=${lon}&radius_km=${radiusKm}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Convert API response to ForestRegion format
 */
export function apiResponseToForestRegion(
  response: AnalysisResponse
): ForestRegionData {
  const { bbox, coordinates } = response;

  // Create polygon from bbox
  const polygonCoords: [number, number][] = [
    [bbox.min_lat, bbox.min_lon],
    [bbox.min_lat, bbox.max_lon],
    [bbox.max_lat, bbox.max_lon],
    [bbox.max_lat, bbox.min_lon],
  ];

  // Determine risk level from health score
  let riskLevel: "Low" | "Medium" | "High";
  if (response.area_health_score >= 75) {
    riskLevel = "Low";
  } else if (response.area_health_score >= 50) {
    riskLevel = "Medium";
  } else {
    riskLevel = "High";
  }

  // Determine soil type description
  const soilPh = response.soil.ph;
  let soilType = "Unknown";
  if (soilPh < 0.4) {
    soilType = "Acidic Soil";
  } else if (soilPh < 0.6) {
    soilType = "Neutral Soil";
  } else {
    soilType = "Alkaline Soil";
  }

  return {
    id: response.sector.toLowerCase().replace(/[^a-z0-9]/g, "-"),
    name: response.sector,
    coordinates: polygonCoords,
    center: [coordinates.lat, coordinates.lon],
    healthScore: Math.round(response.area_health_score),
    riskLevel,
    weather: {
      rainfall: `${response.weather.rainfall_mm} mm`,
      temperature: `${response.weather.temp_c}°C`,
    },
    soilType,
    vegetationIndex: response.ndvi.mean,
    rawData: response,
  };
}

/**
 * Fetch health check
 */
export async function checkApiHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    return response.ok;
  } catch {
    return false;
  }
}
