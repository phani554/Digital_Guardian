"use client"

import type { ForestRegion } from "@/types/forest"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  TreePine,
  Thermometer,
  Droplets,
  Layers,
  Leaf,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
  BarChart3,
  Table,
  TrendingUp,
  TrendingDown,
} from "lucide-react"

interface ForestInfoPanelProps {
  region: ForestRegion | null
}

export function ForestInfoPanel({ region }: ForestInfoPanelProps) {
  if (!region) {
    return (
      <Card className="h-full flex flex-col overflow-hidden">
        <div className="border-b border-border bg-muted/50 px-3 py-2">
          <h2 className="text-sm font-semibold text-foreground">Region Details</h2>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="rounded-full bg-muted p-4 mb-4">
            <TreePine className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">No Region Selected</p>
          <p className="text-xs text-muted-foreground max-w-48">
            Click on a forest region on the map to view detailed assessment data
          </p>
        </div>
      </Card>
    )
  }

  const getRiskBadgeVariant = (level: string) => {
    switch (level) {
      case "Low": return "default"
      case "Medium": return "secondary"
      case "High": return "destructive"
      default: return "outline"
    }
  }

  const getRiskIcon = (level: string) => {
    switch (level) {
      case "Low": return <CheckCircle className="h-3.5 w-3.5" />
      case "Medium": return <AlertCircle className="h-3.5 w-3.5" />
      case "High": return <AlertTriangle className="h-3.5 w-3.5" />
      default: return null
    }
  }

  const getRiskLabel = (level: string) => {
    switch (level) {
      case "Low": return "Healthy"
      case "Medium": return "At Risk"
      case "High": return "Critical"
      default: return level
    }
  }

  const getHealthColor = (score: number) => {
    if (score >= 70) return "text-emerald-600"
    if (score >= 50) return "text-amber-600"
    return "text-red-600"
  }

  const getProgressColor = (score: number) => {
    if (score >= 70) return "[&>div]:bg-emerald-500"
    if (score >= 50) return "[&>div]:bg-amber-500"
    return "[&>div]:bg-red-500"
  }

  // Mock trend data
  const trendUp = region.healthScore > 60

  return (
    <Card className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-muted/50 px-3 py-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Region Details</h2>
          <Badge variant={getRiskBadgeVariant(region.riskLevel)} className="flex items-center gap-1 text-[10px]">
            {getRiskIcon(region.riskLevel)}
            {getRiskLabel(region.riskLevel)}
          </Badge>
        </div>
      </div>

      {/* Region Title */}
      <div className="border-b border-border px-3 py-3">
        <div className="flex items-start gap-2">
          <div className="rounded bg-primary/10 p-1.5">
            <TreePine className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground truncate">{region.name}</h3>
            <p className="text-xs text-muted-foreground">
              ID: {region.id.toUpperCase()} | Forest Region
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-9 px-2">
          <TabsTrigger value="overview" className="text-xs data-[state=active]:bg-muted rounded-sm h-7">
            <BarChart3 className="h-3 w-3 mr-1" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="data" className="text-xs data-[state=active]:bg-muted rounded-sm h-7">
            <Table className="h-3 w-3 mr-1" />
            Data
          </TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          <TabsContent value="overview" className="mt-0 p-3 space-y-4">
            {/* Health Score Card */}
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">Forest Health Score</span>
                <div className="flex items-center gap-1">
                  {trendUp ? (
                    <TrendingUp className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-red-500" />
                  )}
                  <span className={`text-[10px] ${trendUp ? "text-emerald-600" : "text-red-600"}`}>
                    {trendUp ? "+2.3%" : "-1.8%"}
                  </span>
                </div>
              </div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className={`text-3xl font-bold ${getHealthColor(region.healthScore)}`}>
                  {region.healthScore}
                </span>
                <span className="text-sm text-muted-foreground">/100</span>
              </div>
              <Progress value={region.healthScore} className={`h-2 ${getProgressColor(region.healthScore)}`} />
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Droplets className="h-3.5 w-3.5 text-blue-500" />
                  <span className="text-[10px] text-muted-foreground">Rainfall</span>
                </div>
                <p className="text-sm font-semibold text-foreground">{region.weather.rainfall}</p>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Thermometer className="h-3.5 w-3.5 text-orange-500" />
                  <span className="text-[10px] text-muted-foreground">Temperature</span>
                </div>
                <p className="text-sm font-semibold text-foreground">{region.weather.temperature}</p>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Layers className="h-3.5 w-3.5 text-amber-600" />
                  <span className="text-[10px] text-muted-foreground">Soil Type</span>
                </div>
                <p className="text-sm font-semibold text-foreground truncate">{region.soilType}</p>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-[10px] text-muted-foreground">NDVI Index</span>
                </div>
                <p className="text-sm font-semibold text-foreground">{region.vegetationIndex.toFixed(2)}</p>
              </div>
            </div>

            {/* Vegetation Index Progress */}
            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium">Vegetation Index (NDVI)</span>
                <span className="text-xs font-semibold text-emerald-600">{region.vegetationIndex.toFixed(2)}</span>
              </div>
              <Progress value={region.vegetationIndex * 100} className="h-1.5 [&>div]:bg-emerald-500" />
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-muted-foreground">Poor (0)</span>
                <span className="text-[10px] text-muted-foreground">Excellent (1)</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="data" className="mt-0 p-3">
            {/* Data Table */}
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left font-medium text-muted-foreground px-3 py-2">Parameter</th>
                    <th className="text-right font-medium text-muted-foreground px-3 py-2">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="px-3 py-2 text-foreground">Region ID</td>
                    <td className="px-3 py-2 text-right font-mono text-muted-foreground">{region.id.toUpperCase()}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Health Score</td>
                    <td className="px-3 py-2 text-right font-semibold">{region.healthScore}%</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Risk Level</td>
                    <td className="px-3 py-2 text-right">{region.riskLevel}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Rainfall</td>
                    <td className="px-3 py-2 text-right">{region.weather.rainfall}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Temperature</td>
                    <td className="px-3 py-2 text-right">{region.weather.temperature}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Soil Type</td>
                    <td className="px-3 py-2 text-right">{region.soilType}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">NDVI Index</td>
                    <td className="px-3 py-2 text-right font-mono">{region.vegetationIndex.toFixed(4)}</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Latitude</td>
                    <td className="px-3 py-2 text-right font-mono">{region.center[0].toFixed(4)}°N</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-foreground">Longitude</td>
                    <td className="px-3 py-2 text-right font-mono">{region.center[1].toFixed(4)}°E</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </Card>
  )
}
