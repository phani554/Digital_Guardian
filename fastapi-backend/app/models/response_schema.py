"""
Response schemas for Digital Guardian API.
"""
from datetime import datetime
from typing import Dict, List, Optional, Any

from pydantic import BaseModel, Field


class Coordinates(BaseModel):
    lat: float
    lon: float


class BoundingBox(BaseModel):
    min_lat: float
    max_lat: float
    min_lon: float
    max_lon: float
    bbox_list: List[float] = Field(description="[minLon, minLat, maxLon, maxLat]")


class NDVIData(BaseModel):
    mean: float
    min: Optional[float] = None
    max: Optional[float] = None
    std: Optional[float] = None
    anomaly: bool
    valid_pixels: Optional[int] = None
    source: str = "sentinel-2-l2a"


class SoilData(BaseModel):
    ph: float
    nitrogen: float
    moisture: float
    raw_values: Optional[Dict[str, Any]] = None
    source: str = "soilgrids-v2"


class WeatherData(BaseModel):
    temp_c: float
    rainfall_mm: float
    humidity: float
    description: Optional[str] = None
    wind_speed_ms: Optional[float] = None
    cloud_cover_pct: Optional[int] = None
    source: str = "openweathermap"


class ForestMonitoring(BaseModel):
    tree_cover_loss_ha: float
    alerts_count: int
    deforestation_risk: float
    estimated: Optional[bool] = None
    source: str


class ClimateBaseline(BaseModel):
    climate_zone: str
    avg_temp_c: float
    annual_rainfall_mm: float
    expected_monthly_rainfall_mm: float
    source: str = "worldclim-estimate"


class ScoreComponents(BaseModel):
    ndvi_score: float
    soil_score: float
    water_score: float
    temp_score: float
    risk_penalty: float
    weights: Dict[str, float]


class AreaAnalysisResponse(BaseModel):
    """Complete response for area analysis endpoint."""
    sector: str
    radius_km: float
    coordinates: Coordinates
    bbox: BoundingBox
    
    ndvi: NDVIData
    soil: SoilData
    weather: WeatherData
    forest_monitoring: ForestMonitoring
    climate_baseline: Optional[ClimateBaseline] = None
    
    drought_risk: float
    mortality_risk: float
    
    area_health_score: float
    health_status: str
    score_components: ScoreComponents
    
    generated_at: str
    
    class Config:
        json_schema_extra = {
            "example": {
                "sector": "Aarey Colony",
                "radius_km": 20,
                "coordinates": {"lat": 19.1534, "lon": 72.8627},
                "bbox": {
                    "min_lat": 18.9734,
                    "max_lat": 19.3334,
                    "min_lon": 72.6733,
                    "max_lon": 73.0521,
                    "bbox_list": [72.6733, 18.9734, 73.0521, 19.3334]
                },
                "ndvi": {
                    "mean": 0.45,
                    "anomaly": False,
                    "source": "sentinel-2-l2a"
                },
                "soil": {
                    "ph": 0.5,
                    "nitrogen": 0.35,
                    "moisture": 0.42,
                    "source": "soilgrids-v2"
                },
                "weather": {
                    "temp_c": 32.5,
                    "rainfall_mm": 2.5,
                    "humidity": 65.0,
                    "source": "openweathermap"
                },
                "forest_monitoring": {
                    "tree_cover_loss_ha": 12.5,
                    "alerts_count": 8,
                    "deforestation_risk": 0.15,
                    "source": "global-forest-watch"
                },
                "drought_risk": 0.35,
                "mortality_risk": 0.22,
                "area_health_score": 62.5,
                "health_status": "Moderate",
                "score_components": {
                    "ndvi_score": 0.42,
                    "soil_score": 0.43,
                    "water_score": 0.05,
                    "temp_score": 0.50,
                    "risk_penalty": 0.29,
                    "weights": {
                        "ndvi": 0.35,
                        "soil": 0.25,
                        "water": 0.20,
                        "temp": 0.10,
                        "risk": -0.10
                    }
                },
                "generated_at": "2026-02-04T10:30:00Z"
            }
        }


class ErrorResponse(BaseModel):
    """Error response schema."""
    error: str
    detail: Optional[str] = None
    status_code: int
