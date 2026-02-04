"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { ForestRegion } from "@/types/forest"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ZoomIn, ZoomOut, Maximize2, Home, Crosshair, Moon, Sun, AlertCircle } from "lucide-react"

// Types for Leaflet - imported as types only, not the actual library
type LeafletMap = import("leaflet").Map
type LeafletTileLayer = import("leaflet").TileLayer
type LeafletPolygon = import("leaflet").Polygon

interface ForestMapProps {
  regions: ForestRegion[]
  selectedRegion: ForestRegion | null
  onRegionSelect: (region: ForestRegion) => void
  isDarkMode?: boolean
  onThemeToggle?: () => void
}

// Tile layer URLs
const LIGHT_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
const DARK_TILE_URL = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"

// India bounds
const INDIA_CENTER: [number, number] = [22.5937, 78.9629]
const INDIA_BOUNDS = {
  southwest: [6.7, 68.1] as [number, number],
  northeast: [35.5, 97.4] as [number, number],
}

const getRegionColor = (riskLevel: string): string => {
  switch (riskLevel) {
    case "Low":
      return "#22c55e"
    case "Medium":
      return "#f59e0b"
    case "High":
      return "#ef4444"
    default:
      return "#22c55e"
  }
}

const getRegionFillColor = (riskLevel: string): string => {
  switch (riskLevel) {
    case "Low":
      return "#86efac"
    case "Medium":
      return "#fcd34d"
    case "High":
      return "#fca5a5"
    default:
      return "#86efac"
  }
}

export function ForestMap({ 
  regions, 
  selectedRegion, 
  onRegionSelect, 
  isDarkMode = false, 
  onThemeToggle 
}: ForestMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const tileLayerRef = useRef<LeafletTileLayer | null>(null)
  const polygonsRef = useRef<Map<string, LeafletPolygon>>(new Map())
  
  const [isLoaded, setIsLoaded] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [coordinates, setCoordinates] = useState({ lat: 22.5, lng: 82.0 })

  // Check if we're on the client
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Initialize Leaflet map - only runs on client
  useEffect(() => {
    if (!isClient || !mapContainerRef.current || mapRef.current) return

    let isMounted = true

    const initializeMap = async () => {
      try {
        // Dynamically import Leaflet only on client side
        const L = (await import("leaflet")).default

        if (!isMounted || !mapContainerRef.current) return

        // Fix default marker icon issue
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
          iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
          shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        })

        // Initialize map
        const map = L.map(mapContainerRef.current, {
          center: INDIA_CENTER,
          zoom: 5,
          minZoom: 4,
          maxZoom: 12,
          zoomControl: false,
          attributionControl: true,
        })

        // Set bounds to India
        const indiaBounds = L.latLngBounds(INDIA_BOUNDS.southwest, INDIA_BOUNDS.northeast)
        map.setMaxBounds(indiaBounds.pad(0.2))

        // Add tile layer
        const tileLayer = L.tileLayer(isDarkMode ? DARK_TILE_URL : LIGHT_TILE_URL, {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map)

        tileLayerRef.current = tileLayer

        // Track mouse position
        map.on("mousemove", (e) => {
          setCoordinates({ lat: e.latlng.lat, lng: e.latlng.lng })
        })

        // Add forest region polygons
        regions.forEach((region) => {
          const color = getRegionColor(region.riskLevel)
          const fillColor = getRegionFillColor(region.riskLevel)

          const polygon = L.polygon(
            region.coordinates.map(([lat, lng]) => [lat, lng] as L.LatLngTuple),
            {
              color,
              fillColor,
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
          polygon.bindPopup(popupContent, { className: "custom-popup" })

          // Hover effects
          polygon.on("mouseover", () => {
            polygon.setStyle({ weight: 3, fillOpacity: 0.8 })
          })

          polygon.on("mouseout", () => {
            if (selectedRegion?.id !== region.id) {
              polygon.setStyle({ weight: 2, fillOpacity: 0.6 })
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
      } catch (error) {
        console.error("Failed to initialize map:", error)
        setLoadError("Failed to load map. Please refresh the page.")
      }
    }

    initializeMap()

    return () => {
      isMounted = false
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        tileLayerRef.current = null
        polygonsRef.current.clear()
      }
    }
  }, [isClient, regions, onRegionSelect, isDarkMode, selectedRegion?.id])

  // Update tile layer when theme changes
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return
    tileLayerRef.current.setUrl(isDarkMode ? DARK_TILE_URL : LIGHT_TILE_URL)
  }, [isDarkMode])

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
        fillColor,
      })

      if (isSelected) {
        polygon.bringToFront()
      }
    })

    // Pan to selected region
    if (selectedRegion && mapRef.current) {
      mapRef.current.flyTo(selectedRegion.center as [number, number], 7, {
        animate: true,
        duration: 0.5,
      })
    }
  }, [selectedRegion, regions, isLoaded])

  const handleZoomIn = useCallback(() => mapRef.current?.zoomIn(), [])
  const handleZoomOut = useCallback(() => mapRef.current?.zoomOut(), [])
  const handleResetView = useCallback(() => {
    mapRef.current?.setView(INDIA_CENTER, 5, { animate: true })
  }, [])

  // Show loading state while Leaflet initializes on client
  if (!isClient) {
    return (
      <Card className="relative h-full w-full overflow-hidden border border-border">
        <div className="h-full w-full flex items-center justify-center bg-muted/20">
          <div className="text-center space-y-3">
            <div className="animate-pulse">
              <div className="h-8 w-48 bg-muted rounded mx-auto mb-2" />
              <div className="h-4 w-32 bg-muted rounded mx-auto" />
            </div>
            <p className="text-sm text-muted-foreground">Loading map...</p>
          </div>
        </div>
      </Card>
    )
  }

  // Show error state
  if (loadError) {
    return (
      <Card className="relative h-full w-full overflow-hidden border border-border">
        <div className="h-full w-full flex items-center justify-center bg-muted/20">
          <div className="text-center space-y-3">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <p className="text-sm text-destructive">{loadError}</p>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Refresh Page
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="relative h-full w-full overflow-hidden border border-border">
      {/* Map Container */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Loading overlay while map initializes */}
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-50">
          <div className="text-center space-y-3">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="text-sm text-muted-foreground">Initializing map...</p>
          </div>
        </div>
      )}

      {/* Custom Zoom Controls */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1">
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

      {/* Coordinate Display */}
      <div className="absolute bottom-3 left-3 z-[1000] flex items-center gap-2 bg-card/95 backdrop-blur-sm rounded px-2.5 py-1.5 shadow-md border border-border">
        <Crosshair className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-mono text-foreground">
          {coordinates.lat.toFixed(4)}°N, {coordinates.lng.toFixed(4)}°E
        </span>
      </div>

      {/* Scale indicator */}
      <div className="absolute bottom-3 right-3 z-[1000] bg-card/95 backdrop-blur-sm rounded px-2 py-1 shadow-md border border-border">
        <div className="flex items-center gap-2">
          <div className="w-12 h-0.5 bg-foreground" />
          <span className="text-[10px] text-muted-foreground">100 km</span>
        </div>
      </div>

      {/* Map Title Overlay */}
      <div className="absolute top-3 left-3 z-[1000] bg-card/95 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md border border-border">
        <p className="text-xs font-semibold text-foreground">Forest Health Assessment</p>
        <p className="text-[10px] text-muted-foreground">India - National Level View</p>
      </div>
    </Card>
  )
}

export default ForestMap
