import React, { useState } from 'react'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { WasteIncident, VerificationEvidence } from '../../types/incident'
import { useIncidents } from '../../context/IncidentContext'
import { ShieldCheck, FileCheck } from 'lucide-react'

interface VerificationChecklistModalProps {
  isOpen: boolean
  onClose: () => void
  incident: WasteIncident
}

export const VerificationChecklistModal: React.FC<VerificationChecklistModalProps> = ({
  isOpen,
  onClose,
  incident,
}) => {
  const { currentUser, verifyIncident } = useIncidents()

  const [checklist, setChecklist] = useState({
    photoReviewed: true,
    locationConfirmed: true,
    wasteCategoryConfirmed: true,
    safetyHazardsAssessed: false,
    disposalFacilityDesignated: false,
  })

  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const allChecked = Object.values(checklist).every(Boolean)

  const handleToggle = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!allChecked) return

    setSubmitting(true)
    const evidence: VerificationEvidence = {
      verifiedBy: currentUser.name,
      checklist,
      notes: notes.trim() || 'All 5 protocol criteria verified in field inspection protocol.',
    }

    verifyIncident(incident.id, evidence)
    setSubmitting(false)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Verify Incident ${incident.id}`}
      subtitle="Multi-point protocol review before assigning status to Verified"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-900 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-950">
              Protocol Requirement (No One-Click Verification)
            </p>
            <p className="mt-0.5 leading-relaxed">
              In accordance with EcoLink AI governance guidelines, incidents cannot be marked verified solely by clicking a button. The reviewer must review photographic evidence, location bounds, and designate disposal facility safety.
            </p>
          </div>
        </div>

        {/* Incident Summary Card */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
          <div className="font-semibold text-slate-800">{incident.title}</div>
          <div className="text-slate-500">
            Location: <span className="text-slate-700 font-medium">{incident.locationName}</span>
          </div>
          <div className="text-slate-500">
            Reported Category: <span className="text-slate-700 font-medium">{incident.category}</span> | Priority: <span className="text-slate-700 font-medium">{incident.priority}</span>
          </div>
        </div>

        {/* Checklist */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
            Verification Protocol Checklist (All required):
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition text-xs">
            <input
              type="checkbox"
              checked={checklist.photoReviewed}
              onChange={() => handleToggle('photoReviewed')}
              className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-semibold text-slate-800">1. Photographic Evidence Corroboration</span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Image preview matches report description and shows un-tampered physical debris.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition text-xs">
            <input
              type="checkbox"
              checked={checklist.locationConfirmed}
              onChange={() => handleToggle('locationConfirmed')}
              className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-semibold text-slate-800">2. Geographic & Public Jurisdiction Confirmed</span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Coordinates ({incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}) confirmed within authorized municipal service sector.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition text-xs">
            <input
              type="checkbox"
              checked={checklist.wasteCategoryConfirmed}
              onChange={() => handleToggle('wasteCategoryConfirmed')}
              className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-semibold text-slate-800">3. Waste Classification & Contamination Check</span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Confirmed category ({incident.category}) and checked for leachate or secondary contaminants.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition text-xs">
            <input
              type="checkbox"
              checked={checklist.safetyHazardsAssessed}
              onChange={() => handleToggle('safetyHazardsAssessed')}
              className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-semibold text-slate-800">4. Occupational Safety Hazards Assessed</span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Evaluated sharp objects, steep slopes, chemical fumes, or traffic management requirements for cleanup crew.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition text-xs">
            <input
              type="checkbox"
              checked={checklist.disposalFacilityDesignated}
              onChange={() => handleToggle('disposalFacilityDesignated')}
              className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
            />
            <div>
              <span className="font-semibold text-slate-800">5. Certified Material Recovery / Disposal Facility Designated</span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Assigned licensed handling partner or authorized municipal recycling transfer facility.
              </p>
            </div>
          </label>
        </div>

        {/* Verification Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Reviewer Certification Notes:
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Visual confirmation completed by field inspector. Safe access secured via side gate."
            className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="p-2.5 rounded-md bg-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
          <span>Reviewing Officer: <strong>{currentUser.name}</strong></span>
          <span>Role: <strong>{currentUser.role}</strong></span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!allChecked || submitting}
            icon={<FileCheck className="w-4 h-4" />}
          >
            Confirm & Verify Incident
          </Button>
        </div>
      </form>
    </Modal>
  )
}
