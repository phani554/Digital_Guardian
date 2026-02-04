"""
Area Health Score calculation using proven ecological weighted formula.

Formula:
HealthScore = 100 * (
    0.35 * NDVI_score +
    0.25 * Soil_score +
    0.20 * Water_score +
    0.10 * Temp_score -
    0.10 * Risk_penalty
)

Classification:
0–25   = Critical
25–50  = Poor
50–75  = Moderate
75–100 = Healthy
"""
from typing import Dict, Optional
from .normalization import clamp


def compute_ndvi_score(ndvi_mean: Optional[float]) -> float:
    """
    Compute NDVI score normalized to 0-1.
    NDVI_score = clamp((NDVI - 0.2) / 0.6)
    
    Healthy vegetation: NDVI > 0.5 → score > 0.5
    Sparse vegetation: NDVI 0.2-0.4 → score 0-0.33
    Barren/water: NDVI < 0.2 → score 0
    """
    if ndvi_mean is None:
        return 0.5  # Neutral fallback
    return clamp((ndvi_mean - 0.2) / 0.6)


def compute_soil_score(ph: Optional[float], nitrogen: Optional[float], moisture: Optional[float]) -> float:
    """
    Compute soil quality score.
    Soil_score = 0.4*pH + 0.3*nitrogen + 0.3*moisture
    
    All inputs should be normalized to 0-1.
    """
    ph_val = ph if ph is not None else 0.5
    n_val = nitrogen if nitrogen is not None else 0.3
    m_val = moisture if moisture is not None else 0.4
    
    return 0.4 * ph_val + 0.3 * n_val + 0.3 * m_val


def compute_water_score(rainfall_mm: Optional[float]) -> float:
    """
    Compute water availability score based on rainfall.
    Water_score = clamp(rainfall_mm / 50)
    
    50mm rainfall = score 1.0 (optimal)
    """
    if rainfall_mm is None:
        return 0.3  # Conservative fallback
    return clamp(rainfall_mm / 50.0)


def compute_temp_score(temp_c: Optional[float]) -> float:
    """
    Compute temperature favorability score.
    Temp_score = 1 - clamp((temp_c - 25) / 15)
    
    25°C = optimal (score 1.0)
    40°C = poor (score 0.0)
    """
    if temp_c is None:
        return 0.5  # Neutral fallback
    return 1.0 - clamp((temp_c - 25.0) / 15.0)


def compute_risk_penalty(drought_risk: float, mortality_risk: float) -> float:
    """
    Compute combined risk penalty.
    Risk_penalty = 0.5*drought_risk + 0.5*mortality_risk
    """
    return 0.5 * drought_risk + 0.5 * mortality_risk


def compute_drought_risk(
    temp_c: Optional[float],
    rainfall_mm: Optional[float],
    soil_moisture: Optional[float]
) -> float:
    """
    Compute drought risk based on weather and soil conditions.
    
    High temp + low rainfall + low moisture = high drought risk
    """
    # Temperature component: higher temp = higher risk
    temp_risk = clamp((temp_c - 20.0) / 25.0) if temp_c else 0.3
    
    # Rainfall component: lower rainfall = higher risk
    rain_risk = 1.0 - clamp((rainfall_mm or 0) / 30.0)
    
    # Moisture component: lower moisture = higher risk
    moisture_risk = 1.0 - (soil_moisture if soil_moisture is not None else 0.4)
    
    # Weighted combination
    return clamp(0.4 * temp_risk + 0.35 * rain_risk + 0.25 * moisture_risk)


def compute_mortality_risk(
    ndvi_anomaly: bool,
    drought_risk: float,
    forest_loss: Optional[float] = None
) -> float:
    """
    Compute vegetation mortality risk.
    
    Combines NDVI anomaly, drought risk, and forest loss indicators.
    """
    anomaly_factor = 0.4 if ndvi_anomaly else 0.0
    forest_factor = (forest_loss or 0.0) * 0.2
    
    return clamp(anomaly_factor + drought_risk * 0.4 + forest_factor)


def classify_health_status(score: float) -> str:
    """
    Classify health status based on score.
    
    0–25   = Critical
    25–50  = Poor
    50–75  = Moderate
    75–100 = Healthy
    """
    if score < 25:
        return "Critical"
    elif score < 50:
        return "Poor"
    elif score < 75:
        return "Moderate"
    else:
        return "Healthy"


def compute_area_health_score(
    ndvi_mean: Optional[float],
    ndvi_anomaly: bool,
    soil_ph: Optional[float],
    soil_nitrogen: Optional[float],
    soil_moisture: Optional[float],
    temp_c: Optional[float],
    rainfall_mm: Optional[float],
    forest_loss: Optional[float] = None
) -> Dict:
    """
    Compute comprehensive Area Health Score using ecological formula.
    
    Returns dict with score, status, and component breakdown.
    """
    # Compute individual scores
    ndvi_score = compute_ndvi_score(ndvi_mean)
    soil_score = compute_soil_score(soil_ph, soil_nitrogen, soil_moisture)
    water_score = compute_water_score(rainfall_mm)
    temp_score = compute_temp_score(temp_c)
    
    # Compute risks
    drought_risk = compute_drought_risk(temp_c, rainfall_mm, soil_moisture)
    mortality_risk = compute_mortality_risk(ndvi_anomaly, drought_risk, forest_loss)
    risk_penalty = compute_risk_penalty(drought_risk, mortality_risk)
    
    # Final health score calculation
    raw_score = (
        0.35 * ndvi_score +
        0.25 * soil_score +
        0.20 * water_score +
        0.10 * temp_score -
        0.10 * risk_penalty
    )
    
    # Scale to 0-100
    health_score = clamp(raw_score * 100, 0, 100)
    health_status = classify_health_status(health_score)
    
    return {
        "area_health_score": round(health_score, 2),
        "health_status": health_status,
        "drought_risk": round(drought_risk, 4),
        "mortality_risk": round(mortality_risk, 4),
        "score_components": {
            "ndvi_score": round(ndvi_score, 4),
            "soil_score": round(soil_score, 4),
            "water_score": round(water_score, 4),
            "temp_score": round(temp_score, 4),
            "risk_penalty": round(risk_penalty, 4),
            "weights": {
                "ndvi": 0.35,
                "soil": 0.25,
                "water": 0.20,
                "temp": 0.10,
                "risk": -0.10
            }
        }
    }
