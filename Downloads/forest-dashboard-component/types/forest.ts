export type RiskLevel = "Low" | "Medium" | "High"

export interface ForestRegion {
  id: string
  name: string
  coordinates: [number, number][] // polygon coordinates
  center: [number, number]
  healthScore: number
  riskLevel: RiskLevel
  weather: {
    rainfall: string
    temperature: string
  }
  soilType: string
  vegetationIndex: number
}

export interface ForestRegionProps {
  regions: ForestRegion[]
  onRegionSelect?: (region: ForestRegion) => void
}
