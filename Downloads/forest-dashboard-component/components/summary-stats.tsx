"use client"

import type { ForestRegion } from "@/types/forest"
import { Card } from "@/components/ui/card"
import {
  TreePine,
  AlertTriangle,
  CheckCircle,
  Activity,
  TrendingUp,
  TrendingDown,
} from "lucide-react"

interface SummaryStatsProps {
  regions: ForestRegion[]
}

export function SummaryStats({ regions }: SummaryStatsProps) {
  const totalRegions = regions.length
  const healthyRegions = regions.filter((r) => r.riskLevel === "Low").length
  const atRiskRegions = regions.filter((r) => r.riskLevel === "High").length
  const avgHealthScore = Math.round(
    regions.reduce((sum, r) => sum + r.healthScore, 0) / totalRegions
  )

  const stats = [
    {
      label: "Total Regions",
      value: totalRegions,
      icon: TreePine,
      iconColor: "text-primary",
      bgColor: "bg-primary/10",
      trend: null,
    },
    {
      label: "Healthy",
      value: healthyRegions,
      icon: CheckCircle,
      iconColor: "text-emerald-600",
      bgColor: "bg-emerald-500/10",
      trend: { value: "+2", positive: true },
    },
    {
      label: "Critical",
      value: atRiskRegions,
      icon: AlertTriangle,
      iconColor: "text-red-600",
      bgColor: "bg-red-500/10",
      trend: { value: "-1", positive: true },
    },
    {
      label: "Avg. Health",
      value: avgHealthScore,
      icon: Activity,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-500/10",
      suffix: "%",
      trend: { value: "+1.5%", positive: true },
    },
  ]

  return (
    <div className="flex items-center gap-3 p-3 border-b border-border bg-card">
      <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">Summary:</span>
      <div className="flex items-center gap-4 overflow-x-auto">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-2 min-w-fit">
            <div className={`rounded p-1.5 ${stat.bgColor}`}>
              <stat.icon className={`h-3.5 w-3.5 ${stat.iconColor}`} />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-sm font-semibold text-foreground">
                {stat.value}
                {stat.suffix}
              </span>
              <span className="text-[10px] text-muted-foreground">{stat.label}</span>
            </div>
            {stat.trend && (
              <div className={`flex items-center gap-0.5 ${stat.trend.positive ? "text-emerald-600" : "text-red-600"}`}>
                {stat.trend.positive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                <span className="text-[10px]">{stat.trend.value}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
