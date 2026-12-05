import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FollowUpRequest,
  FollowUpStatus,
  WasteIncident,
} from '../../types/incident'
import { useIncidents } from '../../context/IncidentContext'
import { resolveMediaUrl } from '../../services/api'
import { Button } from '../common/Button'
import { AlertCircle, CheckCircle2, Eye, MessageSquare } from 'lucide-react'

interface FollowUpRequestsSectionProps {
  mode: 'officer' | 'admin'
  onInspectIncident: (incident: WasteIncident) => void
}

const STATUS_OPTIONS: FollowUpStatus[] = [
  'Pending',
  'Under Review',
  'Action Required',
  'Resolved',
  'Closed',
]

const STATUS_STYLE: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Review': 'bg-sky-50 text-sky-800 border-sky-200',
  'Action Required': 'bg-rose-50 text-rose-800 border-rose-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
}

export const FollowUpRequestsSection: React.FC<FollowUpRequestsSectionProps> = ({
  mode,
  onInspectIncident,
}) => {
  const { t } = useTranslation()
  const { followUps, followUpSummary, getIncidentById, updateFollowUp } =
    useIncidents()

  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [typeFilter, setTypeFilter] = useState<string>('All')
  const [incidentFilter, setIncidentFilter] = useState<string>('')
  const [dateFilter, setDateFilter] = useState<string>('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [nextStatus, setNextStatus] = useState<FollowUpStatus>('Under Review')
  const [responseNote, setResponseNote] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return followUps.filter((req) => {
      const matchStatus = statusFilter === 'All' || req.status === statusFilter
      const matchType = typeFilter === 'All' || req.requestType === typeFilter
      const matchInc =
        !incidentFilter.trim() ||
        req.incidentId.toLowerCase().includes(incidentFilter.trim().toLowerCase()) ||
        (req.incidentTitle || '').toLowerCase().includes(incidentFilter.trim().toLowerCase())
      const matchDate =
        !dateFilter || req.createdAt.slice(0, 10) === dateFilter
      return matchStatus && matchType && matchInc && matchDate
    })
  }, [followUps, statusFilter, typeFilter, incidentFilter, dateFilter])

  const startEdit = (req: FollowUpRequest) => {
    setEditingId(req.id)
    setNextStatus(req.status)
    setResponseNote(req.officerResponse || '')
    setError(null)
  }

  const handleSave = async (requestId: string) => {
    setSaving(true)
    setError(null)
    try {
      await updateFollowUp(requestId, {
        status: nextStatus,
        officerResponse: responseNote.trim() || undefined,
      })
      setEditingId(null)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update follow-up request.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#176B3A]" />
            <span>
              {mode === 'admin'
                ? t('followUp.adminSectionTitle')
                : t('followUp.officerSectionTitle')}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'admin'
              ? t('followUp.adminSectionSub')
              : t('followUp.officerSectionSub')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
            {t('enums.followUpStatus.Pending')}: {followUpSummary?.pending ?? 0}
          </span>
          <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
            {t('map.unresolved')} {followUpSummary?.unresolved ?? 0}
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
            {t('enums.followUpStatus.Resolved')}: {(followUpSummary?.resolved ?? 0) + (followUpSummary?.closed ?? 0)}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="p-3.5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
        <input
          type="text"
          value={incidentFilter}
          onChange={(e) => setIncidentFilter(e.target.value)}
          placeholder={t('incidents.searchPlaceholder')}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value="All">{t('map.allStatuses')}</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {t(`enums.followUpStatus.${s}`, { defaultValue: s })}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value="All">{t('common.all', { defaultValue: 'All' })}</option>
          <option value="delay_escalation">{t('enums.followUpType.delay_escalation')}</option>
          <option value="incomplete_cleanup">{t('enums.followUpType.incomplete_cleanup')}</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
        />
      </div>

      {error && (
        <div className="m-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400">
          {t('followUp.noMatching')}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((req) => {
            const linked = getIncidentById(req.incidentId)
            const evidenceSrc = resolveMediaUrl(req.evidencePath)
            const isEditing = editingId === req.id

            return (
              <div key={req.id} className="p-4 sm:p-5 text-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-800">{req.id}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      {t(`enums.followUpType.${req.requestType}`, { defaultValue: req.requestType })}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                        STATUS_STYLE[req.status] || STATUS_STYLE.Pending
                      }`}
                    >
                      {t(`enums.followUpStatus.${req.status}`, { defaultValue: req.status })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {linked && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onInspectIncident(linked)}
                        icon={<Eye className="w-3.5 h-3.5" />}
                      >
                        {t('followUp.inspectIncident')}
                      </Button>
                    )}
                    {!isEditing && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => startEdit(req)}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        {t('followUp.updateResolve')}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-9 space-y-1">
                    <div className="text-slate-500">
                      Incident: <strong className="font-mono text-slate-800">{req.incidentId}</strong>{' '}
                      — {req.incidentTitle} ({req.incidentLocation}) • Status:{' '}
                      <strong>{req.incidentStatus}</strong>
                    </div>
                    <div className="font-semibold text-slate-900">
                      Reason: {req.reason}
                    </div>
                    {req.description && (
                      <p className="text-slate-600">{req.description}</p>
                    )}
                    <div className="text-[11px] text-slate-400">
                      Resident: <strong>{req.residentName || 'Resident'}</strong> • Submitted{' '}
                      {new Date(req.createdAt).toLocaleString()}
                    </div>
                    {req.officerResponse && (
                      <div className="p-2.5 rounded-lg bg-[#F4FAF6] border border-[#CBE5D4] text-slate-800 mt-1">
                        <strong>Officer Response:</strong> {req.officerResponse}
                        {req.assignedOfficerName && (
                          <span className="text-slate-500 ml-2">
                            ({req.assignedOfficerName})
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {evidenceSrc && (
                    <div className="md:col-span-3">
                      <img
                        src={evidenceSrc}
                        alt="Resident follow-up evidence"
                        className="w-full h-24 rounded-lg object-cover border border-slate-200"
                      />
                    </div>
                  )}
                </div>

                {isEditing && (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {t('followUp.followUpStatusLabel')}
                        </label>
                        <select
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value as FollowUpStatus)}
                          className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {t(`enums.followUpStatus.${s}`, { defaultValue: s })}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {t('followUp.officerResponseLabel')}
                        </label>
                        <input
                          type="text"
                          value={responseNote}
                          onChange={(e) => setResponseNote(e.target.value)}
                          placeholder={t('followUp.officerResponsePlaceholder')}
                          className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        {t('common.cancel')}
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={saving}
                        disabled={saving}
                        onClick={() => handleSave(req.id)}
                      >
                        {t('followUp.saveUpdate')}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
