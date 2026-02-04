"""
Climate Baseline Service - WorldClim / Historical data integration.

Provides:
- Long-term temperature averages
- Annual rainfall patterns
- Climate baseline comparison

Note: WorldClim data is typically distributed as raster files.
This module provides integration patterns and fallback values.
"""
from typing import Dict, List, Optional

# Regional climate baselines for India (approximate)
# Based on India Meteorological Department data
INDIA_CLIMATE_ZONES = {
    "tropical_wet": {
        "avg_temp_c": 27.0,
        "annual_rainfall_mm": 2500,
        "lat_range": (8, 15),
        "lon_range": (72, 80)
    },
    "tropical_dry": {
        "avg_temp_c": 28.5,
        "annual_rainfall_mm": 800,
        "lat_range": (15, 23),
        "lon_range": (70, 78)
    },
    "subtropical": {
        "avg_temp_c": 25.0,
        "annual_rainfall_mm": 1200,
        "lat_range": (23, 30),
        "lon_range": (75, 90)
    },
    "western_coast": {
        "avg_temp_c": 27.0,
        "annual_rainfall_mm": 3000,
        "lat_range": (10, 20),
        "lon_range": (72, 76)
    },
    "default": {
        "avg_temp_c": 26.0,
        "annual_rainfall_mm": 1100,
        "lat_range": (0, 90),
        "lon_range": (0, 180)
    }
}


def get_climate_zone(lat: float, lon: float) -> str:
    """Determine climate zone based on coordinates."""
    for zone_name, zone_data in INDIA_CLIMATE_ZONES.items():
        if zone_name == "default":
            continue
        lat_min, lat_max = zone_data["lat_range"]
        lon_min, lon_max = zone_data["lon_range"]
        
        if lat_min <= lat <= lat_max and lon_min <= lon <= lon_max:
            return zone_name
    
    return "default"


async def fetch_climate_baseline(bbox: List[float]) -> Dict:
    """
    Get climate baseline data for a region.
    
    In production, this would:
    1. Query WorldClim raster data
    2. Extract values for the bbox
    3. Return historical averages
    
    For hackathon, returns regional estimates.
    
    Args:
        bbox: [minLon, minLat, maxLon, maxLat]
        
    Returns:
        Dict with climate baseline data
    """
    min_lon, min_lat, max_lon, max_lat = bbox
    lat = (min_lat + max_lat) / 2
    lon = (min_lon + max_lon) / 2
    
    zone = get_climate_zone(lat, lon)
    zone_data = INDIA_CLIMATE_ZONES[zone]
    
    # Monthly average rainfall (simplified seasonal pattern)
    # Monsoon months (Jun-Sep) have higher rainfall
    import datetime
    current_month = datetime.datetime.now().month
    
    # Seasonal multiplier
    if 6 <= current_month <= 9:
        seasonal_multiplier = 1.8  # Monsoon
    elif current_month in [10, 11]:
        seasonal_multiplier = 0.6  # Post-monsoon
    elif current_month in [12, 1, 2]:
        seasonal_multiplier = 0.3  # Winter
    else:
        seasonal_multiplier = 0.5  # Summer
    
    monthly_rainfall = (zone_data["annual_rainfall_mm"] / 12) * seasonal_multiplier
    
    return {
        "climate_zone": zone,
        "avg_temp_c": zone_data["avg_temp_c"],
        "annual_rainfall_mm": zone_data["annual_rainfall_mm"],
        "expected_monthly_rainfall_mm": round(monthly_rainfall, 1),
        "seasonal_multiplier": seasonal_multiplier,
        "source": "worldclim-estimate"
    }


async def compare_with_baseline(
    current_temp: Optional[float],
    current_rainfall: Optional[float],
    baseline: Dict
) -> Dict:
    """
    Compare current conditions with climate baseline.
    
    Returns anomaly indicators.
    """
    temp_anomaly = None
    rainfall_anomaly = None
    
    if current_temp is not None:
        temp_diff = current_temp - baseline["avg_temp_c"]
        temp_anomaly = {
            "difference_c": round(temp_diff, 2),
            "status": "above_normal" if temp_diff > 2 else ("below_normal" if temp_diff < -2 else "normal")
        }
    
    expected_rain = baseline["expected_monthly_rainfall_mm"]
    if current_rainfall is not None and expected_rain > 0:
        rainfall_ratio = current_rainfall / expected_rain
        rainfall_anomaly = {
            "ratio": round(rainfall_ratio, 2),
            "status": "above_normal" if rainfall_ratio > 1.5 else ("deficit" if rainfall_ratio < 0.5 else "normal")
        }
    
    return {
        "temperature": temp_anomaly,
        "rainfall": rainfall_anomaly
    }
