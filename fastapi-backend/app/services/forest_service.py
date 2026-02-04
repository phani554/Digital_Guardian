"""
Forest Monitoring Service - Global Forest Watch integration.

Provides:
- Tree cover loss alerts
- Deforestation risk indicators

Note: GFW API requires registration for full access.
This module includes both API integration and fallback mode.
"""
import os
import httpx
from typing import Dict, List, Optional

# Global Forest Watch API endpoints
GFW_ALERTS_URL = "https://data-api.globalforestwatch.org/dataset/gfw_integrated_alerts/latest/query"

# Fallback values
FALLBACK = {
    "tree_cover_loss_ha": 0.0,
    "alerts_count": 0,
    "deforestation_risk": 0.1,
    "source": "fallback"
}


async def fetch_forest_data(bbox: List[float]) -> Dict:
    """
    Fetch forest monitoring data from Global Forest Watch.
    
    Args:
        bbox: [minLon, minLat, maxLon, maxLat]
        
    Returns:
        Dict with forest monitoring indicators
    """
    gfw_api_key = os.getenv("GFW_API_KEY")
    
    # GFW API requires authentication for most endpoints
    # Using simplified approach with public data when available
    
    if not gfw_api_key:
        # Return estimated values based on region type
        # In production, this would integrate with actual GFW data
        return await estimate_forest_metrics(bbox)
    
    try:
        min_lon, min_lat, max_lon, max_lat = bbox
        
        # GFW query for deforestation alerts
        headers = {
            "x-api-key": gfw_api_key,
            "Content-Type": "application/json"
        }
        
        # Query parameters for alerts in bbox
        params = {
            "sql": f"""
                SELECT COUNT(*) as alert_count, 
                       SUM(umd_glad_landsat_alerts__ha) as loss_ha
                FROM results 
                WHERE umd_glad_landsat_alerts__date >= '2024-01-01'
                AND ST_Intersects(ST_SetSRID(ST_MakeBox2D(
                    ST_Point({min_lon}, {min_lat}),
                    ST_Point({max_lon}, {max_lat})
                ), 4326), geom)
            """
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(GFW_ALERTS_URL, headers=headers, params=params)
            
            if response.status_code != 200:
                print(f"GFW API error: {response.status_code}")
                return await estimate_forest_metrics(bbox)
            
            data = response.json()
            results = data.get("data", [])
            
            if results:
                row = results[0]
                alerts_count = row.get("alert_count", 0)
                loss_ha = row.get("loss_ha", 0.0)
                
                # Calculate risk based on loss
                # Risk increases with more alerts and loss area
                risk = min(1.0, (alerts_count / 100) + (loss_ha / 1000))
                
                return {
                    "tree_cover_loss_ha": round(loss_ha, 2),
                    "alerts_count": alerts_count,
                    "deforestation_risk": round(risk, 4),
                    "source": "global-forest-watch"
                }
            
            return await estimate_forest_metrics(bbox)
            
    except Exception as e:
        print(f"GFW fetch error: {e}")
        return await estimate_forest_metrics(bbox)


async def estimate_forest_metrics(bbox: List[float]) -> Dict:
    """
    Estimate forest metrics when GFW API is unavailable.
    
    Uses bbox size and location to provide reasonable estimates.
    For hackathon demo purposes.
    """
    min_lon, min_lat, max_lon, max_lat = bbox
    
    # Rough estimate based on region
    # India has varying deforestation rates by region
    
    # Calculate bbox area (rough approximation in sq km)
    lat_diff = max_lat - min_lat
    lon_diff = max_lon - min_lon
    area_km2 = lat_diff * 111 * lon_diff * 111 * 0.85  # Approximate
    
    # Estimate alerts based on area (more area = potentially more alerts)
    estimated_alerts = int(area_km2 * 0.05)  # 0.05 alerts per sq km
    estimated_loss = area_km2 * 0.001  # 0.1% loss rate
    
    # Risk factor
    risk = min(0.3, (estimated_alerts / 100) + (estimated_loss / 1000))
    
    return {
        "tree_cover_loss_ha": round(estimated_loss, 2),
        "alerts_count": estimated_alerts,
        "deforestation_risk": round(risk, 4),
        "estimated": True,
        "source": "estimated"
    }
