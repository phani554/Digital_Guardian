import { ForestDashboard } from "@/components/forest-dashboard"
import { mockForestRegions } from "@/lib/mock-forest-data"

export default function Page() {
  return <ForestDashboard regions={mockForestRegions} />
}
