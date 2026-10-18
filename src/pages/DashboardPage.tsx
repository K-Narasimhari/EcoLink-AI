import React, { useState } from 'react'
import { useIncidents } from '../context/IncidentContext'
import { StatCard } from '../components/dashboard/StatCard'
import { CategoryDistributionChart } from '../components/dashboard/CategoryDistributionChart'
import { MonthlyTrendsChart } from '../components/dashboard/MonthlyTrendsChart'
import { RecentReportsList } from '../components/dashboard/RecentReportsList'
import { PriorityHotspotsList } from '../components/dashboard/PriorityHotspotsList'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { DisclaimerBanner } from '../components/common/DisclaimerBanner'
import { WasteIncident } from '../types/incident'
import {
  FileText,
  Clock,
  Truck,
  CheckCircle2,
  Plus,
  Compass,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { Link } from 'react-router-dom'

export const DashboardPage: React.FC = () => {
  const { incidents } = useIncidents()
  const [selectedIncident, setSelectedIncident] = useState<WasteIncident | null>(null)

  // Computed metrics
  const totalReports = incidents.length
  const awaitingVerification = incidents.filter(
    (i) => i.status === 'Reported' || i.status === 'Under Verification'
  ).length
  const cleanupsInProgress = incidents.filter(
    (i) => i.status === 'Cleanup In Progress'
  ).length
  const resolvedIncidents = incidents.filter(
    (i) => i.status === 'Resolved'
  ).length

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Platform Intelligence Overview
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
              Demo Sandbox
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time status of community reports, hotspot clusters, and verified cleanup operations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/map">
            <Button variant="outline" size="sm" icon={<Compass className="w-3.5 h-3.5" />}>
              Open Hotspot Map
            </Button>
          </Link>
          <Link to="/report">
            <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
              Report Incident
            </Button>
          </Link>
        </div>
      </div>

      {/* Prominent Prototype Notice */}
      <DisclaimerBanner />

      {/* Top Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Waste Reports"
          value={totalReports}
          subtitle="cataloged in prototype"
          icon={FileText}
          trend={{ value: '+14%', isPositive: true, label: 'vs last cycle' }}
          colorClass="bg-slate-50 text-slate-700 border-slate-200"
        />

        <StatCard
          title="Awaiting Verification"
          value={awaitingVerification}
          subtitle="pending field audit"
          icon={Clock}
          trend={{ value: 'Active', isPositive: false, label: 'requires protocol review' }}
          colorClass="bg-amber-50 text-amber-700 border-amber-200"
        />

        <StatCard
          title="Cleanups In Progress"
          value={cleanupsInProgress}
          subtitle="crews dispatched"
          icon={Truck}
          trend={{ value: 'Underway', isPositive: true, label: 'scheduled remediation' }}
          colorClass="bg-indigo-50 text-indigo-700 border-indigo-200"
        />

        <StatCard
          title="Verified Resolved"
          value={resolvedIncidents}
          subtitle="site restored & certified"
          icon={CheckCircle2}
          trend={{ value: `${Math.round((resolvedIncidents / (totalReports || 1)) * 100)}%`, isPositive: true, label: 'completion rate' }}
          colorClass="bg-emerald-50 text-emerald-700 border-emerald-200"
        />
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryDistributionChart incidents={incidents} />
        <MonthlyTrendsChart />
      </div>

      {/* Action Feeds Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PriorityHotspotsList
          incidents={incidents}
          onSelectIncident={setSelectedIncident}
        />
        <RecentReportsList
          incidents={incidents}
          onSelectIncident={setSelectedIncident}
        />
      </div>

      {/* Incident Detail Modal */}
      <IncidentDetailModal
        isOpen={!!selectedIncident}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />
    </div>
  )
}
