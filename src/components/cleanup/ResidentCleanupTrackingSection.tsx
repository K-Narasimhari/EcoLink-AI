import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FollowUpRequest,
  FollowUpRequestType,
  IncidentStatus,
  WasteIncident,
} from '../../types/incident'
import { useIncidents } from '../../context/IncidentContext'
import { resolveMediaUrl } from '../../services/api'
import { StatusBadge } from '../common/Badge'
import { Button } from '../common/Button'
import { FollowUpRequestModal } from './FollowUpRequestModal'
import {
  Check,
  Clock,
  Eye,
  Flag,
  MessageSquare,
} from 'lucide-react'

interface ResidentCleanupTrackingSectionProps {
  onSelectIncident: (incident: WasteIncident) => void
}

const TIMELINE_STAGES: {
  storedStatus: IncidentStatus
  displayLabel: string
}[] = [
  { storedStatus: 'Reported', displayLabel: 'Report Submitted' },
  { storedStatus: 'Under Verification', displayLabel: 'Under Review' },
  { storedStatus: 'Verified', displayLabel: 'Verified for Cleanup' },
  { storedStatus: 'Cleanup In Progress', displayLabel: 'Cleanup In Progress' },
  { storedStatus: 'Resolved', displayLabel: 'Cleanup Completed' },
]

const FOLLOWUP_BADGE: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Review': 'bg-sky-50 text-sky-800 border-sky-200',
  'Action Required': 'bg-rose-50 text-rose-800 border-rose-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
}

export const ResidentCleanupTrackingSection: React.FC<
  ResidentCleanupTrackingSectionProps
