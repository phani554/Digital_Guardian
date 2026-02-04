"""
Soil Data Service - SoilGrids API integration.

Fetches soil properties from ISRIC SoilGrids v2.0:
- pH (phh2o)
- Nitrogen content
- Soil Organic Carbon (moisture proxy)

API: https://rest.isric.org/soilgrids/v2.0/properties/query
"""
import httpx
from typing import Dict, List, Optional

from ..utils.normalization import clamp

BASE_URL = "https://rest.isric.org/soilgrids/v2.0/properties/query"

# Fallback values (normalized 0-1)
FALLBACK = {
    "ph": 0.5,
    "nitrogen": 0.3,
    "moisture": 0.4,
    "source": "fallback"
}


def _extract_property_value(data: Dict, prop_name: str) -> Optional[float]:
    """Extract mean value for a property from SoilGrids response."""
    layers = data.get("properties", {}).get("layers", [])
    
    for layer in layers:
        if layer.get("name") == prop_name:
            depths = layer.get("depths", [])
            if depths:
                values = depths[0].get("values", {})
                if "mean" in values and values["mean"] is not None:
                    return float(values["mean"])
    return None


async def fetch_soil(bbox: List[float]) -> Dict:
    """
    Fetch soil data from SoilGrids API for bbox center.
    
    Args:
        bbox: [minLon, minLat, maxLon, maxLat]
        
    Returns:
        Dict with normalized soil properties (0-1 scale)
    """
    # Calculate bbox center
    min_lon, min_lat, max_lon, max_lat = bbox
    lat = (min_lat + max_lat) / 2
    lon = (min_lon + max_lon) / 2
    
    params = {
        "lat": lat,
        "lon": lon,
        "property": ["phh2o", "nitrogen", "soc"],
        "depth": "0-5cm"
    }
    
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(BASE_URL, params=params)
            
            if response.status_code != 200:
                print(f"SoilGrids error: {response.status_code}")
                return FALLBACK
            
            data = response.json()
            
            # Extract raw values
            raw_ph = _extract_property_value(data, "phh2o")
            raw_nitrogen = _extract_property_value(data, "nitrogen")
            raw_soc = _extract_property_value(data, "soc")
            
            # Normalize values to 0-1 scale
            
            # pH: SoilGrids returns pH*10, range typically 30-90 (pH 3-9)
            # Optimal soil pH for vegetation: 6-7 (normalized: 0.5-0.67)
            if raw_ph is not None:
                ph_actual = raw_ph / 10.0
                ph_norm = clamp((ph_actual - 3.0) / 7.0)
            else:
                ph_norm = FALLBACK["ph"]
            
            # Nitrogen: cg/kg, typical range 0-5000
            # Higher nitrogen = better for vegetation
            if raw_nitrogen is not None:
                nitrogen_norm = clamp(raw_nitrogen / 5000.0)
            else:
                nitrogen_norm = FALLBACK["nitrogen"]
            
            # SOC (Soil Organic Carbon): used as moisture retention proxy
            # cg/kg, typical range 0-100 for productive soils
            if raw_soc is not None:
                moisture_norm = clamp(raw_soc / 100.0)
            else:
                moisture_norm = FALLBACK["moisture"]
            
            return {
                "ph": round(ph_norm, 4),
                "nitrogen": round(nitrogen_norm, 4),
                "moisture": round(moisture_norm, 4),
                "raw_values": {
                    "ph": raw_ph,
                    "nitrogen": raw_nitrogen,
                    "soc": raw_soc
                },
                "source": "soilgrids-v2"
            }
            
    except Exception as e:
        print(f"SoilGrids error: {e}")
        return FALLBACK
