# Digital Guardian 🌳

**Adaptive Reforestation Monitoring + Early Warning System**

Environmental monitoring API that analyzes vegetation health, soil quality, weather conditions, and computes an **Area Health Score (0-100)** using real satellite and environmental data.

---

## 🚀 Quick Start

### Backend (FastAPI)

```bash
cd fastapi-backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt

# Set API keys in .env file
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

**Test:** `http://127.0.0.1:8001/api/analyze-area?place=Aarey%20Colony`

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

**Open:** `http://localhost:3000`

---

## 📊 Data Sources & Extracted Values

| Data Type             | Source                  | API Endpoint                                     | Values Extracted                      |
| --------------------- | ----------------------- | ------------------------------------------------ | ------------------------------------- |
| **Vegetation (NDVI)** | Sentinel-2 L2A          | `services.sentinel-hub.com/api/v1/process`       | NDVI mean, min, max, std              |
| **Soil Properties**   | ISRIC SoilGrids v2.0    | `rest.isric.org/soilgrids/v2.0/properties/query` | pH, Nitrogen, Soil Organic Carbon     |
| **Weather**           | OpenWeatherMap          | `api.openweathermap.org/data/2.5/weather`        | Temperature, Rainfall, Humidity       |
| **Forest Alerts**     | Global Forest Watch     | `data-api.globalforestwatch.org`                 | Tree cover loss, Deforestation alerts |
| **Climate Baseline**  | WorldClim (estimated)   | Regional lookup                                  | Historical avg temp & rainfall        |
| **Geocoding**         | OpenStreetMap Nominatim | `nominatim.openstreetmap.org/search`             | Lat/Lon from place names              |

---

## 🛰️ Detailed Data Extraction

### 1. NDVI (Vegetation Health) — Sentinel Hub

**Source:** ESA Sentinel-2 L2A satellite imagery  
**API:** `https://services.sentinel-hub.com/api/v1/process`  
**Authentication:** OAuth2 (client credentials)

**How it works:**

```
NDVI = (NIR - RED) / (NIR + RED)
     = (B08 - B04) / (B08 + B04)
```

**Evalscript with cloud masking:**

- Uses SCL (Scene Classification Layer) to mask clouds
- Excludes: cloud shadow (3), cloud medium (8), cloud high (9), cirrus (10)
- Returns FLOAT32 GeoTIFF, parsed with rasterio

**Output:**
| Field | Description |
|-------|-------------|
| `mean` | Average NDVI over bbox (0 to 1) |
| `min/max` | NDVI range |
| `std` | Standard deviation |
| `anomaly` | `true` if mean < 0.3 |
| `valid_pixels` | Pixels after cloud masking |

**NDVI Interpretation:**

- `-1 to 0`: Water, snow, clouds
- `0 to 0.2`: Bare soil, rock, urban
- `0.2 to 0.4`: Sparse vegetation
- `0.4 to 0.6`: Moderate vegetation
- `0.6 to 1.0`: Dense healthy vegetation

---

### 2. Soil Properties — SoilGrids

**Source:** ISRIC World Soil Information  
**API:** `https://rest.isric.org/soilgrids/v2.0/properties/query`  
**Authentication:** None required

**Extracted Properties (depth 0-5cm):**

| Property                    | Raw Unit | Normalization                      |
| --------------------------- | -------- | ---------------------------------- |
| `phh2o`                     | pH × 10  | `(pH/10 - 3) / 7` → 0-1            |
| `nitrogen`                  | cg/kg    | `nitrogen / 5000` → 0-1            |
| `soc` (Soil Organic Carbon) | cg/kg    | `soc / 100` → 0-1 (moisture proxy) |

**Fallback values** (if API unavailable): pH=0.5, N=0.3, moisture=0.4

---

### 3. Weather — OpenWeatherMap

**Source:** OpenWeatherMap Current Weather  
**API:** `https://api.openweathermap.org/data/2.5/weather`  
**Authentication:** API Key required

**Extracted Values:**

| Field             | Unit | Source Path              |
| ----------------- | ---- | ------------------------ |
| `temp_c`          | °C   | `main.temp`              |
| `rainfall_mm`     | mm   | `rain.1h` or `rain.3h`   |
| `humidity`        | %    | `main.humidity`          |
| `wind_speed_ms`   | m/s  | `wind.speed`             |
| `cloud_cover_pct` | %    | `clouds.all`             |
| `description`     | text | `weather[0].description` |

---

### 4. Forest Monitoring — Global Forest Watch

**Source:** Global Forest Watch GLAD Alerts  
**API:** `https://data-api.globalforestwatch.org/dataset/gfw_integrated_alerts/latest/query`  
**Authentication:** API Key (optional)

**Extracted/Estimated Values:**

| Field                | Description                    |
| -------------------- | ------------------------------ |
| `tree_cover_loss_ha` | Hectares of forest loss        |
| `alerts_count`       | Number of deforestation alerts |
| `deforestation_risk` | Risk score 0-1                 |

_Note: Falls back to regional estimates when API unavailable_

---

### 5. Climate Baseline — WorldClim Estimates

