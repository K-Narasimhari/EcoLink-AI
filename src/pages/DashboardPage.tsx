import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { useIncidents } from '../context/IncidentContext'
import { StatCard } from '../components/dashboard/StatCard'
import { CategoryDistributionChart } from '../components/dashboard/CategoryDistributionChart'
import { MonthlyTrendsChart } from '../components/dashboard/MonthlyTrendsChart'
import { PriorityHotspotsList } from '../components/dashboard/PriorityHotspotsList'
import { RecentReportsList } from '../components/dashboard/RecentReportsList'
import { ResidentCleanupTrackingSection } from '../components/cleanup/ResidentCleanupTrackingSection'
import { FollowUpRequestsSection } from '../components/cleanup/FollowUpRequestsSection'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { WasteIncident } from '../types/incident'
import {
  FileText,
  Clock,
  Truck,
  CheckCircle2,
  Plus,
  Compass,
  AlertCircle,
  MapPin,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { Link } from 'react-router-dom'

export const DashboardPage: React.FC = () => {
  const { user } = useAuth()
  const { t } = useTranslation()
  const {
    incidents,
    realIncidents,
    hotspots,
    analytics,
    backendConnected,
    backendError,
    showDemoData,
    setShowDemoData,
  } = useIncidents()
  const [selectedIncident, setSelectedIncident] = useState<WasteIncident | null>(null)

  const totalReports = analytics?.totalReports ?? realIncidents.length
  const openIncidents =
    analytics?.openIncidents ??
    realIncidents.filter((i) => i.status !== 'Resolved').length
  const cleanupsInProgress =
    analytics?.cleanupInProgress ??
    realIncidents.filter((i) => i.status === 'Cleanup In Progress').length
  const resolvedIncidents =
    analytics?.resolvedIncidents ??
    realIncidents.filter((i) => i.status === 'Resolved').length

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {t('dashboard.title')}
            </h1>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                backendConnected
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  : 'bg-rose-100 text-rose-900 border-rose-300'
              }`}
            >
              {backendConnected ? t('common.sqliteConnected') : t('common.backendOffline')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs bg-white border border-slate-200 px-3 py-1.5 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showDemoData}
              onChange={(e) => setShowDemoData(e.target.checked)}
              className="rounded text-emerald-700"
            />
            <span className="text-slate-700 font-medium">{t('dashboard.showDemoFeed')}</span>
          </label>
          <Link to="/map">
            <Button variant="outline" size="sm" icon={<Compass className="w-3.5 h-3.5" />}>
              {t('dashboard.openHotspotMap')}
            </Button>
          </Link>
          <Link to="/report">
            <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
              {t('dashboard.reportIncident')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Backend Offline Warning */}
      {backendError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{backendError}</span>
        </div>
      )}

      {/* Top Stat Cards Grid (Strictly Real Persisted Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title={t('dashboard.totalReports')}
          value={totalReports}
          subtitle={t('dashboard.persistedSub')}
          icon={FileText}
          colorClass="bg-slate-50 text-slate-700 border-slate-200"
        />

        <StatCard
          title={t('dashboard.openIncidents')}
          value={openIncidents}
          subtitle={t('dashboard.openSub')}
          icon={Clock}
          colorClass="bg-amber-50 text-amber-700 border-amber-200"
        />

        <StatCard
          title={t('dashboard.cleanupsInProgress')}
          value={cleanupsInProgress}
          subtitle={t('dashboard.inProgressSub')}
          icon={Truck}
          colorClass="bg-indigo-50 text-indigo-700 border-indigo-200"
        />

        <StatCard
          title={t('dashboard.verifiedResolved')}
          value={resolvedIncidents}
          subtitle={t('dashboard.completionSub', { rate: analytics?.completionRatePercent ?? 0 })}
          icon={CheckCircle2}
          colorClass="bg-emerald-50 text-emerald-700 border-emerald-200"
        />

        <StatCard
          title={t('dashboard.potentialHotspots')}
          value={hotspots.length}
          subtitle={t('dashboard.hotspotsSub')}
          icon={MapPin}
          colorClass="bg-rose-50 text-rose-700 border-rose-200"
        />
      </div>

      {/* Resident Cleanup Tracking (immediately visible after StatCards) */}
      {user?.role === 'resident' && (
        <ResidentCleanupTrackingSection onSelectIncident={setSelectedIncident} />
      )}

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryDistributionChart incidents={realIncidents} />
        <MonthlyTrendsChart data={analytics?.monthlyTrends || []} />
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

      {/* Officer & Admin Follow-Up Sections */}
      {user?.role === 'officer' && (
        <FollowUpRequestsSection
          mode="officer"
          onInspectIncident={setSelectedIncident}
        />
      )}
      {user?.role === 'admin' && (
        <FollowUpRequestsSection
          mode="admin"
          onInspectIncident={setSelectedIncident}
        />
      )}

      {/* Incident Detail Modal */}
      <IncidentDetailModal
        isOpen={!!selectedIncident}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />
    </div>
  )
}
