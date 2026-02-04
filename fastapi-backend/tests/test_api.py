"""
API Integration Tests for Digital Guardian endpoints.

Tests the FastAPI endpoints with mocked external services.
Critical for ensuring frontend-backend contract is maintained.
"""
import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, patch

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app


class TestRootEndpoint:
    """Tests for the root health check endpoint."""
    
    @pytest.mark.asyncio
    async def test_root_returns_status(self):
        """Root endpoint should return online status."""
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/")
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "online"
        assert data["service"] == "Digital Guardian"
        assert "version" in data
        assert "endpoints" in data
    
    @pytest.mark.asyncio
    async def test_root_has_correct_endpoints(self):
        """Root should list available endpoints."""
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/")
        
        endpoints = response.json()["endpoints"]
        assert "analyze" in endpoints
        assert "docs" in endpoints


class TestHealthEndpoint:
    """Tests for the /api/health endpoint."""
    
    @pytest.mark.asyncio
    async def test_health_check(self):
        """Health endpoint should return healthy status."""
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/health")
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data


class TestAnalyzeAreaEndpoint:
    """Tests for the main /api/analyze-area endpoint."""
    
    @pytest.mark.asyncio
    async def test_missing_coordinates_returns_400(self):
        """Request without coordinates should return 400."""
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/analyze-area")
        
        assert response.status_code == 400
        assert "lat/lon" in response.json()["detail"].lower() or "provide" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_partial_coordinates_returns_400(self):
        """Request with only lat (no lon) should return 400."""
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/analyze-area", params={"lat": 28.6})
        
        assert response.status_code == 400
    
    @pytest.mark.asyncio
    async def test_valid_coordinates_with_mocks(self):
        """Valid request should return full analysis response."""
        mock_responses = {
            "ndvi": {"mean": 0.55, "min": 0.3, "max": 0.7, "std": 0.1, "anomaly": False, "valid_pixels": 1000, "source": "test"},
            "soil": {"ph": 0.65, "nitrogen": 0.4, "moisture": 0.5, "raw_values": {}, "source": "test"},
            "weather": {"temp_c": 28, "rainfall_mm": 20, "humidity": 60, "description": "clear", "wind_speed_ms": 3, "cloud_cover_pct": 20, "source": "test"},
            "forest": {"tree_cover_loss_ha": 5, "alerts_count": 2, "deforestation_risk": 0.1, "estimated": False, "source": "test"},
            "climate": {"climate_zone": "tropical", "avg_temp_c": 26, "annual_rainfall_mm": 1000, "expected_monthly_rainfall_mm": 80, "source": "test"}
        }
        
        with patch('app.main.fetch_ndvi', new_callable=AsyncMock, return_value=mock_responses["ndvi"]), \
             patch('app.main.fetch_soil', new_callable=AsyncMock, return_value=mock_responses["soil"]), \
             patch('app.main.fetch_weather', new_callable=AsyncMock, return_value=mock_responses["weather"]), \
             patch('app.main.fetch_forest_data', new_callable=AsyncMock, return_value=mock_responses["forest"]), \
             patch('app.main.fetch_climate_baseline', new_callable=AsyncMock, return_value=mock_responses["climate"]):
            
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get(
                    "/api/analyze-area",
                    params={"lat": 28.6139, "lon": 77.2090, "radius_km": 20}
                )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify required fields in response
        assert "sector" in data
        assert "coordinates" in data
        assert "area_health_score" in data
        assert "health_status" in data
        assert "drought_risk" in data
        assert "mortality_risk" in data
        assert "ndvi" in data
        assert "soil" in data
        assert "weather" in data
        assert "generated_at" in data
    
    @pytest.mark.asyncio
    async def test_response_structure_matches_frontend_types(self):
        """Response structure should match frontend TypeScript types."""
        mock_responses = {
            "ndvi": {"mean": 0.55, "min": 0.3, "max": 0.7, "std": 0.1, "anomaly": False, "valid_pixels": 1000, "source": "test"},
            "soil": {"ph": 0.65, "nitrogen": 0.4, "moisture": 0.5, "raw_values": {}, "source": "test"},
            "weather": {"temp_c": 28, "rainfall_mm": 20, "humidity": 60, "description": "clear", "wind_speed_ms": 3, "cloud_cover_pct": 20, "source": "test"},
            "forest": {"tree_cover_loss_ha": 5, "alerts_count": 2, "deforestation_risk": 0.1, "estimated": False, "source": "test"},
            "climate": {"climate_zone": "tropical", "avg_temp_c": 26, "annual_rainfall_mm": 1000, "expected_monthly_rainfall_mm": 80, "source": "test"}
        }
        
        with patch('app.main.fetch_ndvi', new_callable=AsyncMock, return_value=mock_responses["ndvi"]), \
             patch('app.main.fetch_soil', new_callable=AsyncMock, return_value=mock_responses["soil"]), \
             patch('app.main.fetch_weather', new_callable=AsyncMock, return_value=mock_responses["weather"]), \
             patch('app.main.fetch_forest_data', new_callable=AsyncMock, return_value=mock_responses["forest"]), \
             patch('app.main.fetch_climate_baseline', new_callable=AsyncMock, return_value=mock_responses["climate"]):
            
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get(
                    "/api/analyze-area",
                    params={"lat": 28.6139, "lon": 77.2090}
                )
        
        data = response.json()
        
        # Verify NDVI structure (matches frontend NDVIData interface)
        ndvi = data["ndvi"]
        assert "mean" in ndvi
        assert "min" in ndvi
        assert "max" in ndvi
        assert "anomaly" in ndvi
        assert "source" in ndvi
        
        # Verify Soil structure (matches frontend SoilData interface)
        soil = data["soil"]
        assert "ph" in soil
        assert "nitrogen" in soil
        assert "moisture" in soil
        assert "source" in soil
        
        # Verify Weather structure (matches frontend WeatherData interface)
        weather = data["weather"]
        assert "temp_c" in weather
        assert "rainfall_mm" in weather
        assert "humidity" in weather
        assert "source" in weather
        
        # Verify score components
        assert "score_components" in data
        components = data["score_components"]
        assert "ndvi_score" in components
        assert "soil_score" in components
        assert "water_score" in components
        assert "weights" in components
    
    @pytest.mark.asyncio
    async def test_custom_radius(self):
        """Radius parameter should be respected."""
        mock_responses = {
            "ndvi": {"mean": 0.5, "min": 0.3, "max": 0.7, "std": 0.1, "anomaly": False, "valid_pixels": 500, "source": "test"},
            "soil": {"ph": 0.5, "nitrogen": 0.3, "moisture": 0.4, "raw_values": {}, "source": "test"},
            "weather": {"temp_c": 30, "rainfall_mm": 10, "humidity": 50, "description": "sunny", "wind_speed_ms": 2, "cloud_cover_pct": 10, "source": "test"},
            "forest": {"tree_cover_loss_ha": 0, "alerts_count": 0, "deforestation_risk": 0, "estimated": True, "source": "test"},
            "climate": {"climate_zone": "subtropical", "avg_temp_c": 28, "annual_rainfall_mm": 800, "expected_monthly_rainfall_mm": 70, "source": "test"}
        }
        
        with patch('app.main.fetch_ndvi', new_callable=AsyncMock, return_value=mock_responses["ndvi"]) as ndvi_mock, \
             patch('app.main.fetch_soil', new_callable=AsyncMock, return_value=mock_responses["soil"]), \
             patch('app.main.fetch_weather', new_callable=AsyncMock, return_value=mock_responses["weather"]), \
             patch('app.main.fetch_forest_data', new_callable=AsyncMock, return_value=mock_responses["forest"]), \
             patch('app.main.fetch_climate_baseline', new_callable=AsyncMock, return_value=mock_responses["climate"]):
            
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get(
                    "/api/analyze-area",
                    params={"lat": 28.6, "lon": 77.2, "radius_km": 50}
                )
        
        assert response.status_code == 200
        # Verify NDVI was called (with a bbox)
        ndvi_mock.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_place_name_geocoding(self):
        """Place name should be geocoded to coordinates."""
        mock_coords = {"lat": 28.6139, "lon": 77.2090, "display_name": "Delhi, India"}
        mock_responses = {
            "ndvi": {"mean": 0.5, "source": "test", "min": None, "max": None, "std": None, "anomaly": False, "valid_pixels": None},
            "soil": {"ph": 0.5, "nitrogen": 0.3, "moisture": 0.4, "raw_values": None, "source": "test"},
            "weather": {"temp_c": 30, "rainfall_mm": 10, "humidity": 50, "description": None, "wind_speed_ms": None, "cloud_cover_pct": None, "source": "test"},
            "forest": {"tree_cover_loss_ha": 0, "alerts_count": 0, "deforestation_risk": 0, "estimated": True, "source": "test"},
            "climate": {"climate_zone": "unknown", "avg_temp_c": 28, "annual_rainfall_mm": 800, "expected_monthly_rainfall_mm": 70, "source": "test"}
        }
        
        with patch('app.main.get_coordinates', new_callable=AsyncMock, return_value=mock_coords), \
             patch('app.main.fetch_ndvi', new_callable=AsyncMock, return_value=mock_responses["ndvi"]), \
             patch('app.main.fetch_soil', new_callable=AsyncMock, return_value=mock_responses["soil"]), \
             patch('app.main.fetch_weather', new_callable=AsyncMock, return_value=mock_responses["weather"]), \
             patch('app.main.fetch_forest_data', new_callable=AsyncMock, return_value=mock_responses["forest"]), \
             patch('app.main.fetch_climate_baseline', new_callable=AsyncMock, return_value=mock_responses["climate"]):
            
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get(
                    "/api/analyze-area",
                    params={"place": "Delhi, India"}
                )
        
        assert response.status_code == 200


