"""
Pytest fixtures and configuration for Digital Guardian tests.
"""
import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, patch

# Import the FastAPI app
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app


@pytest.fixture
def anyio_backend():
    """Use asyncio as the async backend."""
    return 'asyncio'


@pytest.fixture
async def async_client():
    """Create an async test client for FastAPI app."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.fixture
def mock_ndvi_response():
    """Mock NDVI service response."""
    return {
        "mean": 0.55,
        "min": 0.35,
        "max": 0.75,
        "std": 0.10,
        "anomaly": False,
        "valid_pixels": 1000,
        "source": "sentinel-2"
    }


@pytest.fixture
def mock_soil_response():
    """Mock SoilGrids service response."""
    return {
        "ph": 0.65,
        "nitrogen": 0.40,
        "moisture": 0.55,
        "raw_values": {"phh2o": 65, "nitrogen": 120, "soc": 35000},
        "source": "soilgrids"
    }


@pytest.fixture
def mock_weather_response():
    """Mock OpenWeatherMap service response."""
    return {
        "temp_c": 28.5,
        "rainfall_mm": 15.0,
        "humidity": 65,
        "description": "partly cloudy",
        "wind_speed_ms": 3.5,
        "cloud_cover_pct": 40,
        "source": "openweathermap"
    }


@pytest.fixture
def mock_forest_response():
    """Mock Global Forest Watch service response."""
    return {
        "tree_cover_loss_ha": 5.2,
        "alerts_count": 3,
        "deforestation_risk": 0.15,
        "estimated": False,
        "source": "gfw"
    }


@pytest.fixture
def mock_climate_response():
    """Mock climate baseline response."""
    return {
        "climate_zone": "tropical_monsoon",
        "avg_temp_c": 26.0,
        "annual_rainfall_mm": 1100,
        "expected_monthly_rainfall_mm": 92,
        "source": "worldclim"
    }


@pytest.fixture
def all_mocked_services(
    mock_ndvi_response,
    mock_soil_response,
    mock_weather_response,
    mock_forest_response,
    mock_climate_response
):
    """Patch all external services with mock responses."""
    with patch('app.main.fetch_ndvi', new_callable=AsyncMock) as ndvi_mock, \
         patch('app.main.fetch_soil', new_callable=AsyncMock) as soil_mock, \
         patch('app.main.fetch_weather', new_callable=AsyncMock) as weather_mock, \
         patch('app.main.fetch_forest_data', new_callable=AsyncMock) as forest_mock, \
         patch('app.main.fetch_climate_baseline', new_callable=AsyncMock) as climate_mock:
        
        ndvi_mock.return_value = mock_ndvi_response
        soil_mock.return_value = mock_soil_response
        weather_mock.return_value = mock_weather_response
        forest_mock.return_value = mock_forest_response
        climate_mock.return_value = mock_climate_response
        
        yield {
            "ndvi": ndvi_mock,
            "soil": soil_mock,
            "weather": weather_mock,
            "forest": forest_mock,
            "climate": climate_mock
        }


# Test data constants
TEST_COORDINATES = {
    "delhi": {"lat": 28.6139, "lon": 77.2090},
    "mumbai": {"lat": 19.0760, "lon": 72.8777},
    "uttarakhand_forest": {"lat": 29.38, "lon": 79.45},
    "rajasthan_desert": {"lat": 26.9, "lon": 70.9},
    "kerala_forest": {"lat": 10.85, "lon": 76.27},
}

TEST_BBOX = [77.0, 28.5, 77.4, 28.8]  # Delhi area
