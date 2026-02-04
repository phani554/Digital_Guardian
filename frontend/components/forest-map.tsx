"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { ForestRegion } from "@/types/forest"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { ZoomIn, ZoomOut, Maximize2, Home, Crosshair, Moon, Sun, Clock, Play, Pause } from "lucide-react"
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
  const pulseIntervalsRef = useRef<Map<string, NodeJS.Timeout>>(new Map())
  const [isLoaded, setIsLoaded] = useState(false)
  const [coordinates, setCoordinates] = useState({ lat: 22.5, lng: 82.0 })
  const [simulationDay, setSimulationDay] = useState(0) // 0 = today, 7 = week from now
  const [isSimulating, setIsSimulating] = useState(false)

  // Tile layer URLs - Using Esri satellite for better forest visualization
  const lightTileUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
  const darkTileUrl = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
  const terrainUrl = "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"

  // Biological gradient colors - evokes wilting leaves
  const getRegionColor = (riskLevel: string, healthScore: number) => {
    // Dynamic color based on health score for more nuanced visualization
    if (healthScore >= 75) return "#15803d" // deep forest green
    if (healthScore >= 60) return "#22c55e" // healthy green
    if (healthScore >= 45) return "#eab308" // stressed yellow
    if (healthScore >= 30) return "#f97316" // warning orange
    return "#dc2626" // critical red
  }

  const getRegionFillColor = (riskLevel: string, healthScore: number) => {
    // Gradient-like fill based on health score
    if (healthScore >= 75) return "#86efac" // light healthy green
    if (healthScore >= 60) return "#bbf7d0" // pale green
    if (healthScore >= 45) return "#fef08a" // pale yellow (stressed)
    if (healthScore >= 30) return "#fed7aa" // pale orange (warning)
    return "#fecaca" // pale red (critical)
  }

  // Simulate future risk based on weather projection
  const getProjectedHealth = (baseScore: number, daysAhead: number) => {
    // Simple simulation: health degrades 2-5% per day in dry conditions
    const degradation = Math.random() * 3 + 2
    return Math.max(0, baseScore - (degradation * daysAhead / 7))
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

    // Add forest region polygons with biological gradient coloring
    regions.forEach((region) => {
      const projectedHealth = simulationDay > 0 
        ? getProjectedHealth(region.healthScore, simulationDay) 
        : region.healthScore
      
      const color = getRegionColor(region.riskLevel, projectedHealth)
      const fillColor = getRegionFillColor(region.riskLevel, projectedHealth)
      
      const polygon = L.polygon(
        region.coordinates.map(([lat, lng]) => [lat, lng] as L.LatLngTuple),
        {
          color: color,
          fillColor: fillColor,
          fillOpacity: 0.65,
          weight: 2,
          className: region.riskLevel === "High" ? "pulse-critical" : ""
        }
      ).addTo(map)

      // Start pulsing animation for critical regions
      if (region.riskLevel === "High") {
        let opacity = 0.65
        let increasing = false
        const pulseInterval = setInterval(() => {
          opacity = increasing ? opacity + 0.05 : opacity - 0.05
          if (opacity >= 0.85) increasing = false
          if (opacity <= 0.45) increasing = true
          polygon.setStyle({ fillOpacity: opacity })
        }, 100)
        pulseIntervalsRef.current.set(region.id, pulseInterval)
      }

      // Action-oriented popup content
      const urgencyLabel = region.riskLevel === "High" 
        ? '<div class="text-red-600 text-xs font-bold mb-2">⚠️ IMMEDIATE ACTION REQUIRED</div>'
        : region.riskLevel === "Medium"
        ? '<div class="text-amber-600 text-xs font-semibold mb-2">⚡ Monitor Closely</div>'
        : '<div class="text-green-600 text-xs font-semibold mb-2">✓ Stable Condition</div>'

      const actionButton = region.riskLevel === "High"
        ? '<button class="mt-2 w-full bg-red-500 text-white text-xs py-1.5 px-3 rounded font-medium hover:bg-red-600">Deploy Scout Team</button>'
        : region.riskLevel === "Medium"
        ? '<button class="mt-2 w-full bg-amber-500 text-white text-xs py-1.5 px-3 rounded font-medium hover:bg-amber-600">Schedule Inspection</button>'
        : '<button class="mt-2 w-full bg-green-500 text-white text-xs py-1.5 px-3 rounded font-medium hover:bg-green-600">View Details</button>'

      const popupContent = `
        <div class="min-w-56 p-1">
          ${urgencyLabel}
          <div class="font-semibold text-sm mb-0.5">${region.name}</div>
          <div class="text-[10px] text-gray-500 mb-2">Sector ${region.id.toUpperCase()}</div>
          
          <div class="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs mb-2">
            <div class="text-gray-500">Health Score:</div>
            <div class="font-bold ${projectedHealth >= 60 ? 'text-green-600' : projectedHealth >= 40 ? 'text-amber-600' : 'text-red-600'}">${Math.round(projectedHealth)}%</div>
            <div class="text-gray-500">NDVI Index:</div>
            <div class="font-medium">${region.vegetationIndex.toFixed(2)}</div>
            <div class="text-gray-500">Temperature:</div>
            <div class="font-medium">${region.weather.temperature}</div>
            <div class="text-gray-500">Rainfall:</div>
            <div class="font-medium">${region.weather.rainfall}</div>
            <div class="text-gray-500">Soil Type:</div>
            <div class="font-medium">${region.soilType}</div>
          </div>
          ${simulationDay > 0 ? `<div class="text-[10px] text-blue-600 mb-1">📅 Projected ${simulationDay} days ahead</div>` : ''}
          ${actionButton}
        </div>
      `
      polygon.bindPopup(popupContent, {
        className: "guardian-popup",
        maxWidth: 300,
      })

      // Hover effects with glow
      polygon.on("mouseover", () => {
        polygon.setStyle({
          weight: 4,
          fillOpacity: 0.85,
        })
        polygon.bringToFront()
      })

      polygon.on("mouseout", () => {
        if (selectedRegion?.id !== region.id) {
          polygon.setStyle({
            weight: 2,
            fillOpacity: region.riskLevel === "High" ? 0.65 : 0.65,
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
      // Clear pulse intervals
      pulseIntervalsRef.current.forEach((interval) => clearInterval(interval))
      pulseIntervalsRef.current.clear()
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      polygonsRef.current.clear()
    }
  }, [regions, onRegionSelect, simulationDay])

  // Update tile layer when theme changes
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return
    
    tileLayerRef.current.setUrl(isDarkMode ? darkTileUrl : lightTileUrl)
  }, [isDarkMode, darkTileUrl, lightTileUrl])

  // Update polygon styles and popups when regions data or selection changes
  useEffect(() => {
    if (!isLoaded) return

    polygonsRef.current.forEach((polygon, id) => {
      const region = regions.find((r) => r.id === id)
      if (!region) return

      const isSelected = selectedRegion?.id === id
      const projectedHealth = simulationDay > 0 
        ? getProjectedHealth(region.healthScore, simulationDay) 
        : region.healthScore
      const color = getRegionColor(region.riskLevel, projectedHealth)
      const fillColor = getRegionFillColor(region.riskLevel, projectedHealth)

      polygon.setStyle({
        weight: isSelected ? 5 : 2,
        fillOpacity: isSelected ? 0.9 : 0.65,
        color: isSelected ? "#3b82f6" : color,
        fillColor: fillColor,
      })

      // Update popup content with latest data
      const urgencyLabel = region.riskLevel === "High" 
        ? '<div class="text-red-600 text-xs font-bold mb-2">⚠️ IMMEDIATE ACTION REQUIRED</div>'
        : region.riskLevel === "Medium"
        ? '<div class="text-amber-600 text-xs font-semibold mb-2">⚡ Monitor Closely</div>'
        : '<div class="text-green-600 text-xs font-semibold mb-2">✓ Stable Condition</div>'

      const actionButton = region.riskLevel === "High"
        ? '<button class="mt-2 w-full bg-red-500 text-white text-xs py-1.5 px-3 rounded font-medium hover:bg-red-600">Deploy Scout Team</button>'
        : region.riskLevel === "Medium"
        ? '<button class="mt-2 w-full bg-amber-500 text-white text-xs py-1.5 px-3 rounded font-medium hover:bg-amber-600">Schedule Inspection</button>'
        : '<button class="mt-2 w-full bg-green-500 text-white text-xs py-1.5 px-3 rounded font-medium hover:bg-green-600">View Details</button>'

      const hasAnalysis = 'analysis' in region && region.analysis
      const weatherDisplay = hasAnalysis ? `${region.analysis.weather.temp_c}°C` : region.weather.temperature
      const rainfallDisplay = hasAnalysis ? `${region.analysis.weather.rainfall_mm} mm` : region.weather.rainfall
      const soilDisplay = hasAnalysis ? `pH ${(region.analysis.soil.ph * 7 + 3).toFixed(1)}` : region.soilType
      const ndviDisplay = hasAnalysis ? region.analysis.ndvi.mean.toFixed(3) : region.vegetationIndex.toFixed(2)

      const popupContent = `
        <div class="min-w-56 p-1">
          ${urgencyLabel}
          <div class="font-semibold text-sm mb-0.5">${region.name}</div>
          <div class="text-[10px] text-gray-500 mb-2">Sector ${region.id.toUpperCase()}</div>
          
          <div class="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs mb-2">
            <div class="text-gray-500">Health Score:</div>
            <div class="font-bold ${projectedHealth >= 60 ? 'text-green-600' : projectedHealth >= 40 ? 'text-amber-600' : 'text-red-600'}">${Math.round(projectedHealth)}%</div>
            <div class="text-gray-500">NDVI Index:</div>
            <div class="font-medium">${ndviDisplay}</div>
            <div class="text-gray-500">Temperature:</div>
            <div class="font-medium">${weatherDisplay}</div>
            <div class="text-gray-500">Rainfall:</div>
            <div class="font-medium">${rainfallDisplay}</div>
            <div class="text-gray-500">Soil:</div>
            <div class="font-medium">${soilDisplay}</div>
          </div>
          ${simulationDay > 0 ? `<div class="text-[10px] text-blue-600 mb-1">📅 Projected ${simulationDay} days ahead</div>` : ''}
          ${hasAnalysis ? '<div class="text-[10px] text-emerald-600 mb-1">✅ Live Backend Data</div>' : ''}
          ${actionButton}
        </div>
      `
      polygon.setPopupContent(popupContent)

      if (isSelected) {
        polygon.bringToFront()
      }
    })

    // Pan to selected region
    if (selectedRegion && mapRef.current) {
      mapRef.current.flyTo(selectedRegion.center as L.LatLngTuple, 8, {
        animate: true,
        duration: 0.7,
      })
    }
  }, [selectedRegion, regions, isLoaded, simulationDay])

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
        <p className="text-xs font-semibold text-foreground">Digital Guardian</p>
        <p className="text-[10px] text-muted-foreground">Forest Health Monitoring System</p>
      </div>

      {/* Simulation Time Slider - The "Time Machine" */}
      <div className="absolute top-14 left-3 z-1000 bg-card/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md border border-border w-64">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-blue-500" />
            <span className="text-[10px] font-medium text-foreground">Simulation Mode</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5"
            onClick={() => {
              if (isSimulating) {
                setIsSimulating(false)
              } else {
                setIsSimulating(true)
                // Auto-advance simulation
                const interval = setInterval(() => {
                  setSimulationDay(prev => {
                    if (prev >= 14) {
                      setIsSimulating(false)
                      clearInterval(interval)
                      return 0
                    }
                    return prev + 1
                  })
                }, 500)
              }
            }}
          >
            {isSimulating ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </Button>
        </div>
        <Slider
          value={[simulationDay]}
          onValueChange={(value) => setSimulationDay(value[0])}
          max={14}
          step={1}
          className="w-full"
        />
        <div className="flex justify-between mt-1">
          <span className="text-[9px] text-muted-foreground">Today</span>
          <span className="text-[9px] text-blue-500 font-medium">
            {simulationDay === 0 ? "Current" : `+${simulationDay} days`}
          </span>
          <span className="text-[9px] text-muted-foreground">2 weeks</span>
        </div>
        {simulationDay > 0 && (
          <div className="mt-1.5 text-[9px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 rounded px-1.5 py-0.5">
            ⚡ Projecting weather impact on forest health
          </div>
        )}
      </div>

      {/* Risk Legend */}
      <div className="absolute bottom-12 left-3 z-1000 bg-card/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md border border-border">
        <p className="text-[10px] font-medium text-foreground mb-1.5">Risk Level</p>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-green-400 to-green-600" />
            <span className="text-[10px] text-muted-foreground">Healthy</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-amber-400 to-amber-600" />
            <span className="text-[10px] text-muted-foreground">At Risk</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-gradient-to-r from-red-400 to-red-600 animate-pulse" />
            <span className="text-[10px] text-muted-foreground">Critical</span>
          </div>
        </div>
      </div>
    </Card>
  )
}
