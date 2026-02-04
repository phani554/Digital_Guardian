"use client"

import { useState } from "react"
import type { ForestRegion } from "@/types/forest"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  ChevronDown,
  ChevronRight,
  Layers,
  Filter,
  MapPin,
  Eye,
  EyeOff,
} from "lucide-react"

interface ControlPanelProps {
  regions: ForestRegion[]
  selectedRegion: ForestRegion | null
  onRegionSelect: (region: ForestRegion) => void
  visibleLayers: string[]
  onLayerToggle: (layer: string) => void
}

export function ControlPanel({
  regions,
  selectedRegion,
  onRegionSelect,
  visibleLayers,
  onLayerToggle,
}: ControlPanelProps) {
  const [isLayersOpen, setIsLayersOpen] = useState(true)
  const [isRegionsOpen, setIsRegionsOpen] = useState(true)
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)

  const layers = [
    { id: "forest-regions", label: "Forest Regions", color: "bg-emerald-500" },
    { id: "state-boundaries", label: "State Boundaries", color: "bg-slate-400" },
    { id: "protected-areas", label: "Protected Areas", color: "bg-amber-500" },
    { id: "risk-zones", label: "Risk Zones", color: "bg-red-500" },
  ]

  const getRiskColor = (level: string) => {
    switch (level) {
      case "Low": return "bg-emerald-500"
      case "Medium": return "bg-amber-500"
      case "High": return "bg-red-500"
      default: return "bg-slate-400"
    }
  }

  const groupedRegions = {
    Low: regions.filter(r => r.riskLevel === "Low"),
    Medium: regions.filter(r => r.riskLevel === "Medium"),
    High: regions.filter(r => r.riskLevel === "High"),
  }

  return (
    <Card className="h-full flex flex-col overflow-hidden border-r border-border bg-card">
      <div className="border-b border-border bg-muted/50 px-3 py-2">
        <h2 className="text-sm font-semibold text-foreground">Control Panel</h2>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {/* Layers Section */}
          <Collapsible open={isLayersOpen} onOpenChange={setIsLayersOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between h-8 px-2 text-xs font-medium hover:bg-muted">
                <span className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5" />
                  Map Layers
                </span>
                {isLayersOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-1">
              <div className="space-y-0.5 pl-2">
                {layers.map((layer) => (
                  <div
                    key={layer.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted cursor-pointer"
                    onClick={() => onLayerToggle(layer.id)}
                  >
                    <Checkbox
                      checked={visibleLayers.includes(layer.id)}
                      className="h-3.5 w-3.5"
                    />
                    <div className={`h-2.5 w-2.5 rounded-sm ${layer.color}`} />
                    <span className="text-xs">{layer.label}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 ml-auto opacity-50 hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation()
                        onLayerToggle(layer.id)
                      }}
                    >
                      {visibleLayers.includes(layer.id) ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Filters Section */}
          <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between h-8 px-2 text-xs font-medium hover:bg-muted">
                <span className="flex items-center gap-2">
                  <Filter className="h-3.5 w-3.5" />
                  Filter by Status
                </span>
                {isFiltersOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-1">
              <div className="space-y-0.5 pl-2">
                {(["Low", "Medium", "High"] as const).map((status) => (
                  <div
                    key={status}
                    className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted cursor-pointer"
                  >
                    <Checkbox defaultChecked className="h-3.5 w-3.5" />
                    <div className={`h-2.5 w-2.5 rounded-sm ${getRiskColor(status)}`} />
                    <span className="text-xs">
                      {status === "Low" ? "Healthy" : status === "Medium" ? "At Risk" : "Critical"}
                    </span>
                    <Badge variant="secondary" className="ml-auto text-[10px] h-4 px-1.5">
                      {groupedRegions[status].length}
                    </Badge>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Regions Section */}
          <Collapsible open={isRegionsOpen} onOpenChange={setIsRegionsOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between h-8 px-2 text-xs font-medium hover:bg-muted">
                <span className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5" />
                  Forest Regions
                </span>
                {isRegionsOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-1">
              <div className="space-y-0.5 pl-2">
                {regions.map((region) => (
                  <div
                    key={region.id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
                      selectedRegion?.id === region.id
                        ? "bg-primary/10 text-primary"
                        : "hover:bg-muted"
                    }`}
                    onClick={() => onRegionSelect(region)}
                  >
                    <div className={`h-2 w-2 rounded-full ${getRiskColor(region.riskLevel)}`} />
                    <span className="text-xs truncate flex-1">{region.name}</span>
                    <span className="text-[10px] text-muted-foreground">{region.healthScore}%</span>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </ScrollArea>

      {/* Legend */}
      <div className="border-t border-border bg-muted/30 p-3">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Legend</p>
        <div className="grid grid-cols-3 gap-2">
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-sm bg-emerald-500" />
            <span className="text-[10px]">Healthy</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-sm bg-amber-500" />
            <span className="text-[10px]">At Risk</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-3 rounded-sm bg-red-500" />
            <span className="text-[10px]">Critical</span>
          </div>
        </div>
      </div>
    </Card>
  )
}
