"""
Unit tests for utility functions (bbox, normalization).

These are foundational calculations - errors here cascade everywhere.
"""
import pytest
import math
from app.utils.bbox import calculate_bbox, bbox_to_list, get_bbox_center
from app.utils.normalization import clamp, normalize_range, safe_divide


class TestClamp:
    """Tests for value clamping function."""
    
    def test_within_range(self):
        """Values within range should be unchanged."""
        assert clamp(0.5) == 0.5
        assert clamp(0.0) == 0.0
        assert clamp(1.0) == 1.0
    
    def test_below_min(self):
        """Values below min should be clamped to min."""
        assert clamp(-0.5) == 0.0
        assert clamp(-100) == 0.0
    
    def test_above_max(self):
        """Values above max should be clamped to max."""
        assert clamp(1.5) == 1.0
        assert clamp(100) == 1.0
    
    def test_custom_range(self):
        """Test clamping with custom range."""
        assert clamp(50, min_val=0, max_val=100) == 50
        assert clamp(-10, min_val=0, max_val=100) == 0
        assert clamp(150, min_val=0, max_val=100) == 100
    
    def test_negative_range(self):
        """Test clamping with negative range."""
        assert clamp(-0.5, min_val=-1.0, max_val=0.0) == -0.5
        assert clamp(-2.0, min_val=-1.0, max_val=0.0) == -1.0


class TestNormalizeRange:
    """Tests for range normalization function."""
    
    def test_middle_value(self):
        """Middle of range should normalize to 0.5."""
        result = normalize_range(50, min_val=0, max_val=100)
        assert result == 0.5
    
    def test_min_value(self):
        """Minimum value should normalize to 0."""
        result = normalize_range(0, min_val=0, max_val=100)
        assert result == 0.0
    
    def test_max_value(self):
        """Maximum value should normalize to 1."""
        result = normalize_range(100, min_val=0, max_val=100)
        assert result == 1.0
    
    def test_none_returns_none(self):
        """None input should return None."""
        result = normalize_range(None, min_val=0, max_val=100)
        assert result is None
    
    def test_clamping_out_of_range(self):
        """Values outside range should be clamped."""
        assert normalize_range(-50, min_val=0, max_val=100) == 0.0
        assert normalize_range(150, min_val=0, max_val=100) == 1.0
    
    def test_ph_normalization(self):
        """Test realistic pH normalization (SoilGrids returns pH*10)."""
        # pH 6.5 from SoilGrids (value = 65)
        # Normalizing from range 30-90 (pH 3-9)
        result = normalize_range(65, min_val=30, max_val=90)
        expected = (65 - 30) / (90 - 30)  # 35/60 ≈ 0.583
        assert abs(result - expected) < 0.01


class TestSafeDivide:
    """Tests for safe division function."""
    
    def test_normal_division(self):
        """Normal division should work correctly."""
        assert safe_divide(10, 2) == 5.0
        assert safe_divide(1, 4) == 0.25
    
    def test_zero_denominator(self):
        """Division by zero should return default."""
        assert safe_divide(10, 0) == 0.0
        assert safe_divide(10, 0, default=1.0) == 1.0
    
    def test_zero_numerator(self):
        """Zero numerator should return 0."""
        assert safe_divide(0, 5) == 0.0


