# Digital Guardian - FastAPI Backend

Environmental Monitoring + Restoration Intelligence API

## Features

- **NDVI Analysis** - Sentinel-2 satellite vegetation health monitoring
- **Soil Intelligence** - SoilGrids pH, nitrogen, moisture data
- **Weather Integration** - OpenWeatherMap current conditions
- **Forest Monitoring** - Global Forest Watch deforestation alerts
- **Climate Baseline** - WorldClim historical averages
- **Area Health Score** - Ecological weighted 0-100 scoring

## Setup

1. Create virtual environment:

```bash
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Configure environment:

```bash
copy .env.example .env
# Edit .env with your API keys
```

## Required API Keys

| Service             | Variable                                             | Get Key                            |
| ------------------- | ---------------------------------------------------- | ---------------------------------- |
| Sentinel Hub        | `SENTINELHUB_CLIENT_ID`, `SENTINELHUB_CLIENT_SECRET` | https://www.sentinel-hub.com/      |
| OpenWeather         | `OPENWEATHER_API_KEY`                                | https://openweathermap.org/api     |
| Global Forest Watch | `GFW_API_KEY` (optional)                             | https://www.globalforestwatch.org/ |

## Run Server

```bash
uvicorn app.main:app --reload --port 8000
```

## API Endpoints

### Analyze Area

```
GET /api/analyze-area?lat=19.15&lon=72.86
GET /api/analyze-area?place=Aarey%20Colony
GET /api/analyze-area?place=Mumbai&radius_km=30
```

### Example Response

```json
{
  "sector": "Aarey Colony, Mumbai",
  "radius_km": 20,
  "coordinates": { "lat": 19.1534, "lon": 72.8627 },
  "ndvi": {
    "mean": 0.45,
    "anomaly": false,
    "source": "sentinel-2-l2a"
  },
  "soil": {
    "ph": 0.52,
    "nitrogen": 0.35,
    "moisture": 0.42
  },
  "weather": {
    "temp_c": 32.5,
    "rainfall_mm": 2.5,
    "humidity": 65
  },
  "forest_monitoring": {
    "tree_cover_loss_ha": 12.5,
    "alerts_count": 8,
    "deforestation_risk": 0.15
  },
  "drought_risk": 0.35,
  "mortality_risk": 0.22,
  "area_health_score": 62.5,
  "health_status": "Moderate"
}
```

## Health Score Formula

```
HealthScore = 100 * (
  0.35 * NDVI_score +
  0.25 * Soil_score +
  0.20 * Water_score +
  0.10 * Temp_score -
  0.10 * Risk_penalty
)
```

### Score Components

- **NDVI_score** = clamp((NDVI - 0.2) / 0.6)
- **Soil_score** = 0.4*pH + 0.3*nitrogen + 0.3\*moisture
- **Water_score** = clamp(rainfall_mm / 50)
- **Temp_score** = 1 - clamp((temp_c - 25) / 15)
- **Risk_penalty** = 0.5*drought_risk + 0.5*mortality_risk

### Health Classification

| Score  | Status   |
| ------ | -------- |
| 0-25   | Critical |
| 25-50  | Poor     |
| 50-75  | Moderate |
| 75-100 | Healthy  |

## Project Structure

```
fastapi-backend/
├── app/
│   ├── main.py              # FastAPI application
│   ├── models/
│   │   └── response_schema.py
│   ├── services/
│   │   ├── geocode_service.py
│   │   ├── ndvi_service.py
│   │   ├── soil_service.py
│   │   ├── weather_service.py
│   │   ├── forest_service.py
│   │   ├── climate_service.py
│   │   └── india_specific.py
│   └── utils/
│       ├── bbox.py
│       ├── health_score.py
│       └── normalization.py
├── requirements.txt
├── .env.example
└── README.md
```

## Test Commands

```powershell
# By coordinates
Invoke-WebRequest -Uri 'http://localhost:8000/api/analyze-area?lat=19.15&lon=72.86' -UseBasicParsing

# By place name
Invoke-WebRequest -Uri 'http://localhost:8000/api/analyze-area?place=Aarey%20Colony' -UseBasicParsing

# With custom radius
Invoke-WebRequest -Uri 'http://localhost:8000/api/analyze-area?place=Mumbai&radius_km=30' -UseBasicParsing
```

## NDVI Debugging Notes

If NDVI returns incorrect values (near 0 or negative):

1. **Band Mapping Issue**: Sentinel-2 uses B04 (RED) and B08 (NIR)

   - NDVI = (B08 - B04) / (B08 + B04)
   - Swapped bands give wrong results

2. **Cloud Contamination**: Clouds return low reflectance

   - Use SCL (Scene Classification Layer) for masking
   - Exclude values: 3 (shadow), 8-10 (clouds)

3. **Scaling Issues**: Raw DN values vs reflectance

   - L2A products are atmospherically corrected
   - Values are surface reflectance scaled by 10000

4. **Bbox Too Large**: Resolution limits
   - Max 1500m/pixel for Sentinel-2
   - Use reasonable output dimensions (256x256)
