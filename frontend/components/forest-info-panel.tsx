"use client"

import type { ForestRegion, ForestRegionAnalysis } from "@/types/forest"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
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
  Loader2,
  Wifi,
  WifiOff,
  Skull,
  CloudRain,
  Activity,
} from "lucide-react"

interface ForestInfoPanelProps {
  region: ForestRegion | ForestRegionAnalysis | null
  isLoading?: boolean
  error?: string | null
  isBackendOnline?: boolean
}

// Helper to convert normalized pH (0-1) back to actual pH scale (3-10)
const denormalizePH = (normalized: number): number => {
  // Backend normalizes: (ph_actual - 3.0) / 7.0
  // So to denormalize: ph_actual = normalized * 7 + 3
  return (normalized * 7 + 3)
}

// Helper to convert normalized nitrogen (0-1) to cg/kg
const formatNitrogen = (normalized: number): string => {
  // Backend normalizes from 0-5000 cg/kg range
  const cgPerKg = normalized * 5000
  return `${cgPerKg.toFixed(0)} cg/kg`
}

// Helper to convert normalized moisture to percentage
const formatMoisture = (normalized: number): string => {
  return `${(normalized * 100).toFixed(0)}%`
}

export function ForestInfoPanel({ region, isLoading = false, error = null, isBackendOnline = true }: ForestInfoPanelProps) {
  // Check if region has analysis data
  const hasAnalysis = region && 'analysis' in region && region.analysis
  const analysis = hasAnalysis ? (region as ForestRegionAnalysis).analysis : null
  
  if (!region) {
    return (
      <Card className="h-full flex flex-col overflow-hidden">
        <div className="border-b border-border bg-muted/50 px-3 py-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Region Details</h2>
            <Badge variant={isBackendOnline ? "default" : "secondary"} className="text-[10px]">
              {isBackendOnline ? <Wifi className="h-3 w-3 mr-1" /> : <WifiOff className="h-3 w-3 mr-1" />}
              {isBackendOnline ? "Live" : "Offline"}
            </Badge>
          </div>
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
          {analysis && (
            <TabsTrigger value="risks" className="text-xs data-[state=active]:bg-muted rounded-sm h-7">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Risks
            </TabsTrigger>
          )}
        </TabsList>

        <ScrollArea className="flex-1">
          {/* Loading State */}
          {isLoading && (
            <div className="p-3 space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching satellite data...
              </div>
              <Skeleton className="h-24 w-full" />
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            </div>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <div className="p-3">
              <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-3">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-1">
                  <WifiOff className="h-4 w-4" />
                  <span className="text-xs font-medium">Backend Unavailable</span>
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-300">{error}</p>
                <p className="text-[10px] text-muted-foreground mt-1">Showing cached/mock data</p>
              </div>
            </div>
          )}

          <TabsContent value="overview" className="mt-0 p-3 space-y-4">
            {/* Health Score Card */}
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">Area Health Score</span>
                <div className="flex items-center gap-1">
                  {analysis ? (
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                      <Activity className="h-2.5 w-2.5 mr-0.5" />
                      Live
                    </Badge>
                  ) : (
                    <>
                      {trendUp ? (
                        <TrendingUp className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-red-500" />
                      )}
                      <span className={`text-[10px] ${trendUp ? "text-emerald-600" : "text-red-600"}`}>
                        {trendUp ? "+2.3%" : "-1.8%"}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className={`text-3xl font-bold ${getHealthColor(region.healthScore)}`}>
                  {region.healthScore}
                </span>
                <span className="text-sm text-muted-foreground">/100</span>
              </div>
              <Progress value={region.healthScore} className={`h-2 ${getProgressColor(region.healthScore)}`} />
              {analysis && (
                <p className="text-[10px] text-muted-foreground mt-2">
                  Status: {analysis.scoreComponents.ndvi_score > 0.6 ? "Vegetation healthy" : "Vegetation stressed"}
                </p>
              )}
            </div>

            {/* Risk Indicators (if live data) */}
            {analysis && (
              <div className="grid grid-cols-2 gap-2">
                <div className={`rounded-lg border p-2.5 ${analysis.droughtRisk > 0.5 ? 'border-amber-300 bg-amber-50 dark:bg-amber-900/20' : 'border-border bg-muted/30'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <CloudRain className={`h-3.5 w-3.5 ${analysis.droughtRisk > 0.5 ? 'text-amber-500' : 'text-blue-500'}`} />
                    <span className="text-[10px] text-muted-foreground">Drought Risk</span>
                  </div>
                  <p className={`text-sm font-semibold ${analysis.droughtRisk > 0.5 ? 'text-amber-600' : 'text-foreground'}`}>
                    {(analysis.droughtRisk * 100).toFixed(0)}%
                  </p>
                </div>
                
                <div className={`rounded-lg border p-2.5 ${analysis.mortalityRisk > 0.3 ? 'border-red-300 bg-red-50 dark:bg-red-900/20' : 'border-border bg-muted/30'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <Skull className={`h-3.5 w-3.5 ${analysis.mortalityRisk > 0.3 ? 'text-red-500' : 'text-gray-500'}`} />
                    <span className="text-[10px] text-muted-foreground">Mortality Risk</span>
                  </div>
                  <p className={`text-sm font-semibold ${analysis.mortalityRisk > 0.3 ? 'text-red-600' : 'text-foreground'}`}>
                    {(analysis.mortalityRisk * 100).toFixed(0)}%
                  </p>
                </div>
              </div>
            )}

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Droplets className="h-3.5 w-3.5 text-blue-500" />
                  <span className="text-[10px] text-muted-foreground">Rainfall</span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {analysis ? `${analysis.weather.rainfall_mm} mm` : region.weather.rainfall}
                </p>
                {analysis && (
                  <p className="text-[9px] text-muted-foreground">Humidity: {analysis.weather.humidity}%</p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Thermometer className="h-3.5 w-3.5 text-orange-500" />
                  <span className="text-[10px] text-muted-foreground">Temperature</span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {analysis ? `${analysis.weather.temp_c}°C` : region.weather.temperature}
                </p>
                {analysis?.weather.description && (
                  <p className="text-[9px] text-muted-foreground capitalize">{analysis.weather.description}</p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Layers className="h-3.5 w-3.5 text-amber-600" />
                  <span className="text-[10px] text-muted-foreground">Soil</span>
                </div>
                <p className="text-sm font-semibold text-foreground truncate">
                  {analysis ? `pH ${denormalizePH(analysis.soil.ph).toFixed(1)}` : region.soilType}
                </p>
                {analysis && (
                  <p className="text-[9px] text-muted-foreground">Moisture: {formatMoisture(analysis.soil.moisture)}</p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-[10px] text-muted-foreground">NDVI Index</span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {analysis ? analysis.ndvi.mean.toFixed(3) : region.vegetationIndex.toFixed(2)}
                </p>
                {analysis?.ndvi.anomaly && (
                  <p className="text-[9px] text-red-500 font-medium">⚠ Anomaly detected</p>
                )}
              </div>
            </div>

            {/* Vegetation Index Progress */}
            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium">Vegetation Index (NDVI)</span>
                <span className="text-xs font-semibold text-emerald-600">
                  {analysis ? analysis.ndvi.mean.toFixed(3) : region.vegetationIndex.toFixed(2)}
                </span>
              </div>
              <Progress 
                value={(analysis ? analysis.ndvi.mean : region.vegetationIndex) * 100} 
                className="h-1.5 [&>div]:bg-emerald-500" 
              />
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-muted-foreground">Bare (0)</span>
                <span className="text-[10px] text-muted-foreground">Dense Vegetation (1)</span>
              </div>
            </div>
            
            {/* Data source indicator */}
            {analysis && (
              <div className="text-[9px] text-muted-foreground text-center space-y-0.5">
                <p>Data: {analysis.ndvi.source === 'fallback' ? '🔄 Estimated (APIs pending)' : `✅ ${analysis.ndvi.source}`}</p>
                <p>Updated: {new Date(analysis.generatedAt).toLocaleTimeString()}</p>
              </div>
            )}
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
                  {analysis && (
                    <>
                      <tr className="bg-blue-50/50 dark:bg-blue-900/10">
                        <td className="px-3 py-2 text-foreground font-medium" colSpan={2}>Live Weather Data</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Temperature</td>
                        <td className="px-3 py-2 text-right">{analysis.weather.temp_c}°C</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Rainfall</td>
                        <td className="px-3 py-2 text-right">{analysis.weather.rainfall_mm} mm</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Humidity</td>
                        <td className="px-3 py-2 text-right">{analysis.weather.humidity}%</td>
                      </tr>
                      <tr className="bg-emerald-50/50 dark:bg-emerald-900/10">
                        <td className="px-3 py-2 text-foreground font-medium" colSpan={2}>Soil Analysis</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Soil pH</td>
                        <td className="px-3 py-2 text-right">{analysis.soil.ph.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Nitrogen Level</td>
                        <td className="px-3 py-2 text-right">{(analysis.soil.nitrogen * 100).toFixed(1)}%</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Soil Moisture</td>
                        <td className="px-3 py-2 text-right">{(analysis.soil.moisture * 100).toFixed(1)}%</td>
                      </tr>
                      <tr className="bg-amber-50/50 dark:bg-amber-900/10">
                        <td className="px-3 py-2 text-foreground font-medium" colSpan={2}>Forest Monitoring</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Tree Cover Loss</td>
                        <td className="px-3 py-2 text-right">{analysis.forestMonitoring.tree_cover_loss_ha} ha</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 text-foreground">Deforestation Risk</td>
                        <td className="px-3 py-2 text-right">{(analysis.forestMonitoring.deforestation_risk * 100).toFixed(0)}%</td>
                      </tr>
                    </>
                  )}
                  {!analysis && (
                    <>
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
                    </>
                  )}
                  <tr>
                    <td className="px-3 py-2 text-foreground">NDVI Index</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {analysis ? analysis.ndvi.mean.toFixed(4) : region.vegetationIndex.toFixed(4)}
                    </td>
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

          {/* Risks Tab - only shown when live data available */}
          {analysis && (
            <TabsContent value="risks" className="mt-0 p-3 space-y-3">
              {/* Drought Risk */}
              <div className={`rounded-lg border p-3 ${analysis.droughtRisk > 0.5 ? 'border-amber-300 bg-amber-50 dark:bg-amber-900/20' : 'border-border'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <CloudRain className={`h-4 w-4 ${analysis.droughtRisk > 0.5 ? 'text-amber-500' : 'text-blue-500'}`} />
                    <span className="text-xs font-medium">Drought Risk Assessment</span>
                  </div>
                  <span className={`text-sm font-bold ${analysis.droughtRisk > 0.5 ? 'text-amber-600' : 'text-green-600'}`}>
                    {(analysis.droughtRisk * 100).toFixed(0)}%
                  </span>
                </div>
                <Progress value={analysis.droughtRisk * 100} className={`h-2 ${analysis.droughtRisk > 0.5 ? '[&>div]:bg-amber-500' : '[&>div]:bg-blue-500'}`} />
                {analysis.droughtRisk > 0.5 && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
                    ⚠ Consider irrigation intervention within 7 days
                  </p>
                )}
              </div>

              {/* Mortality Risk */}
              <div className={`rounded-lg border p-3 ${analysis.mortalityRisk > 0.3 ? 'border-red-300 bg-red-50 dark:bg-red-900/20' : 'border-border'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Skull className={`h-4 w-4 ${analysis.mortalityRisk > 0.3 ? 'text-red-500' : 'text-gray-500'}`} />
                    <span className="text-xs font-medium">Tree Mortality Risk</span>
                  </div>
                  <span className={`text-sm font-bold ${analysis.mortalityRisk > 0.3 ? 'text-red-600' : 'text-green-600'}`}>
                    {(analysis.mortalityRisk * 100).toFixed(0)}%
                  </span>
                </div>
                <Progress value={analysis.mortalityRisk * 100} className={`h-2 ${analysis.mortalityRisk > 0.3 ? '[&>div]:bg-red-500' : '[&>div]:bg-gray-400'}`} />
                {analysis.mortalityRisk > 0.3 && (
                  <p className="text-xs text-red-700 dark:text-red-300 mt-2">
                    ⚠ Deploy scout team for ground verification
                  </p>
                )}
              </div>

              {/* Score Components */}
              <div className="rounded-lg border border-border p-3">
                <h4 className="text-xs font-medium mb-2">Health Score Breakdown</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">NDVI Score</span>
                    <span className="font-mono">{(analysis.scoreComponents.ndvi_score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Soil Score</span>
                    <span className="font-mono">{(analysis.scoreComponents.soil_score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Water Score</span>
                    <span className="font-mono">{(analysis.scoreComponents.water_score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Temperature Score</span>
                    <span className="font-mono">{(analysis.scoreComponents.temp_score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs border-t pt-1">
                    <span className="text-muted-foreground">Risk Penalty</span>
                    <span className="font-mono text-red-500">-{(analysis.scoreComponents.risk_penalty * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            </TabsContent>
          )}
        </ScrollArea>
      </Tabs>
    </Card>
  )
}
