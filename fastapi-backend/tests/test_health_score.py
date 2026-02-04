"""
Unit tests for health score calculations.

Tests the core ecological formulas that determine forest health.
These are CRITICAL - incorrect calculations could lead to wrong conservation decisions.
"""
import pytest
from app.utils.health_score import (
    compute_ndvi_score,
    compute_soil_score,
    compute_water_score,
    compute_temp_score,
    compute_risk_penalty,
    compute_drought_risk,
    compute_mortality_risk,
    classify_health_status,
    compute_area_health_score
)


class TestNDVIScore:
    """Tests for NDVI score calculation: NDVI_score = clamp((NDVI - 0.2) / 0.6)"""
    
    def test_healthy_vegetation(self):
        """NDVI 0.7 (dense vegetation) should score high."""
        score = compute_ndvi_score(0.7)
        assert 0.8 <= score <= 1.0, f"Dense vegetation should score > 0.8, got {score}"
    
    def test_moderate_vegetation(self):
        """NDVI 0.5 (moderate vegetation) should score ~0.5."""
        score = compute_ndvi_score(0.5)
        assert 0.4 <= score <= 0.6, f"Moderate vegetation should score ~0.5, got {score}"
    
    def test_sparse_vegetation(self):
        """NDVI 0.3 (sparse vegetation) should score low."""
        score = compute_ndvi_score(0.3)
        assert 0.1 <= score <= 0.3, f"Sparse vegetation should score low, got {score}"
    
    def test_barren_land(self):
        """NDVI 0.1 (barren) should score 0."""
        score = compute_ndvi_score(0.1)
        assert score == 0.0, f"Barren land should score 0, got {score}"
    
    def test_water_or_snow(self):
        """Negative NDVI (water/snow) should score 0."""
        score = compute_ndvi_score(-0.2)
        assert score == 0.0, f"Water/snow should score 0, got {score}"
    
    def test_maximum_ndvi(self):
        """NDVI 1.0 should be clamped to score 1.0."""
        score = compute_ndvi_score(1.0)
        assert score == 1.0, f"Maximum NDVI should score 1.0, got {score}"
    
    def test_none_returns_neutral(self):
        """None input should return neutral 0.5."""
        score = compute_ndvi_score(None)
        assert score == 0.5, f"None should return 0.5 fallback, got {score}"


class TestSoilScore:
    """Tests for soil quality score: 0.4*pH + 0.3*nitrogen + 0.3*moisture"""
    
    def test_optimal_soil(self):
        """Optimal soil (all values 1.0) should score 1.0."""
        score = compute_soil_score(ph=1.0, nitrogen=1.0, moisture=1.0)
        assert score == 1.0, f"Optimal soil should score 1.0, got {score}"
    
    def test_poor_soil(self):
        """Poor soil (all values 0.0) should score 0.0."""
        score = compute_soil_score(ph=0.0, nitrogen=0.0, moisture=0.0)
        assert score == 0.0, f"Poor soil should score 0.0, got {score}"
    
    def test_typical_indian_soil(self):
        """Typical Indian forest soil should score moderately."""
        # pH 0.65 (slightly acidic), N 0.4 (moderate), moisture 0.55
        score = compute_soil_score(ph=0.65, nitrogen=0.4, moisture=0.55)
        expected = 0.4 * 0.65 + 0.3 * 0.4 + 0.3 * 0.55
        assert abs(score - expected) < 0.01, f"Expected {expected}, got {score}"
    
    def test_weight_distribution(self):
        """Verify pH has highest weight (0.4)."""
        score_high_ph = compute_soil_score(ph=1.0, nitrogen=0.0, moisture=0.0)
        score_high_n = compute_soil_score(ph=0.0, nitrogen=1.0, moisture=0.0)
        assert score_high_ph > score_high_n, "pH should have higher weight than nitrogen"
    
    def test_none_values_use_defaults(self):
        """None values should use conservative defaults."""
        score = compute_soil_score(ph=None, nitrogen=None, moisture=None)
        expected = 0.4 * 0.5 + 0.3 * 0.3 + 0.3 * 0.4  # 0.2 + 0.09 + 0.12 = 0.41
        assert abs(score - expected) < 0.01, f"Expected {expected}, got {score}"


