import React, { useState } from 'react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { WasteIncident, IncidentStatus } from '../../types/incident'
import { useIncidents } from '../../context/IncidentContext'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge'
import { AiAnalysisPanel } from '../ai/AiAnalysisPanel'
import { CleanupTimeline } from '../cleanup/CleanupTimeline'
import { VerificationChecklistModal } from '../cleanup/VerificationChecklistModal'
import { CleanupEvidenceModal } from '../cleanup/CleanupEvidenceModal'
import {
  MapPin,
  User,
  FileCheck,
  CheckCircle2,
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
  const { currentUser, updateIncidentStatus } = useIncidents()
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [showEvidenceModal, setShowEvidenceModal] = useState(false)
  const [statusNote, setStatusNote] = useState('')

  if (!incident) return null

  const handleQuickStatusChange = (newStatus: IncidentStatus) => {
    if (newStatus === 'Verified') {
      setShowVerifyModal(true)
      return
    }
    if (newStatus === 'Resolved') {
      setShowEvidenceModal(true)
      return
    }

    updateIncidentStatus(incident.id, newStatus, statusNote || `Status moved to ${newStatus}`)
    setStatusNote('')
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Incident Details: ${incident.id}`}
        subtitle={`${incident.locationName} • Reported on ${new Date(incident.reportedAt).toLocaleDateString()}`}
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
              <span className="text-[11px] font-mono bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                Demo Record
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {incident.title}
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {incident.description}
            </p>
          </div>

          {/* Location & Reporter Info Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="font-semibold">{incident.locationName}</span>
              </div>
              <div className="text-slate-500 font-mono text-[11px] pl-5">
                Coords: {incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)} ({incident.zoneName || 'Municipal District'})
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-700">
                <User className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>Reported by: <strong>{incident.reporterName}</strong></span>
              </div>
              <div className="text-slate-500 text-[11px] pl-5">
                {incident.reporterContact || 'Community Member'} • {new Date(incident.reportedAt).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Media / Photographs Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">Initial Incident Photograph</span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">Intake</span>
              </div>
              {incident.imageUrl ? (
                <div className="h-48 rounded-lg overflow-hidden bg-slate-100">
                  <img
                    src={incident.imageUrl}
                    alt={incident.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center bg-slate-100 rounded-lg text-xs text-slate-400">
                  No photograph attached
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">Remediation / After Photo</span>
                {incident.cleanupEvidence?.verifiedByReviewer ? (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">
                    Verified Clean
                  </span>
                ) : (
                  <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                    {incident.afterImageUrl ? 'Pending Sign-off' : 'Awaiting Cleanup'}
                  </span>
                )}
              </div>
              {incident.afterImageUrl ? (
                <div className="h-48 rounded-lg overflow-hidden bg-slate-100">
                  <img
                    src={incident.afterImageUrl}
                    alt="After cleanup"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-48 flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-lg text-xs text-slate-500 p-4 text-center">
                  <p className="font-medium">No cleanup photo yet</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Upload after-photograph to verify cleanup resolution.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => setShowEvidenceModal(true)}
                  >
                    Attach Cleanup Evidence
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* AI Waste Analysis Module */}
          <AiAnalysisPanel
            imageUrl={incident.imageUrl}
            reportedCategory={incident.category}
            verificationStatus={incident.verificationStatus}
          />

          {/* Status Progression & Controls */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Status Progression & Reviewer Actions
                </h4>
                <p className="text-[11px] text-slate-500">
                  Active role: <strong>{currentUser.name}</strong> ({currentUser.role})
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {incident.status !== 'Verified' && incident.status !== 'Resolved' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<FileCheck className="w-3.5 h-3.5" />}
                    onClick={() => setShowVerifyModal(true)}
                  >
                    Verify Protocol
                  </Button>
                )}

                {incident.status === 'Verified' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleQuickStatusChange('Cleanup In Progress')}
                  >
                    Dispatch Cleanup Crew
                  </Button>
                )}

                {(incident.status === 'Cleanup In Progress' || incident.status === 'Verified') && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    onClick={() => setShowEvidenceModal(true)}
                  >
                    Audit & Resolve
                  </Button>
                )}
              </div>
            </div>

            {/* Cleanup Pipeline Timeline */}
            <CleanupTimeline
              currentStatus={incident.status}
              activityLog={incident.activityLog}
            />
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close Details
            </Button>
          </div>
        </div>
      </Modal>

      {/* Sub-modals for protocol validation */}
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
    </>
  )
}
