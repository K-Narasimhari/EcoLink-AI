import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { WasteIncident, IncidentStatus, FollowUpRequestType } from '../../types/incident'
import { useAuth } from '../../context/AuthContext'
import { useIncidents } from '../../context/IncidentContext'
import { resolveMediaUrl } from '../../services/api'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge'
import { AiAnalysisPanel } from '../ai/AiAnalysisPanel'
import { CleanupTimeline } from '../cleanup/CleanupTimeline'
import { VerificationChecklistModal } from '../cleanup/VerificationChecklistModal'
import { CleanupEvidenceModal } from '../cleanup/CleanupEvidenceModal'
import { FollowUpRequestModal } from '../cleanup/FollowUpRequestModal'
import {
  MapPin,
  User,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Flag,
} from 'lucide-react'

interface IncidentDetailModalProps {
  isOpen: boolean
  onClose: () => void
  incident: WasteIncident | null
}

export const IncidentDetailModal: React.FC<IncidentDetailModalProps> = ({
  isOpen,
  onClose,
  incident,
}) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { updateIncidentStatus, followUps } = useIncidents()
  const isOfficerOrAdmin = user?.role === 'officer' || user?.role === 'admin'
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [showEvidenceModal, setShowEvidenceModal] = useState(false)
  const [followUpModalType, setFollowUpModalType] = useState<FollowUpRequestType | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  if (!incident) return null

  const isOwnedByResident =
    user?.role === 'resident' &&
    !incident.isDemoData &&
    incident.reporterUserId === user.id

  const activeDelayRequest = followUps.find(
    (f) =>
      f.incidentId === incident.id &&
      f.requestType === 'delay_escalation' &&
      f.status !== 'Resolved' &&
      f.status !== 'Closed'
  )
  const activeIncompleteRequest = followUps.find(
    (f) =>
      f.incidentId === incident.id &&
      f.requestType === 'incomplete_cleanup' &&
      f.status !== 'Resolved' &&
      f.status !== 'Closed'
  )

  const beforeImgSrc = resolveMediaUrl(incident.imageUrl)
  const afterImgSrc = resolveMediaUrl(incident.afterImageUrl)

  const handleQuickStatusChange = async (newStatus: IncidentStatus) => {
    setActionError(null)
    if (newStatus === 'Verified') {
      setShowVerifyModal(true)
      return
    }
    if (newStatus === 'Resolved') {
      setShowEvidenceModal(true)
      return
    }

    setUpdating(true)
    try {
      await updateIncidentStatus(incident.id, newStatus, `Status moved to ${newStatus}`)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update status.')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={t('incidents.detailTitle', { id: incident.id })}
        subtitle={`${incident.locationName} • ${new Date(incident.reportedAt).toLocaleDateString()}`}
        maxWidth="3xl"
      >
        <div className="space-y-6">
          {/* Top badges and title */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                {incident.id}
              </span>
              <CategoryBadge category={incident.category} />
              <PriorityBadge priority={incident.priority} />
              <StatusBadge status={incident.status} />
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  incident.isDemoData
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {incident.isDemoData ? 'Demo Sample (Read-Only)' : 'Persisted Record'}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {incident.title}
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {incident.description}
            </p>
          </div>

          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Location & Reporter Info Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="font-semibold">{incident.locationName}</span>
              </div>
              <div className="text-slate-500 font-mono text-[11px] pl-5">
                Coords: {incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}
                {incident.gpsAccuracyMeters ? ` (±${Math.round(incident.gpsAccuracyMeters)}m)` : ''}
                {incident.zoneName ? ` • ${incident.zoneName}` : ''}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-700">
                <User className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  Reported by: <strong>{incident.reporterName}</strong>
                </span>
              </div>
              <div className="text-slate-500 text-[11px] pl-5">
                {incident.reporterContact || 'Community Member'} •{' '}
                {new Date(incident.reportedAt).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Media / Photographs Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  {t('incidents.intakePhoto')}
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  {t('nav.intakeBadge')}
                </span>
              </div>
              {beforeImgSrc ? (
                <div className="h-48 rounded-lg overflow-hidden bg-slate-100">
                  <img
                    src={beforeImgSrc}
                    alt={incident.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center bg-slate-100 rounded-lg text-xs text-slate-400">
                  {t('incidents.noPhoto')}
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  {t('incidents.afterPhoto')}
                </span>
                {incident.cleanupEvidence?.verifiedByReviewer ? (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">
                    Verified Clean
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                    {afterImgSrc ? 'Pending Sign-off' : 'Awaiting Cleanup'}
                  </span>
                )}
              </div>
              {afterImgSrc ? (
                <div className="h-48 rounded-lg overflow-hidden bg-slate-100">
                  <img
                    src={afterImgSrc}
                    alt="After cleanup"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-48 flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-lg text-xs text-slate-500 p-4 text-center">
                  <p className="font-medium">{t('incidents.noCleanupPhoto')}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {t('incidents.uploadAfterHint')}
                  </p>
                  {!incident.isDemoData && isOfficerOrAdmin && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-3"
                      onClick={() => setShowEvidenceModal(true)}
                    >
                      {t('incidents.attachEvidence')}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Saved AI Waste Analysis Module (if AI mode was used) */}
          <AiAnalysisPanel
            imageUrl={beforeImgSrc}
            reportedCategory={incident.category}
            verificationStatus={incident.verificationStatus}
            analysisResult={incident.aiAnalysis || null}
            reportingMode={incident.reportingMode || 'direct'}
          />

          {/* Status Progression & Controls */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {t('incidents.progressionTitle')}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {t('incidents.signedInAs')} <strong>{user?.fullName}</strong> ({t(`enums.roles.${user?.role || 'resident'}`, { defaultValue: user?.role || 'resident' })})
                </p>
              </div>

              {!incident.isDemoData && isOfficerOrAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  {incident.status === 'Reported' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={updating}
                      onClick={() => handleQuickStatusChange('Under Verification')}
                    >
                      {t('incidents.startVerification')}
                    </Button>
                  )}

                  {incident.status !== 'Verified' && incident.status !== 'Resolved' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={updating}
                      icon={<FileCheck className="w-3.5 h-3.5" />}
                      onClick={() => setShowVerifyModal(true)}
                    >
                      {t('incidents.verifyProtocol')}
                    </Button>
                  )}

                  {incident.status === 'Verified' && (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={updating}
                      onClick={() => handleQuickStatusChange('Cleanup In Progress')}
                    >
                      {t('incidents.dispatchCrew')}
                    </Button>
                  )}

                  {(incident.status === 'Cleanup In Progress' ||
                    incident.status === 'Verified') && (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={updating}
                      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      onClick={() => setShowEvidenceModal(true)}
                    >
                      {t('incidents.auditResolve')}
                    </Button>
                  )}
                </div>
              )}

              {isOwnedByResident && (
                <div className="flex flex-wrap items-center gap-2">
                  {incident.status !== 'Resolved' ? (
                    activeDelayRequest ? (
                      <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                        {t('followUp.delayBadge', { status: t(`enums.followUpStatus.${activeDelayRequest.status}`, { defaultValue: activeDelayRequest.status }) })}
                      </span>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Clock className="w-3.5 h-3.5" />}
                        onClick={() => setFollowUpModalType('delay_escalation')}
                      >
                        {t('followUp.raiseDelayBtn')}
                      </Button>
                    )
                  ) : activeIncompleteRequest ? (
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
                      {t('followUp.incompleteBadge', { status: t(`enums.followUpStatus.${activeIncompleteRequest.status}`, { defaultValue: activeIncompleteRequest.status }) })}
                    </span>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Flag className="w-3.5 h-3.5 text-rose-600" />}
                      onClick={() => setFollowUpModalType('incomplete_cleanup')}
                    >
                      {t('followUp.reportIncompleteBtn')}
                    </Button>
                  )}
                </div>
              )}
            </div>

            <CleanupTimeline
              currentStatus={incident.status}
              activityLog={incident.activityLog}
            />
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose}>
              {t('incidents.closeDetails')}
            </Button>
          </div>
        </div>
      </Modal>

      <VerificationChecklistModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        incident={incident}
      />

      <CleanupEvidenceModal
        isOpen={showEvidenceModal}
        onClose={() => setShowEvidenceModal(false)}
        incident={incident}
      />

      {followUpModalType && (
        <FollowUpRequestModal
          isOpen={!!followUpModalType}
          onClose={() => setFollowUpModalType(null)}
          incident={incident}
          requestType={followUpModalType}
        />
      )}
    </>
  )
}