**Source:** Regional climate zone lookup (India-specific)  
**Based on:** WorldClim historical data patterns

**Climate Zones:**
| Zone | Avg Temp | Annual Rainfall |
|------|----------|-----------------|
| Tropical Wet | 27°C | 2500mm |
| Tropical Dry | 28.5°C | 800mm |
| Subtropical | 25°C | 1200mm |
| Western Coast | 27°C | 3000mm |

---

## 📈 Calculated Values & Formulas

### Area Health Score (0-100)

```python
HealthScore = 100 × (
    0.35 × NDVI_score +
    0.25 × Soil_score +
    0.20 × Water_score +
    0.10 × Temp_score -
    0.10 × Risk_penalty
)
```

### Component Calculations

| Component        | Formula                                 | Range |
| ---------------- | --------------------------------------- | ----- |
| **NDVI Score**   | `clamp((NDVI_mean - 0.2) / 0.6)`        | 0-1   |
| **Soil Score**   | `0.4×pH + 0.3×nitrogen + 0.3×moisture`  | 0-1   |
| **Water Score**  | `clamp(rainfall_mm / 50)`               | 0-1   |
| **Temp Score**   | `1 - clamp((temp_c - 25) / 15)`         | 0-1   |
| **Risk Penalty** | `0.5×drought_risk + 0.5×mortality_risk` | 0-1   |

### Drought Risk Calculation

```python
drought_risk = clamp(
    0.40 × temp_risk +      # Higher temp = higher risk
    0.35 × rain_risk +      # Lower rainfall = higher risk
    0.25 × moisture_risk    # Lower soil moisture = higher risk
)

Where:
  temp_risk = clamp((temp_c - 20) / 25)
  rain_risk = 1 - clamp(rainfall_mm / 30)
  moisture_risk = 1 - soil_moisture
```

### Mortality Risk Calculation

```python
mortality_risk = clamp(
    0.4 × anomaly_factor +   # 0.4 if NDVI anomaly, else 0
    0.4 × drought_risk +     # Drought contribution
    0.2 × forest_loss        # Deforestation contribution
)
```

### Health Status Classification

| Score Range | Status      |
| ----------- | ----------- |
| 0-25        | 🔴 Critical |
| 25-50       | 🟠 Poor     |
| 50-75       | 🟡 Moderate |
| 75-100      | 🟢 Healthy  |

---

## 🔌 API Endpoints

### Analyze Area

```
GET /api/analyze-area?lat=19.15&lon=72.87
GET /api/analyze-area?place=Aarey%20Colony
GET /api/analyze-area?place=Mumbai&radius_km=5
```

**Parameters:**

- `lat`, `lon`: Direct coordinates
- `place`: Location name (geocoded)
- `radius_km`: Analysis radius (default: 20km)

### Response Example

```json
{
  "sector": "Aarey Colony, Mumbai",
  "radius_km": 20,
  "coordinates": { "lat": 19.15, "lon": 72.87 },
  "ndvi": { "mean": 0.45, "anomaly": false },
  "soil": { "ph": 0.5, "nitrogen": 0.3, "moisture": 0.4 },
  "weather": { "temp_c": 32, "rainfall_mm": 0, "humidity": 65 },
  "forest_monitoring": { "tree_cover_loss_ha": 12, "alerts_count": 8 },
  "drought_risk": 0.55,
  "mortality_risk": 0.22,
  "area_health_score": 45.5,
  "health_status": "Poor"
}
```

---

## 📁 Project Structure

```
Digital_Guardian/
├── fastapi-backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app & endpoints
│   │   ├── services/
│   │   │   ├── ndvi_service.py      # Sentinel-2 NDVI
│   │   │   ├── soil_service.py      # SoilGrids
│   │   │   ├── weather_service.py   # OpenWeather
│   │   │   ├── forest_service.py    # Global Forest Watch
│   │   │   ├── climate_service.py   # WorldClim baseline
│   │   │   ├── geocode_service.py   # Nominatim
│   │   │   └── india_specific.py    # FSI/WRIS/Bhuvan placeholders
│   │   ├── utils/
│   │   │   ├── health_score.py      # Score calculations
│   │   │   ├── bbox.py              # Bounding box math
│   │   │   └── normalization.py     # Value normalization
│   │   └── models/
│   │       └── response_schema.py   # Pydantic models
│   ├── requirements.txt
│   ├── .env.example
│   └── README.md
├── data/
│   └── sectors.json
└── LICENSE
```

---

## 🔑 Required API Keys

| Service             | Environment Variable                                 | Get Key From                                                |
| ------------------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| Sentinel Hub        | `SENTINELHUB_CLIENT_ID`, `SENTINELHUB_CLIENT_SECRET` | [sentinel-hub.com](https://www.sentinel-hub.com/)           |
| OpenWeather         | `OPENWEATHER_API_KEY`                                | [openweathermap.org](https://openweathermap.org/api)        |
| Global Forest Watch | `GFW_API_KEY` (optional)                             | [globalforestwatch.org](https://www.globalforestwatch.org/) |

---

## 📝 License

MIT License - See LICENSE file
