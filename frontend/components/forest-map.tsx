"use client"

import { useEffect, useRef, useState } from "react"
import type { ForestRegion } from "@/types/forest"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ZoomIn, ZoomOut, Maximize2, Home, Crosshair, Moon, Sun } from "lucide-react"
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icon issue
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface ForestMapProps {
  regions: ForestRegion[]
  selectedRegion: ForestRegion | null
  onRegionSelect: (region: ForestRegion) => void
  isDarkMode?: boolean
  onThemeToggle?: () => void
}

export function ForestMap({ regions, selectedRegion, onRegionSelect, isDarkMode = false, onThemeToggle }: ForestMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const polygonsRef = useRef<Map<string, L.Polygon>>(new Map())
  const [isLoaded, setIsLoaded] = useState(false)
  const [coordinates, setCoordinates] = useState({ lat: 22.5, lng: 82.0 })
  const [position, setPosition] = useState<[number, number]>([20.5937, 78.9629]); // Centered on India

  // Tile layer URLs
  const lightTileUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  const darkTileUrl = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"

  const getRegionColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "Low":
        return "#22c55e" // green - healthy
      case "Medium":
        return "#f59e0b" // amber - at risk
      case "High":
        return "#ef4444" // red - critical
      default:
        return "#22c55e"
    }
  }

  const getRegionFillColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "Low":
        return "#86efac" // light green
      case "Medium":
        return "#fcd34d" // light amber
      case "High":
        return "#fca5a5" // light red
      default:
        return "#86efac"
    }
  }

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    // Initialize map centered on India
    const map = L.map(mapContainerRef.current, {
      center: [22.5937, 78.9629], // India center coordinates
      zoom: 5,
      minZoom: 4,
      maxZoom: 12,
      zoomControl: false,
      attributionControl: true,
    })

    // Set bounds to India
    const indiaBounds = L.latLngBounds(
      [6.7, 68.1], // Southwest
      [35.5, 97.4]  // Northeast
    )
    map.setMaxBounds(indiaBounds.pad(0.2))

    // Add tile layer based on theme
    const tileLayer = L.tileLayer(isDarkMode ? darkTileUrl : lightTileUrl, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)
    
    tileLayerRef.current = tileLayer

    // Track mouse position
    map.on("mousemove", (e) => {
      setCoordinates({ lat: e.latlng.lat, lng: e.latlng.lng })
    })

    // Add forest region polygons with INGRES-style coloring
    regions.forEach((region) => {
      const color = getRegionColor(region.riskLevel)
      const fillColor = getRegionFillColor(region.riskLevel)
      
      const polygon = L.polygon(
        region.coordinates.map(([lat, lng]) => [lat, lng] as L.LatLngTuple),
        {
          color: color,
          fillColor: fillColor,
          fillOpacity: 0.6,
          weight: 2,
        }
      ).addTo(map)

      // Rich popup content
      const popupContent = `
        <div class="min-w-48">
          <div class="font-semibold text-sm mb-1">${region.name}</div>
          <div class="text-xs text-gray-600 mb-2">Forest Region</div>
          <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <div class="text-gray-500">Health Score:</div>
            <div class="font-medium">${region.healthScore}%</div>
            <div class="text-gray-500">Risk Level:</div>
            <div class="font-medium">${region.riskLevel}</div>
            <div class="text-gray-500">Vegetation:</div>
            <div class="font-medium">${region.vegetationIndex.toFixed(2)}</div>
          </div>
        </div>
      `
      polygon.bindPopup(popupContent, {
        className: "custom-popup",
      })

      // Hover effects
      polygon.on("mouseover", () => {
        polygon.setStyle({
          weight: 3,
          fillOpacity: 0.8,
        })
      })

      polygon.on("mouseout", () => {
        if (selectedRegion?.id !== region.id) {
          polygon.setStyle({
            weight: 2,
            fillOpacity: 0.6,
          })
        }
      })

      // Click handler
      polygon.on("click", () => {
        onRegionSelect(region)
      })

      polygonsRef.current.set(region.id, polygon)
    })

    mapRef.current = map
    setIsLoaded(true)

    return () => {
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      polygonsRef.current.clear()
    }
  }, [regions, onRegionSelect])

  // Update tile layer when theme changes
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return
    
    tileLayerRef.current.setUrl(isDarkMode ? darkTileUrl : lightTileUrl)
  }, [isDarkMode, darkTileUrl, lightTileUrl])

  // Update polygon styles when selection changes
  useEffect(() => {
    if (!isLoaded) return

    polygonsRef.current.forEach((polygon, id) => {
      const region = regions.find((r) => r.id === id)
      if (!region) return

      const isSelected = selectedRegion?.id === id
      const color = getRegionColor(region.riskLevel)
      const fillColor = getRegionFillColor(region.riskLevel)

      polygon.setStyle({
        weight: isSelected ? 4 : 2,
        fillOpacity: isSelected ? 0.85 : 0.6,
        color: isSelected ? "#1d4ed8" : color,
        fillColor: isSelected ? fillColor : fillColor,
      })

      if (isSelected) {
        polygon.bringToFront()
      }
    })

    // Pan to selected region
    if (selectedRegion && mapRef.current) {
      mapRef.current.flyTo(selectedRegion.center as L.LatLngTuple, 7, {
        animate: true,
        duration: 0.5,
      })
    }
  }, [selectedRegion, regions, isLoaded])

  const handleZoomIn = () => mapRef.current?.zoomIn()
  const handleZoomOut = () => mapRef.current?.zoomOut()
  const handleResetView = () => {
    mapRef.current?.setView([22.5937, 78.9629], 5, { animate: true })
  }

  // Handle map click events - removed useMapEvents since not using MapContainer event handler
  const handleMapClick = (lat: number, lng: number) => {
    // Find the clicked region from mock data or create a default one
    const mockForestRegion: ForestRegion = {
      id: `custom-${Date.now()}`,
      name: 'Custom Region',
      coordinates: [[lat, lng], [lat + 0.1, lng], [lat + 0.1, lng + 0.1], [lat, lng + 0.1]],
      center: [lat, lng] as [number, number],
      healthScore: 75,
      riskLevel: "Medium",
      weather: {
        rainfall: "1,500 mm/year",
        temperature: "28°C",
      },
      soilType: "Mixed Soil",
      vegetationIndex: 0.65,
    };
    onRegionSelect(mockForestRegion);
  };

  return (
    <Card className="relative h-full w-full overflow-hidden border border-border">
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Custom Zoom Controls */}
      <div className="absolute top-3 right-3 z-1000 flex flex-col gap-1">
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 bg-card shadow-md hover:bg-muted"
          onClick={handleZoomIn}
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 bg-card shadow-md hover:bg-muted"
          onClick={handleZoomOut}
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <div className="h-px bg-border my-0.5" />
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 bg-card shadow-md hover:bg-muted"
          onClick={handleResetView}
        >
          <Home className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8 bg-card shadow-md hover:bg-muted"
        >
          <Maximize2 className="h-4 w-4" />
        </Button>
        <div className="h-px bg-border my-0.5" />
        {onThemeToggle && (
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 bg-card shadow-md hover:bg-muted"
            onClick={onThemeToggle}
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        )}
      </div>

      {/* Coordinate Display - INGRES style */}
      <div className="absolute bottom-3 left-3 z-1000 flex items-center gap-2 bg-card/95 backdrop-blur-sm rounded px-2.5 py-1.5 shadow-md border border-border">
        <Crosshair className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-mono text-foreground">
          {coordinates.lat.toFixed(4)}°N, {coordinates.lng.toFixed(4)}°E
        </span>
      </div>

      {/* Scale indicator */}
      <div className="absolute bottom-3 right-3 z-1000 bg-card/95 backdrop-blur-sm rounded px-2 py-1 shadow-md border border-border">
        <div className="flex items-center gap-2">
          <div className="w-12 h-0.5 bg-foreground" />
          <span className="text-[10px] text-muted-foreground">100 km</span>
        </div>
      </div>

      {/* Map Title Overlay */}
      <div className="absolute top-3 left-3 z-1000 bg-card/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md border border-border">
        <p className="text-xs font-semibold text-foreground">Forest Health Assessment</p>
        <p className="text-[10px] text-muted-foreground">India - National Level View</p>
      </div>

      <MapContainer center={position as L.LatLngTuple} zoom={5} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <Marker position={position as L.LatLngTuple}>
          <Popup>Selected Region</Popup>
        </Marker>
      </MapContainer>
    </Card>
  )
}