class TestCalculateBbox:
    """Tests for bounding box calculation."""
    
    def test_delhi_bbox(self):
        """Test bbox calculation for Delhi coordinates."""
        result = calculate_bbox(lat=28.6139, lon=77.2090, radius_km=20)
        
        assert "min_lat" in result
        assert "max_lat" in result
        assert "min_lon" in result
        assert "max_lon" in result
        assert "bbox_list" in result
        assert "center" in result
        
        # Verify center is preserved
        assert result["center"]["lat"] == 28.6139
        assert result["center"]["lon"] == 77.2090
    
    def test_bbox_symmetry(self):
        """Bbox should be symmetric around center."""
        lat, lon = 28.6139, 77.2090
        result = calculate_bbox(lat=lat, lon=lon, radius_km=20)
        
        lat_delta_south = lat - result["min_lat"]
        lat_delta_north = result["max_lat"] - lat
        
        # Should be approximately equal (within floating point precision)
        assert abs(lat_delta_south - lat_delta_north) < 0.0001
    
    def test_bbox_list_format(self):
        """Bbox list should be in [minLon, minLat, maxLon, maxLat] format."""
        result = calculate_bbox(lat=28.6139, lon=77.2090, radius_km=20)
        bbox_list = result["bbox_list"]
        
        assert len(bbox_list) == 4
        # Compare with floating point tolerance due to rounding
        assert abs(bbox_list[0] - result["min_lon"]) < 0.0001  # minLon
        assert abs(bbox_list[1] - result["min_lat"]) < 0.0001  # minLat
        assert abs(bbox_list[2] - result["max_lon"]) < 0.0001  # maxLon
        assert abs(bbox_list[3] - result["max_lat"]) < 0.0001  # maxLat
    
    def test_radius_affects_size(self):
        """Larger radius should produce larger bbox."""
        small_bbox = calculate_bbox(lat=28.6, lon=77.2, radius_km=10)
        large_bbox = calculate_bbox(lat=28.6, lon=77.2, radius_km=50)
        
        small_lat_span = small_bbox["max_lat"] - small_bbox["min_lat"]
        large_lat_span = large_bbox["max_lat"] - large_bbox["min_lat"]
        
        assert large_lat_span > small_lat_span
    
    def test_latitude_affects_lon_delta(self):
        """Longitude delta should be larger at higher latitudes."""
        equator = calculate_bbox(lat=0, lon=77, radius_km=20)
        high_lat = calculate_bbox(lat=60, lon=77, radius_km=20)
        
        equator_lon_span = equator["max_lon"] - equator["min_lon"]
        high_lat_lon_span = high_lat["max_lon"] - high_lat["min_lon"]
        
        # At higher latitude, same km distance = larger degree change
        assert high_lat_lon_span > equator_lon_span
    
    def test_approximate_km_accuracy(self):
        """Test that 20km radius ≈ 0.18 degrees latitude (111km per degree)."""
        result = calculate_bbox(lat=28.6, lon=77.2, radius_km=20)
        lat_delta = (result["max_lat"] - result["min_lat"]) / 2
        
        expected_delta = 20 / 111  # ≈ 0.18 degrees
        assert abs(lat_delta - expected_delta) < 0.01


class TestBboxToList:
    """Tests for bbox dict to list conversion."""
    
    def test_conversion(self):
        """Test conversion from dict to list format."""
        bbox = {
            "min_lat": 28.5,
            "max_lat": 28.7,
            "min_lon": 77.0,
            "max_lon": 77.4,
            "bbox_list": [77.0, 28.5, 77.4, 28.7]
        }
        result = bbox_to_list(bbox)
        
        assert result == [77.0, 28.5, 77.4, 28.7]
    
    def test_fallback_without_list(self):
        """Test fallback when bbox_list not present."""
        bbox = {
            "min_lat": 28.5,
            "max_lat": 28.7,
            "min_lon": 77.0,
            "max_lon": 77.4,
        }
        result = bbox_to_list(bbox)
        
        assert result == [77.0, 28.5, 77.4, 28.7]


class TestGetBboxCenter:
    """Tests for bbox center extraction."""
    
    def test_center_calculation(self):
        """Test center point calculation from bbox list."""
        bbox_list = [77.0, 28.5, 77.4, 28.7]
        lat, lon = get_bbox_center(bbox_list)
        
        assert lat == 28.6  # (28.5 + 28.7) / 2
        assert abs(lon - 77.2) < 0.001  # (77.0 + 77.4) / 2
    
    def test_asymmetric_bbox(self):
        """Test center calculation for asymmetric bbox."""
        bbox_list = [0, 0, 100, 50]
        lat, lon = get_bbox_center(bbox_list)
        
        assert lat == 25  # (0 + 50) / 2
        assert lon == 50  # (0 + 100) / 2


class TestEdgeCases:
    """Edge case tests for geographic calculations."""
    
    def test_bbox_at_equator(self):
        """Test bbox calculation at equator."""
        result = calculate_bbox(lat=0, lon=0, radius_km=20)
        assert result["min_lat"] < 0 < result["max_lat"]
        assert result["min_lon"] < 0 < result["max_lon"]
    
    def test_bbox_near_pole(self):
        """Test bbox calculation near poles (extreme latitude)."""
        result = calculate_bbox(lat=80, lon=0, radius_km=20)
        # Should still produce valid bbox
        assert result["min_lat"] < 80 < result["max_lat"]
    
    def test_bbox_at_date_line(self):
        """Test bbox near international date line."""
        result = calculate_bbox(lat=0, lon=179, radius_km=20)
        # Note: This may cross 180 degrees - need to handle wraparound
        assert result["max_lon"] > result["min_lon"]  # Simplified test
    
    def test_very_small_radius(self):
        """Test with very small radius (1km)."""
        result = calculate_bbox(lat=28.6, lon=77.2, radius_km=1)
        lat_span = result["max_lat"] - result["min_lat"]
        expected_span = 2 / 111  # 2km total span
        assert abs(lat_span - expected_span) < 0.001
    
    def test_very_large_radius(self):
        """Test with large radius (100km)."""
        result = calculate_bbox(lat=28.6, lon=77.2, radius_km=100)
        lat_span = result["max_lat"] - result["min_lat"]
        expected_span = 200 / 111  # 200km total span
        assert abs(lat_span - expected_span) < 0.01
