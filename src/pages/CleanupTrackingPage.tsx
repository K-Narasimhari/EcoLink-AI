import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { useIncidents } from '../context/IncidentContext'
import { WasteIncident, IncidentStatus } from '../types/incident'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { CleanupEvidenceModal } from '../components/cleanup/CleanupEvidenceModal'
import { VerificationChecklistModal } from '../components/cleanup/VerificationChecklistModal'
import { FollowUpRequestsSection } from '../components/cleanup/FollowUpRequestsSection'
import { ResidentCleanupTrackingSection } from '../components/cleanup/ResidentCleanupTrackingSection'
import { resolveMediaUrl } from '../services/api'
import {
  CheckCircle2,
  Clock,
  Truck,
  FileCheck,
  AlertCircle,
  Eye,
  Camera,
  Layers,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'

const PIPELINE_COLUMNS: { status: IncidentStatus; label: string; icon: any; color: string }[] = [
  { status: 'Reported', label: 'Reported', icon: Clock, color: 'border-slate-300 bg-slate-50 text-slate-700' },
  { status: 'Under Verification', label: 'Under Verification', icon: AlertCircle, color: 'border-amber-300 bg-amber-50 text-amber-800' },
  { status: 'Verified', label: 'Verified', icon: FileCheck, color: 'border-sky-300 bg-sky-50 text-sky-800' },
  { status: 'Cleanup In Progress', label: 'Cleanup In Progress', icon: Truck, color: 'border-indigo-300 bg-indigo-50 text-indigo-800' },
  { status: 'Resolved', label: 'Resolved', icon: CheckCircle2, color: 'border-emerald-300 bg-emerald-50 text-emerald-800' },
]

export const CleanupTrackingPage: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { incidents } = useIncidents()
  const [selectedIncident, setSelectedIncident] = useState<WasteIncident | null>(null)
  const [evidenceIncident, setEvidenceIncident] = useState<WasteIncident | null>(null)
  const [verifyIncident, setVerifyIncident] = useState<WasteIncident | null>(null)

  if (user?.role === 'resident') {
    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {t('cleanup.residentTitle')}
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
              {t('cleanup.residentBadge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('cleanup.residentSubtitle')}
          </p>
        </div>

        <ResidentCleanupTrackingSection onSelectIncident={setSelectedIncident} />

        <IncidentDetailModal
          isOpen={!!selectedIncident}
          onClose={() => setSelectedIncident(null)}
          incident={selectedIncident}
        />
      </div>
    )
  }

  // Incidents with both before and after images
  const resolvedWithPhotos = incidents.filter(
    (i) => i.status === 'Resolved' || i.afterImageUrl
  )

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('cleanup.officerTitle')}
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            {t('cleanup.officerBadge')}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('cleanup.officerSubtitle')}
        </p>
      </div>

      {/* Protocol Guard Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 flex items-start gap-3 shadow-2xs">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-emerald-950">
            {t('cleanup.governanceTitle')}
          </span>{' '}
          {t('cleanup.governanceDesc')}
        </div>
      </div>

      {/* Kanban Stage Pipeline */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-800" />
            <span>{t('cleanup.boardTitle')}</span>
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {t('cleanup.totalActive', { count: incidents.length })}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {PIPELINE_COLUMNS.map((col) => {
            const Icon = col.icon
            const columnIncidents = incidents.filter((i) => i.status === col.status)

            return (
              <div
                key={col.status}
                className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-full min-h-[420px]"
              >
                {/* Column Header */}
                <div className={`p-3 rounded-t-xl border-b ${col.color} flex items-center justify-between`}>
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Icon className="w-4 h-4" />
                    <span>{t(`enums.statuses.${col.status}`, { defaultValue: col.label })}</span>
                  </div>
                  <span className="font-mono text-xs px-2 py-0.5 bg-white/80 rounded-full font-bold">
                    {columnIncidents.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="p-2.5 flex-1 space-y-2.5 overflow-y-auto max-h-[580px] bg-slate-50/50">
                  {columnIncidents.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      {t('cleanup.emptyStage')}
                    </div>
                  ) : (
                    columnIncidents.map((incident) => (
                      <div
                        key={incident.id}
                        onClick={() => setSelectedIncident(incident)}
                        className="p-3 bg-white rounded-lg border border-slate-200 hover:border-emerald-500 shadow-2xs hover:shadow-xs transition cursor-pointer text-xs space-y-2"
                      >
                        {/* Mini image */}
                        {resolveMediaUrl(incident.imageUrl) && (
                          <div className="h-24 w-full rounded-md overflow-hidden bg-slate-100 relative">
                            <img
                              src={resolveMediaUrl(incident.imageUrl)}
                              alt={incident.title}
                              className="w-full h-full object-cover"
                            />
                            {incident.afterImageUrl && (
                              <span className="absolute bottom-1 right-1 bg-emerald-900/90 text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                                Has After Photo
                              </span>
                            )}
                          </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="font-mono font-bold text-[10px] text-slate-500">
                              {incident.id}
                            </span>
                            <PriorityBadge priority={incident.priority} />
                          </div>
                          <h5 className="font-semibold text-slate-900 line-clamp-2 leading-snug">
                            {incident.title}
                          </h5>
                        </div>

                        <div className="text-[11px] text-slate-500 truncate">
                          {incident.locationName}
                        </div>

                        {/* Quick Action Button according to stage */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <CategoryBadge category={incident.category} />

                          {!incident.isDemoData &&
                            (incident.status === 'Reported' || incident.status === 'Under Verification' ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setVerifyIncident(incident)
                                }}
                                className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer"
                              >
                                <span>{t('cleanup.verify')}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEvidenceIncident(incident)
                                }}
                                className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer"
                              >
                                <span>{t('cleanup.evidence')}</span>
                                <Camera className="w-3 h-3" />
                              </button>
                            ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Before & After Remediation Evidence Showcase */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-800" />
              <span>{t('cleanup.showcaseTitle')}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('cleanup.officerSubtitle')}
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
            {t('cleanup.documentedSites', { count: resolvedWithPhotos.length })}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resolvedWithPhotos.map((incident) => (
            <div
              key={incident.id}
              className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-slate-700">
                    {incident.id}
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 mt-0.5">
                    {incident.title}
                  </h4>
                </div>
                <StatusBadge status={incident.status} />
              </div>

              {/* Side-by-side Before and After */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                    {t('cleanup.beforeLabel')}
                  </div>
                  <div className="h-36 rounded-lg overflow-hidden bg-slate-200 border border-slate-200">
                    <img
                      src={resolveMediaUrl(incident.imageUrl)}
                      alt="Before cleanup"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div>
                  <div className="text-[10px] uppercase font-bold text-emerald-700 mb-1">
                    {t('cleanup.afterLabel')}
                  </div>
                  <div className="h-36 rounded-lg overflow-hidden bg-slate-200 border border-emerald-300">
                    {resolveMediaUrl(incident.afterImageUrl) ? (
                      <img
                        src={resolveMediaUrl(incident.afterImageUrl)}
                        alt="After cleanup"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400 p-2 text-center">
                        {t('cleanup.underway')}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Remediation specs */}
              {incident.cleanupEvidence && (
                <div className="text-[11px] text-slate-600 space-y-1 pt-2 border-t border-slate-200/60 font-mono">
                  {incident.cleanupEvidence.contractorOrCrew && (
                    <div>Crew: <strong>{incident.cleanupEvidence.contractorOrCrew}</strong></div>
                  )}
                  {incident.cleanupEvidence.disposalMethod && (
                    <div>Method: <strong>{incident.cleanupEvidence.disposalMethod}</strong></div>
                  )}
                  {incident.cleanupEvidence.reviewerComments && (
                    <div className="text-emerald-900 italic font-sans mt-1 bg-emerald-50 p-2 rounded border border-emerald-200">
                      QA Note: "{incident.cleanupEvidence.reviewerComments}"
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedIncident(incident)}
                >
                  <Eye className="w-3.5 h-3.5 mr-1" />
                  {t('cleanup.viewAudit')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Resident Follow-up Requests */}
      <FollowUpRequestsSection
        mode="officer"
        onInspectIncident={setSelectedIncident}
      />

      {/* Incident Detail Modal */}
      <IncidentDetailModal
        isOpen={!!selectedIncident}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />

      {/* Verification Protocol Modal */}
      {verifyIncident && (
        <VerificationChecklistModal
          isOpen={!!verifyIncident}
          onClose={() => setVerifyIncident(null)}
          incident={verifyIncident}
        />
      )}

      {/* Cleanup Evidence Modal */}
      {evidenceIncident && (
        <CleanupEvidenceModal
          isOpen={!!evidenceIncident}
          onClose={() => setEvidenceIncident(null)}
          incident={evidenceIncident}
        />
      )}
    </div>
  )
}
