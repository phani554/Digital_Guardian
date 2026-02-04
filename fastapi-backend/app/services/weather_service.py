"""
Weather Service - OpenWeatherMap API integration.

Fetches current weather data:
- Temperature (°C)
- Rainfall (mm)
- Humidity (%)
"""
import os
import httpx
from typing import Dict, List, Optional

OPENWEATHER_URL = "https://api.openweathermap.org/data/2.5/weather"

# Fallback values
FALLBACK = {
    "temp_c": 28.0,
    "rainfall_mm": 5.0,
    "humidity": 60.0,
    "description": "unknown",
    "source": "fallback"
}


async def fetch_weather(bbox: List[float]) -> Dict:
    """
    Fetch current weather from OpenWeatherMap for bbox center.
    
    Args:
        bbox: [minLon, minLat, maxLon, maxLat]
        
    Returns:
        Dict with weather data
    """
    api_key = os.getenv("OPENWEATHER_API_KEY")
    
    if not api_key or api_key == "your-openweather-key":
        print("OpenWeather API key not configured")
        return FALLBACK
    
    # Calculate bbox center
    min_lon, min_lat, max_lon, max_lat = bbox
    lat = (min_lat + max_lat) / 2
    lon = (min_lon + max_lon) / 2
    
    params = {
        "lat": lat,
        "lon": lon,
        "appid": api_key,
        "units": "metric"
    }
    
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(OPENWEATHER_URL, params=params)
            
            if response.status_code != 200:
                print(f"OpenWeather error: {response.text}")
                return FALLBACK
            
            data = response.json()
            
            # Extract temperature
            temp_c = data.get("main", {}).get("temp")
            
            # Extract humidity
            humidity = data.get("main", {}).get("humidity")
            
            # Extract rainfall (1h or 3h)
            rain_data = data.get("rain", {})
            rainfall_mm = rain_data.get("1h") or rain_data.get("3h") or 0.0
            
            # Weather description
            weather_list = data.get("weather", [])
            description = weather_list[0].get("description", "unknown") if weather_list else "unknown"
            
            # Additional data
            wind_speed = data.get("wind", {}).get("speed", 0)
            clouds = data.get("clouds", {}).get("all", 0)
            
            return {
                "temp_c": round(temp_c, 2) if temp_c else FALLBACK["temp_c"],
                "rainfall_mm": round(rainfall_mm, 2),
                "humidity": round(humidity, 1) if humidity else FALLBACK["humidity"],
                "description": description,
                "wind_speed_ms": round(wind_speed, 2),
                "cloud_cover_pct": clouds,
                "source": "openweathermap"
            }
            
    except Exception as e:
        print(f"Weather fetch error: {e}")
        return FALLBACK
