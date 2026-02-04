"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TreePine, Download, FileText, Settings, HelpCircle, Moon, Sun } from "lucide-react"

interface DashboardHeaderProps {
  selectedYear: string
  onYearChange: (year: string) => void
  selectedView: string
  onViewChange: (view: string) => void
  isDarkMode?: boolean
  onThemeToggle?: () => void
}

export function DashboardHeader({
  selectedYear,
  onYearChange,
  selectedView,
  onViewChange,
  isDarkMode = false,
  onThemeToggle,
}: DashboardHeaderProps) {
  return (
    <header className="bg-sidebar text-sidebar-foreground">
      {/* Top Bar - Government Branding */}
      <div className="border-b border-sidebar-border px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded bg-accent">
                <TreePine className="h-6 w-6 text-accent-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight">
                  Forest Resource Estimation System
                </h1>
                <p className="text-xs text-sidebar-foreground/70">
                  Ministry of Environment, Forest and Climate Change | Government of India
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-sidebar-border bg-sidebar-accent text-sidebar-foreground text-xs">
              Version 2.0
            </Badge>
            {onThemeToggle && (
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                onClick={onThemeToggle}
                title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
              <HelpCircle className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-sidebar-foreground/70">Year:</span>
              <Select value={selectedYear} onValueChange={onYearChange}>
                <SelectTrigger className="h-8 w-32 border-sidebar-border bg-sidebar-accent text-sidebar-foreground text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024-2025">2024-2025</SelectItem>
                  <SelectItem value="2023-2024">2023-2024</SelectItem>
                  <SelectItem value="2022-2023">2022-2023</SelectItem>
                  <SelectItem value="2021-2022">2021-2022</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-sidebar-foreground/70">View:</span>
              <Select value={selectedView} onValueChange={onViewChange}>
                <SelectTrigger className="h-8 w-40 border-sidebar-border bg-sidebar-accent text-sidebar-foreground text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="health">Forest Health</SelectItem>
                  <SelectItem value="cover">Forest Cover</SelectItem>
                  <SelectItem value="risk">Risk Assessment</SelectItem>
                  <SelectItem value="change">Change Detection</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="h-4 w-px bg-sidebar-border" />

            <div className="flex items-center gap-1">
              <span className="text-xs text-sidebar-foreground/70">Location:</span>
              <span className="text-xs font-medium">INDIA</span>
              <span className="text-xs text-sidebar-foreground/50">(Country)</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
              <FileText className="h-3.5 w-3.5" />
              Report
            </Button>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