> = ({ onSelectIncident }) => {
  const { t } = useTranslation()
  const { realIncidents, followUps } = useIncidents()
  const [modalIncident, setModalIncident] = useState<WasteIncident | null>(null)
  const [modalType, setModalType] = useState<FollowUpRequestType>('delay_escalation')

  const getActiveRequest = (
    incidentId: string,
    type: FollowUpRequestType
  ): FollowUpRequest | undefined => {
    return followUps.find(
      (f) =>
        f.incidentId === incidentId &&
        f.requestType === type &&
        f.status !== 'Resolved' &&
        f.status !== 'Closed'
    )
  }

  const openModal = (incident: WasteIncident, type: FollowUpRequestType) => {
    setModalIncident(incident)
    setModalType(type)
  }

  return (
    <div className="space-y-6">
      {/* My Cleanup Tracking */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base text-slate-900">
              {t('cleanup.myTrackingTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('cleanup.myTrackingSub')}
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#EBF5EE] text-[#176B3A] font-semibold">
            {realIncidents.length}
          </span>
        </div>

        {realIncidents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            {t('cleanup.noReports')}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {realIncidents.map((inc) => {
              const currentIdx = TIMELINE_STAGES.findIndex(
                (s) => s.storedStatus === inc.status
              )
              const activeDelay = getActiveRequest(inc.id, 'delay_escalation')
              const activeIncomplete = getActiveRequest(inc.id, 'incomplete_cleanup')
              const latestOfficerLog = inc.activityLog.find(
                (l) => l.role === 'officer' || l.role === 'admin' || l.role === 'Municipal Officer'
              )
              const afterImg = resolveMediaUrl(inc.afterImageUrl)

              return (
                <div key={inc.id} className="p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {inc.id}
                        </span>
                        <StatusBadge status={inc.status} />
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 mt-1">
                        {inc.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {inc.locationName} • Submitted{' '}
                        {new Date(inc.reportedAt).toLocaleDateString()} • Updated{' '}
                        {new Date(inc.updatedAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectIncident(inc)}
                        icon={<Eye className="w-3.5 h-3.5" />}
                      >
                        {t('common.details')}
                      </Button>

                      {inc.status !== 'Resolved' ? (
                        activeDelay ? (
                          <span className="text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                            {t('followUp.delayBadge', { status: t(`enums.followUpStatus.${activeDelay.status}`, { defaultValue: activeDelay.status }) })}
                          </span>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openModal(inc, 'delay_escalation')}
                            icon={<Clock className="w-3.5 h-3.5" />}
                          >
                            {t('followUp.raiseDelayBtn')}
                          </Button>
                        )
                      ) : activeIncomplete ? (
                        <span className="text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
                          {t('followUp.incompleteBadge', { status: t(`enums.followUpStatus.${activeIncomplete.status}`, { defaultValue: activeIncomplete.status }) })}
                        </span>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openModal(inc, 'incomplete_cleanup')}
                          icon={<Flag className="w-3.5 h-3.5 text-rose-600" />}
                        >
                          {t('followUp.reportIncompleteBtn')}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Honest Progress Timeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {TIMELINE_STAGES.map((stage, idx) => {
                      const completed = idx <= currentIdx
                      const current = idx === currentIdx
                      return (
                        <div
                          key={stage.storedStatus}
                          className={`p-2.5 rounded-lg border text-center text-[11px] ${
                            current
                              ? 'bg-[#EBF5EE] border-[#176B3A] text-slate-900 font-bold'
                              : completed
                              ? 'bg-white border-emerald-200 text-slate-700 font-medium'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1 mb-0.5">
                            {completed && !current ? (
                              <Check className="w-3 h-3 text-[#176B3A]" />
                            ) : (
                              <span className="font-mono text-[10px]">{idx + 1}.</span>
                            )}
                            <span>{t(`enums.residentTimeline.${stage.storedStatus}`, { defaultValue: stage.displayLabel })}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Officer Remarks & Cleanup Evidence (when available) */}
                  {(latestOfficerLog?.notes ||
                    inc.verificationEvidence?.notes ||
                    inc.cleanupEvidence?.reviewerComments ||
                    afterImg) && (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        {(inc.cleanupEvidence?.reviewerComments ||
                          inc.verificationEvidence?.notes ||
                          latestOfficerLog?.notes) && (
                          <p className="text-slate-700">
                            <strong>{t('cleanup.officerUpdate')}</strong>{' '}
                            {inc.cleanupEvidence?.reviewerComments ||
                              inc.verificationEvidence?.notes ||
                              latestOfficerLog?.notes}
                          </p>
                        )}
                        {inc.cleanupEvidence?.completedAt && (
                          <p className="text-[11px] text-slate-500">
                            {t('cleanup.completedOn', { date: new Date(inc.cleanupEvidence.completedAt).toLocaleString() })}
                          </p>
                        )}
                      </div>

                      {afterImg && (
                        <img
                          src={afterImg}
                          alt="Cleanup evidence"
                          className="w-20 h-14 rounded-md object-cover border border-emerald-300 shrink-0"
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* My Follow-up Requests */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#176B3A]" />
              <span>{t('followUp.sectionTitleResident', { count: followUps.length })}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('followUp.sectionSubResident')}
            </p>
          </div>
        </div>

        {followUps.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            {t('followUp.noRequestsResident')}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {followUps.map((req) => (
              <div key={req.id} className="p-4 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-700">{req.id}</span>
                    <span className="font-mono text-slate-500">• {req.incidentId}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      {t(`enums.followUpType.${req.requestType}`, { defaultValue: req.requestType })}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                      FOLLOWUP_BADGE[req.status] || FOLLOWUP_BADGE.Pending
                    }`}
                  >
                    {t(`enums.followUpStatus.${req.status}`, { defaultValue: req.status })}
                  </span>
                </div>
                <div className="font-semibold text-slate-900">{req.reason}</div>
                {req.description && (
                  <p className="text-slate-600">{req.description}</p>
                )}
                {req.officerResponse && (
                  <div className="p-2.5 rounded-lg bg-[#F4FAF6] border border-[#CBE5D4] text-slate-800 mt-1">
                    <strong>Officer Response:</strong> {req.officerResponse}
                  </div>
                )}
                <div className="text-[11px] text-slate-400">
                  Submitted: {new Date(req.createdAt).toLocaleString()}
                  {req.resolvedAt &&
                    ` • Resolved: ${new Date(req.resolvedAt).toLocaleString()}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <FollowUpRequestModal
        isOpen={!!modalIncident}
        onClose={() => setModalIncident(null)}
        incident={modalIncident}
        requestType={modalType}
      />
    </div>
  )
}