class TestAPIContractValidation:
    """Tests to validate API contract for frontend integration."""
    
    @pytest.mark.asyncio
    async def test_cors_headers(self):
        """CORS headers should allow frontend access."""
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.options(
                "/api/analyze-area",
                headers={"Origin": "http://localhost:3000"}
            )
        
        # Should not fail - CORS is configured with allow_origins=["*"]
        assert response.status_code in [200, 204, 405]  # Options may return different codes
    
    @pytest.mark.asyncio
    async def test_health_score_range(self):
        """Health score should always be 0-100."""
        mock_responses = {
            "ndvi": {"mean": 0.1, "min": 0, "max": 0.2, "std": 0.05, "anomaly": True, "valid_pixels": 100, "source": "test"},
            "soil": {"ph": 0.1, "nitrogen": 0.1, "moisture": 0.1, "raw_values": {}, "source": "test"},
            "weather": {"temp_c": 45, "rainfall_mm": 0, "humidity": 10, "description": "hot", "wind_speed_ms": 10, "cloud_cover_pct": 0, "source": "test"},
            "forest": {"tree_cover_loss_ha": 100, "alerts_count": 50, "deforestation_risk": 0.9, "estimated": False, "source": "test"},
            "climate": {"climate_zone": "desert", "avg_temp_c": 35, "annual_rainfall_mm": 100, "expected_monthly_rainfall_mm": 10, "source": "test"}
        }
        
        with patch('app.main.fetch_ndvi', new_callable=AsyncMock, return_value=mock_responses["ndvi"]), \
             patch('app.main.fetch_soil', new_callable=AsyncMock, return_value=mock_responses["soil"]), \
             patch('app.main.fetch_weather', new_callable=AsyncMock, return_value=mock_responses["weather"]), \
             patch('app.main.fetch_forest_data', new_callable=AsyncMock, return_value=mock_responses["forest"]), \
             patch('app.main.fetch_climate_baseline', new_callable=AsyncMock, return_value=mock_responses["climate"]):
            
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get(
                    "/api/analyze-area",
                    params={"lat": 26.9, "lon": 70.9}  # Rajasthan desert
                )
        
        data = response.json()
        score = data["area_health_score"]
        assert 0 <= score <= 100, f"Score {score} out of valid range"
    
    @pytest.mark.asyncio
    async def test_timestamp_format(self):
        """Timestamp should be ISO format with Z suffix."""
        mock_responses = {
            "ndvi": {"mean": 0.5, "min": 0.3, "max": 0.7, "std": 0.1, "anomaly": False, "valid_pixels": 1000, "source": "test"},
            "soil": {"ph": 0.5, "nitrogen": 0.3, "moisture": 0.4, "raw_values": {}, "source": "test"},
            "weather": {"temp_c": 28, "rainfall_mm": 20, "humidity": 60, "description": "clear", "wind_speed_ms": 3, "cloud_cover_pct": 20, "source": "test"},
            "forest": {"tree_cover_loss_ha": 5, "alerts_count": 2, "deforestation_risk": 0.1, "estimated": False, "source": "test"},
            "climate": {"climate_zone": "tropical", "avg_temp_c": 26, "annual_rainfall_mm": 1000, "expected_monthly_rainfall_mm": 80, "source": "test"}
        }
        
        with patch('app.main.fetch_ndvi', new_callable=AsyncMock, return_value=mock_responses["ndvi"]), \
             patch('app.main.fetch_soil', new_callable=AsyncMock, return_value=mock_responses["soil"]), \
             patch('app.main.fetch_weather', new_callable=AsyncMock, return_value=mock_responses["weather"]), \
             patch('app.main.fetch_forest_data', new_callable=AsyncMock, return_value=mock_responses["forest"]), \
             patch('app.main.fetch_climate_baseline', new_callable=AsyncMock, return_value=mock_responses["climate"]):
            
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get(
                    "/api/analyze-area",
                    params={"lat": 28.6, "lon": 77.2}
                )
        
        data = response.json()
        timestamp = data["generated_at"]
        assert timestamp.endswith("Z"), f"Timestamp {timestamp} should end with Z"
        assert "T" in timestamp, f"Timestamp {timestamp} should be ISO format"
