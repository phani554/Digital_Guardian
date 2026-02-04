"""
Bounding box utilities for geospatial calculations.
"""
from typing import Dict, List, Tuple


def calculate_bbox(lat: float, lon: float, radius_km: float = 20.0) -> Dict:
    """
    Calculate bounding box for a given center point and radius.
    
    Uses approximation: 1 degree ≈ 111 km at equator
    For latitude, this is fairly constant.
    For longitude, we adjust based on latitude.
    
    Args:
        lat: Center latitude
        lon: Center longitude  
        radius_km: Radius in kilometers (default 20 km)
    
    Returns:
        Dictionary with bbox coordinates and list format
    """
    import math
    
    # Degrees per km
    lat_delta = radius_km / 111.0
    
    # Longitude degrees vary with latitude
    lon_delta = radius_km / (111.0 * math.cos(math.radians(lat)))
    
    min_lat = lat - lat_delta
    max_lat = lat + lat_delta
    min_lon = lon - lon_delta
    max_lon = lon + lon_delta
    
    return {
        "min_lat": round(min_lat, 6),
        "max_lat": round(max_lat, 6),
        "min_lon": round(min_lon, 6),
        "max_lon": round(max_lon, 6),
        "bbox_list": [min_lon, min_lat, max_lon, max_lat],  # [minLon, minLat, maxLon, maxLat]
        "center": {"lat": lat, "lon": lon},
        "radius_km": radius_km
    }


def bbox_to_list(bbox: Dict) -> List[float]:
    """Convert bbox dict to list format [minLon, minLat, maxLon, maxLat]"""
    return bbox.get("bbox_list", [
        bbox["min_lon"], bbox["min_lat"], bbox["max_lon"], bbox["max_lat"]
    ])


def get_bbox_center(bbox_list: List[float]) -> Tuple[float, float]:
    """Get center point from bbox list [minLon, minLat, maxLon, maxLat]"""
    min_lon, min_lat, max_lon, max_lat = bbox_list
    return (min_lat + max_lat) / 2, (min_lon + max_lon) / 2