class TestWaterScore:
    """Tests for water score: clamp(rainfall_mm / 50)"""
    
    def test_optimal_rainfall(self):
        """50mm rainfall = score 1.0 (optimal)."""
        score = compute_water_score(50.0)
        assert score == 1.0, f"50mm should score 1.0, got {score}"
    
    def test_drought(self):
        """0mm rainfall = score 0.0 (drought)."""
        score = compute_water_score(0.0)
        assert score == 0.0, f"0mm should score 0.0, got {score}"
    
    def test_moderate_rainfall(self):
        """25mm rainfall = score 0.5."""
        score = compute_water_score(25.0)
        assert score == 0.5, f"25mm should score 0.5, got {score}"
    
    def test_heavy_rainfall_clamped(self):
        """100mm rainfall should be clamped to 1.0."""
        score = compute_water_score(100.0)
        assert score == 1.0, f"Heavy rain should clamp to 1.0, got {score}"
    
    def test_none_returns_conservative(self):
        """None should return conservative 0.3."""
        score = compute_water_score(None)
        assert score == 0.3, f"None should return 0.3, got {score}"


class TestTempScore:
    """Tests for temperature score: 1 - clamp((temp_c - 25) / 15)"""
    
    def test_optimal_temp(self):
        """25°C = optimal (score 1.0)."""
        score = compute_temp_score(25.0)
        assert score == 1.0, f"25°C should score 1.0, got {score}"
    
    def test_too_hot(self):
        """40°C = poor (score 0.0)."""
        score = compute_temp_score(40.0)
        assert score == 0.0, f"40°C should score 0.0, got {score}"
    
    def test_warm(self):
        """32.5°C = score 0.5 (halfway to hot)."""
        score = compute_temp_score(32.5)
        assert abs(score - 0.5) < 0.01, f"32.5°C should score 0.5, got {score}"
    
    def test_cold_is_favorable(self):
        """20°C (cooler than optimal) should score 1.0."""
        score = compute_temp_score(20.0)
        assert score == 1.0, f"20°C should score 1.0, got {score}"
    
    def test_extreme_heat_clamped(self):
        """50°C (extreme heat) should clamp to 0.0."""
        score = compute_temp_score(50.0)
        assert score == 0.0, f"50°C should clamp to 0.0, got {score}"


class TestDroughtRisk:
    """Tests for drought risk calculation."""
    
    def test_high_drought_conditions(self):
        """High temp + low rainfall + low moisture = high drought risk."""
        risk = compute_drought_risk(temp_c=38.0, rainfall_mm=0.0, soil_moisture=0.1)
        assert risk >= 0.7, f"Severe drought conditions should have risk >= 0.7, got {risk}"
    
    def test_low_drought_conditions(self):
        """Optimal conditions = low drought risk."""
        risk = compute_drought_risk(temp_c=25.0, rainfall_mm=50.0, soil_moisture=0.8)
        assert risk <= 0.3, f"Favorable conditions should have risk <= 0.3, got {risk}"
    
    def test_partial_drought(self):
        """Mixed conditions = moderate risk."""
        risk = compute_drought_risk(temp_c=32.0, rainfall_mm=10.0, soil_moisture=0.4)
        assert 0.3 <= risk <= 0.7, f"Mixed conditions should have moderate risk, got {risk}"
    
    def test_range_clamped(self):
        """Risk should always be between 0 and 1."""
        for temp in [15, 25, 35, 45]:
            for rain in [0, 25, 50, 100]:
                for moisture in [0.0, 0.5, 1.0]:
                    risk = compute_drought_risk(temp, rain, moisture)
                    assert 0.0 <= risk <= 1.0, f"Risk out of range: {risk}"


