import React, { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { useIncidents } from '../context/IncidentContext'
import { IncidentTable } from '../components/incidents/IncidentTable'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { WasteIncident } from '../types/incident'
import { ShieldCheck, Download, Plus } from 'lucide-react'
import { Button } from '../components/common/Button'

export const IncidentManagementPage: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { incidents, getIncidentById } = useIncidents()
  const [searchParams, setSearchParams] = useSearchParams()
  const [modalIncidentId, setModalIncidentId] = useState<string | null>(null)

  const effectiveId = modalIncidentId ?? searchParams.get('id')
  const selectedIncident = effectiveId ? getIncidentById(effectiveId) || null : null

  const handleSelectIncident = (incident: WasteIncident) => {
    setModalIncidentId(incident.id)
  }

  const handleCloseModal = () => {
    setModalIncidentId(null)
    if (searchParams.get('id')) {
      setSearchParams({})
    }
  }

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(incidents, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `ecolink_incidents_demo_export_${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {t('incidents.title')}
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
              {t('incidents.badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('incidents.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportData}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            {t('common.exportJson')}
          </Button>

          <Link to="/report">
            <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
              {t('incidents.newReport')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Role notice */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700" />
          <span>
            {t('incidents.signedInAs')} <strong>{user?.fullName}</strong> ({t(`enums.roles.${user?.role || 'resident'}`, { defaultValue: user?.role || 'resident' })})
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          {user?.role === 'resident'
            ? t('incidents.residentNotice')
            : t('incidents.officerNotice')}
        </span>
      </div>

      {/* Main Table */}
      <IncidentTable
        incidents={incidents}
        onSelectIncident={handleSelectIncident}
        initialSelectedId={searchParams.get('id') || undefined}
      />

      {/* Incident Detail Modal */}
      <IncidentDetailModal
        isOpen={!!selectedIncident}
        onClose={handleCloseModal}
        incident={selectedIncident}
      />
    </div>
  )
}
