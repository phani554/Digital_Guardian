"""
Geocoding service using OpenStreetMap Nominatim API.
Converts place names to coordinates.
"""
import httpx
from typing import Dict, Optional, Tuple


NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "DigitalGuardian/1.0 (environmental-monitoring)"


async def geocode_place(place_name: str) -> Optional[Dict]:
    """
    Convert place name to coordinates using Nominatim.
    
    Args:
        place_name: Name of place to geocode
        
    Returns:
        Dict with lat, lon, display_name or None if not found
    """
    params = {
        "q": place_name,
        "format": "json",
        "limit": 1,
        "addressdetails": 1
    }
    
    headers = {"User-Agent": USER_AGENT}
    
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(NOMINATIM_URL, params=params, headers=headers)
            
            if response.status_code != 200:
                return None
            
            data = response.json()
            
            if not data:
                return None
            
            result = data[0]
            return {
                "lat": float(result["lat"]),
                "lon": float(result["lon"]),
                "display_name": result.get("display_name", place_name),
                "place_type": result.get("type", "unknown")
            }
    except Exception as e:
        print(f"Geocoding error: {e}")
        return None


async def get_coordinates(lat: Optional[float], lon: Optional[float], place: Optional[str]) -> Optional[Dict]:
    """
    Get coordinates from either direct input or place name.
    
    Args:
        lat: Direct latitude (optional)
        lon: Direct longitude (optional)
        place: Place name to geocode (optional)
        
    Returns:
        Dict with coordinates or None
    """
    if lat is not None and lon is not None:
        return {
            "lat": lat,
            "lon": lon,
            "display_name": f"Location ({lat:.4f}, {lon:.4f})",
            "place_type": "coordinates"
        }
    
    if place:
        return await geocode_place(place)
    
    return None