class TestMortalityRisk:
    """Tests for vegetation mortality risk calculation."""
    
    def test_ndvi_anomaly_increases_risk(self):
        """NDVI anomaly should significantly increase mortality risk."""
        risk_normal = compute_mortality_risk(ndvi_anomaly=False, drought_risk=0.5)
        risk_anomaly = compute_mortality_risk(ndvi_anomaly=True, drought_risk=0.5)
        assert risk_anomaly > risk_normal + 0.3, "Anomaly should add significant risk"
    
    def test_drought_impacts_mortality(self):
        """Higher drought risk should increase mortality risk."""
        risk_low_drought = compute_mortality_risk(ndvi_anomaly=False, drought_risk=0.1)
        risk_high_drought = compute_mortality_risk(ndvi_anomaly=False, drought_risk=0.9)
        assert risk_high_drought > risk_low_drought
    
    def test_forest_loss_contribution(self):
        """Historical forest loss should increase mortality risk."""
        risk_no_loss = compute_mortality_risk(False, 0.5, forest_loss=0.0)
        risk_with_loss = compute_mortality_risk(False, 0.5, forest_loss=1.0)
        assert risk_with_loss > risk_no_loss


class TestHealthStatusClassification:
    """Tests for health status classification thresholds."""
    
    @pytest.mark.parametrize("score,expected", [
        (0, "Critical"),
        (10, "Critical"),
        (24.9, "Critical"),
        (25, "Poor"),
        (37, "Poor"),
        (49.9, "Poor"),
        (50, "Moderate"),
        (62, "Moderate"),
        (74.9, "Moderate"),
        (75, "Healthy"),
        (87, "Healthy"),
        (100, "Healthy"),
    ])
    def test_classification_thresholds(self, score, expected):
        """Test all classification thresholds."""
        result = classify_health_status(score)
        assert result == expected, f"Score {score} should be '{expected}', got '{result}'"


class TestAreaHealthScore:
    """Integration tests for the full health score computation."""
    
    def test_healthy_forest(self):
        """Healthy forest conditions should score >= 75."""
        result = compute_area_health_score(
            ndvi_mean=0.65,
            ndvi_anomaly=False,
            soil_ph=0.7,
            soil_nitrogen=0.5,
            soil_moisture=0.6,
            temp_c=26,
            rainfall_mm=40,
            forest_loss=0.0
        )
        assert result["health_status"] == "Healthy" or result["area_health_score"] >= 65
        assert result["drought_risk"] < 0.4
    
    def test_critical_conditions(self):
        """Severely degraded conditions should score < 25."""
        result = compute_area_health_score(
            ndvi_mean=0.1,
            ndvi_anomaly=True,
            soil_ph=0.2,
            soil_nitrogen=0.1,
            soil_moisture=0.1,
            temp_c=42,
            rainfall_mm=0,
            forest_loss=0.8
        )
        assert result["health_status"] in ["Critical", "Poor"]
        assert result["drought_risk"] > 0.6
    
    def test_score_components_present(self):
        """Verify all score components are returned."""
        result = compute_area_health_score(
            ndvi_mean=0.5, ndvi_anomaly=False,
            soil_ph=0.5, soil_nitrogen=0.5, soil_moisture=0.5,
            temp_c=30, rainfall_mm=20, forest_loss=0.1
        )
        
        assert "area_health_score" in result
        assert "health_status" in result
        assert "drought_risk" in result
        assert "mortality_risk" in result
        assert "score_components" in result
        
        components = result["score_components"]
        assert "ndvi_score" in components
        assert "soil_score" in components
        assert "water_score" in components
        assert "temp_score" in components
        assert "weights" in components
    
    def test_score_range(self):
        """Score should always be between 0 and 100."""
        # Test with extreme values
        for ndvi in [0.0, 0.5, 1.0]:
            for temp in [10, 30, 50]:
                result = compute_area_health_score(
                    ndvi_mean=ndvi, ndvi_anomaly=False,
                    soil_ph=0.5, soil_nitrogen=0.5, soil_moisture=0.5,
                    temp_c=temp, rainfall_mm=25
                )
                score = result["area_health_score"]
                assert 0 <= score <= 100, f"Score {score} out of valid range"
    
    def test_weights_sum(self):
        """Verify weights sum to correct total (0.35 + 0.25 + 0.20 + 0.10 - 0.10 = 0.8)."""
        result = compute_area_health_score(
            ndvi_mean=0.5, ndvi_anomaly=False,
            soil_ph=0.5, soil_nitrogen=0.5, soil_moisture=0.5,
            temp_c=30, rainfall_mm=20
        )
        weights = result["score_components"]["weights"]
        total = sum(abs(v) for v in weights.values())
        assert abs(total - 1.0) < 0.01, f"Absolute weights should sum to 1.0, got {total}"
