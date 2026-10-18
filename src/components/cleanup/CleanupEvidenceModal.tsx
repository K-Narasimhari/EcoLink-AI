import React, { useState } from 'react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { WasteIncident } from '../../types/incident'
import { useIncidents } from '../../context/IncidentContext'
import { CheckCircle, Image as ImageIcon, ShieldCheck, Camera } from 'lucide-react'

interface CleanupEvidenceModalProps {
  isOpen: boolean
  onClose: () => void
  incident: WasteIncident
}

const SAMPLE_AFTER_PHOTOS = [
  {
    label: 'Clean Canal Shoreline',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Cleared Alleyway & Asphalt',
    url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Restored Park Edge',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80',
  },
]

export const CleanupEvidenceModal: React.FC<CleanupEvidenceModalProps> = ({
  isOpen,
  onClose,
  incident,
}) => {
  const { currentUser, submitCleanupEvidence, confirmCleanupResolution } = useIncidents()

  const [afterPhotoUrl, setAfterPhotoUrl] = useState(
    incident.afterImageUrl || SAMPLE_AFTER_PHOTOS[0].url
  )
  const [contractorOrCrew, setContractorOrCrew] = useState(
    incident.cleanupEvidence?.contractorOrCrew || 'District Rapid Response Clean Crew #3'
  )
  const [disposalMethod, setDisposalMethod] = useState(
    incident.cleanupEvidence?.disposalMethod || 'Municipal High-Value Sorting & Circular Recycler'
  )
  const [reviewerConfirmed, setReviewerConfirmed] = useState(false)
  const [reviewerNotes, setReviewerNotes] = useState('')

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setAfterPhotoUrl(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Submit the remediation evidence
    submitCleanupEvidence(incident.id, {
      afterPhotoUrl,
      contractorOrCrew,
      disposalMethod,
      completedAt: new Date().toISOString(),
    })

    // If reviewer checked confirmation, also resolve the incident
    if (reviewerConfirmed) {
      confirmCleanupResolution(
        incident.id,
        reviewerNotes.trim() || 'Remediation before/after photos visually audited and verified.'
      )
    }

    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Cleanup Remediation Evidence • ${incident.id}`}
      subtitle="Attach post-cleanup documentation and independent reviewer certification"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Before and After Preview Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>Before (Reported Incident)</span>
              <span className="text-[10px] font-mono text-slate-400">Baseline</span>
            </div>
            <div className="h-44 rounded-md overflow-hidden bg-slate-200">
              <img
                src={incident.imageUrl}
                alt="Before cleanup"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>After (Remediated Site)</span>
              <span className="text-[10px] font-mono text-emerald-600 font-semibold">Evidence</span>
            </div>
            <div className="h-44 rounded-md overflow-hidden bg-slate-200 relative">
              {afterPhotoUrl ? (
                <img
                  src={afterPhotoUrl}
                  alt="After cleanup"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
                  <ImageIcon className="w-8 h-8 mb-1" />
                  <span>No after photograph uploaded</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upload / Preset Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            Post-Remediation Photograph:
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition">
              <Camera className="w-3.5 h-3.5" />
              <span>Upload Custom Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <span className="text-[11px] text-slate-400">or use demo photo:</span>
            {SAMPLE_AFTER_PHOTOS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setAfterPhotoUrl(sample.url)}
                className={`text-[11px] px-2 py-1 rounded-md border transition cursor-pointer ${
                  afterPhotoUrl === sample.url
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-medium'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Remediation Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Dispatched Crew / Hauler:
            </label>
            <input
              type="text"
              value={contractorOrCrew}
              onChange={(e) => setContractorOrCrew(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Recovery / Diversion Method:
            </label>
            <input
              type="text"
              value={disposalMethod}
              onChange={(e) => setDisposalMethod(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:ring-1 focus:ring-emerald-600 focus:outline-none"
              required
            />
          </div>
        </div>

        {/* Reviewer Confirmation Requirement */}
        <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h5 className="font-bold text-emerald-950">Reviewer Protocol Sign-off</h5>
              <p className="text-emerald-900/90 text-[11px] leading-relaxed">
                Confirm evidence before marking this incident as <strong>Resolved</strong>. Requires verification of the cleared site to prevent prematurely closing active pollution sites.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white border border-emerald-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={reviewerConfirmed}
              onChange={(e) => setReviewerConfirmed(e.target.checked)}
              className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-semibold text-slate-800">
                I certify that the after-photograph confirms thorough waste removal
              </span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Site restored, no remaining hazardous debris, and disposal stream documented.
              </p>
            </div>
          </label>

          {reviewerConfirmed && (
            <div>
              <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                Quality Assurance Audit Notes:
              </label>
              <textarea
                rows={2}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder="e.g. Visual clearance audit passed. Weight slip verified by transfer station."
                className="w-full text-xs rounded-lg border border-emerald-300 bg-white p-2 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500">
            Acting User: <strong>{currentUser.name}</strong> ({currentUser.role})
          </span>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={<CheckCircle className="w-4 h-4" />}
            >
              {reviewerConfirmed ? 'Save Evidence & Mark Resolved' : 'Save Cleanup Evidence'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
