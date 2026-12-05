import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { WasteIncident, VerificationEvidence } from '../../types/incident'
import { useAuth } from '../../context/AuthContext'
import { useIncidents } from '../../context/IncidentContext'
import { ShieldCheck, FileCheck, AlertCircle } from 'lucide-react'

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
  const { t } = useTranslation()
  const { user } = useAuth()
  const { verifyIncident } = useIncidents()

  const [checklist, setChecklist] = useState({
    photoReviewed: true,
    locationConfirmed: true,
    wasteCategoryConfirmed: true,
    safetyHazardsAssessed: false,
    disposalFacilityDesignated: false,
  })

  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const allChecked = Object.values(checklist).every(Boolean)

  const handleToggle = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!allChecked || submitting) return

    setSubmitting(true)
    setError(null)
    const evidence: VerificationEvidence = {
      verifiedBy: user?.fullName || 'Municipal Officer',
      checklist,
      notes: notes.trim() || 'All 5 protocol criteria verified in field inspection protocol.',
    }

    try {
      await verifyIncident(incident.id, evidence)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save verification.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${t('cleanup.verify')}: ${incident.id}`}
      subtitle={t('cleanup.governanceDesc')}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-900 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-950">
              {t('cleanup.governanceTitle')}
            </p>
            <p className="mt-0.5 leading-relaxed">
              {t('cleanup.governanceDesc')}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
          <div className="font-semibold text-slate-800">{incident.title}</div>
          <div className="text-slate-500">
            Location: <span className="text-slate-700 font-medium">{incident.locationName}</span>
          </div>
          <div className="text-slate-500">
            Category: <span className="text-slate-700 font-medium">{incident.category}</span> | Priority:{' '}
            <span className="text-slate-700 font-medium">{incident.priority}</span>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
            Verification Protocol Checklist (All required):
          </label>

          {[
            {
              key: 'photoReviewed' as const,
              title: '1. Photographic Evidence Corroboration',
              desc: 'Image preview matches report description and shows physical waste.',
            },
            {
              key: 'locationConfirmed' as const,
              title: '2. Geographic & Public Jurisdiction Confirmed',
              desc: `Coordinates (${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}) confirmed within municipal service sector.`,
            },
            {
              key: 'wasteCategoryConfirmed' as const,
              title: '3. Waste Classification & Contamination Check',
              desc: `Confirmed category (${incident.category}) and checked for secondary contaminants.`,
            },
            {
              key: 'safetyHazardsAssessed' as const,
              title: '4. Occupational Safety Hazards Assessed',
              desc: 'Evaluated sharp objects, slopes, fumes, or traffic safety for cleanup crew.',
            },
            {
              key: 'disposalFacilityDesignated' as const,
              title: '5. Certified Recovery / Disposal Facility Designated',
              desc: 'Assigned licensed handling partner or authorized municipal transfer facility.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition text-xs"
            >
              <input
                type="checkbox"
                checked={checklist[item.key]}
                onChange={() => handleToggle(item.key)}
                className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-500 h-4 w-4"
              />
              <div>
                <span className="font-semibold text-slate-800">{item.title}</span>
                <p className="text-slate-500 text-[11px] mt-0.5">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Reviewer Certification Notes:
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Visual confirmation completed by field inspector."
            className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="p-2.5 rounded-md bg-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
          <span>
            Reviewing Officer: <strong>{user?.fullName}</strong>
          </span>
          <span>
            Role: <strong>{user?.role}</strong>
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!allChecked || submitting}
            isLoading={submitting}
            icon={<FileCheck className="w-4 h-4" />}
          >
            {t('incidents.verifyProtocol')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
