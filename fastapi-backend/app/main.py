"""
Digital Guardian - Environmental Monitoring + Restoration Intelligence API

FastAPI backend for analyzing environmental health of regions.
Integrates multiple data sources:
- Sentinel-2 NDVI (vegetation health)
- SoilGrids (soil properties)
- OpenWeatherMap (current weather)
- Global Forest Watch (deforestation)
- WorldClim (climate baseline)

Computes Area Health Score (0-100) using ecological weighted formula.
"""
import asyncio
from datetime import datetime
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

# Load environment variables
load_dotenv()

from .models.response_schema import AreaAnalysisResponse, ErrorResponse
from .services.geocode_service import get_coordinates
from .services.ndvi_service import fetch_ndvi
from .services.soil_service import fetch_soil
from .services.weather_service import fetch_weather
from .services.forest_service import fetch_forest_data
from .services.climate_service import fetch_climate_baseline, compare_with_baseline
from .utils.bbox import calculate_bbox
from .utils.health_score import compute_area_health_score

import logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Digital Guardian API",
    description="Environmental Monitoring + Restoration Intelligence System",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """API health check endpoint."""
    return {
        "status": "online",
        "service": "Digital Guardian",
        "version": "2.0.0",
        "endpoints": {
            "analyze": "/api/analyze-area",
            "docs": "/docs"
        }
    }


@app.get(
    "/api/analyze-area",
    response_model=AreaAnalysisResponse,
    responses={
        400: {"model": ErrorResponse},
        500: {"model": ErrorResponse}
    },
    summary="Analyze environmental health of an area",
    description="""
    Analyze environmental health for a 20km radius region.
    
    Provide either:
    - `lat` and `lon` query parameters for direct coordinates
    - `place` query parameter for location name (geocoded via Nominatim)
    
    Returns comprehensive environmental analysis including:
    - NDVI vegetation index from Sentinel-2
    - Soil properties from SoilGrids
    - Current weather from OpenWeatherMap
    - Forest monitoring from Global Forest Watch
    - Computed Area Health Score (0-100)
    """
)
async def analyze_area(
    lat: Optional[float] = Query(None, description="Latitude (-90 to 90)"),
    lon: Optional[float] = Query(None, description="Longitude (-180 to 180)"),
    place: Optional[str] = Query(None, description="Place name to geocode"),
    radius_km: float = Query(20.0, description="Analysis radius in km", ge=1, le=100)
):
    """
    Main endpoint for area environmental analysis.
    """
    print(f"\n📡 [FRONTEND REQUEST] analyze-area called: lat={lat}, lon={lon}, place={place}, radius={radius_km}km", flush=True)
    
    # Validate input
    if lat is None and lon is None and place is None:
        raise HTTPException(
            status_code=400,
            detail="Provide either lat/lon coordinates or place name"
        )
    
    if (lat is not None) != (lon is not None):
        raise HTTPException(
            status_code=400,
            detail="Both lat and lon must be provided together"
        )
    
    # Get coordinates
    location = await get_coordinates(lat, lon, place)
    
    if not location:
        raise HTTPException(
            status_code=400,
            detail=f"Could not find location: {place or f'({lat}, {lon})'}"
        )
    
    # Calculate bounding box
    bbox_data = calculate_bbox(location["lat"], location["lon"], radius_km)
    bbox_list = bbox_data["bbox_list"]
    
    # Fetch all data sources concurrently
    ndvi_task = fetch_ndvi(bbox_list)
    soil_task = fetch_soil(bbox_list)
    weather_task = fetch_weather(bbox_list)
    forest_task = fetch_forest_data(bbox_list)
    climate_task = fetch_climate_baseline(bbox_list)
    
    ndvi_data, soil_data, weather_data, forest_data, climate_data = await asyncio.gather(
        ndvi_task, soil_task, weather_task, forest_task, climate_task
    )
    
    # Compute health score
    health_result = compute_area_health_score(
        ndvi_mean=ndvi_data.get("mean"),
        ndvi_anomaly=ndvi_data.get("anomaly", False),
        soil_ph=soil_data.get("ph"),
        soil_nitrogen=soil_data.get("nitrogen"),
        soil_moisture=soil_data.get("moisture"),
        temp_c=weather_data.get("temp_c"),
        rainfall_mm=weather_data.get("rainfall_mm"),
        forest_loss=forest_data.get("deforestation_risk")
    )
    
    # Build response
    response = {
        "sector": location.get("display_name", place or f"Location ({lat}, {lon})"),
        "radius_km": radius_km,
        "coordinates": {
            "lat": location["lat"],
            "lon": location["lon"]
        },
        "bbox": {
            "min_lat": bbox_data["min_lat"],
            "max_lat": bbox_data["max_lat"],
            "min_lon": bbox_data["min_lon"],
            "max_lon": bbox_data["max_lon"],
            "bbox_list": bbox_list
        },
        "ndvi": {
            "mean": ndvi_data.get("mean", 0),
            "min": ndvi_data.get("min"),
            "max": ndvi_data.get("max"),
            "std": ndvi_data.get("std"),
            "anomaly": ndvi_data.get("anomaly", False),
            "valid_pixels": ndvi_data.get("valid_pixels"),
            "source": ndvi_data.get("source", "unknown")
        },
        "soil": {
            "ph": soil_data.get("ph", 0.5),
            "nitrogen": soil_data.get("nitrogen", 0.3),
            "moisture": soil_data.get("moisture", 0.4),
            "raw_values": soil_data.get("raw_values"),
            "source": soil_data.get("source", "unknown")
        },
        "weather": {
            "temp_c": weather_data.get("temp_c", 28),
            "rainfall_mm": weather_data.get("rainfall_mm", 0),
            "humidity": weather_data.get("humidity", 50),
            "description": weather_data.get("description"),
            "wind_speed_ms": weather_data.get("wind_speed_ms"),
            "cloud_cover_pct": weather_data.get("cloud_cover_pct"),
            "source": weather_data.get("source", "unknown")
        },
        "forest_monitoring": {
            "tree_cover_loss_ha": forest_data.get("tree_cover_loss_ha", 0),
            "alerts_count": forest_data.get("alerts_count", 0),
            "deforestation_risk": forest_data.get("deforestation_risk", 0),
            "estimated": forest_data.get("estimated"),
            "source": forest_data.get("source", "unknown")
        },
        "climate_baseline": {
            "climate_zone": climate_data.get("climate_zone", "unknown"),
            "avg_temp_c": climate_data.get("avg_temp_c", 26),
            "annual_rainfall_mm": climate_data.get("annual_rainfall_mm", 1100),
            "expected_monthly_rainfall_mm": climate_data.get("expected_monthly_rainfall_mm", 90),
            "source": climate_data.get("source", "unknown")
        },
        "drought_risk": health_result["drought_risk"],
        "mortality_risk": health_result["mortality_risk"],
        "area_health_score": health_result["area_health_score"],
        "health_status": health_result["health_status"],
        "score_components": health_result["score_components"],
        "generated_at": datetime.utcnow().isoformat() + "Z"
    }
    
    print(f"✅ [RESPONSE SENT] health_score={response['area_health_score']}, sector={response['sector']}", flush=True)
    return response


@app.get("/api/health")
async def health_check():
    """Service health check."""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
