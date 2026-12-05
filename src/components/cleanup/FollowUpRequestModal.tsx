import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { FollowUpRequestType, WasteIncident } from '../../types/incident'
import { useIncidents } from '../../context/IncidentContext'
import { uploadImageFile } from '../../services/api'
import { AlertCircle, Camera, CheckCircle2, Clock, Flag } from 'lucide-react'

interface FollowUpRequestModalProps {
  isOpen: boolean
  onClose: () => void
  incident: WasteIncident | null
  requestType: FollowUpRequestType
}

const DELAY_REASONS = [
  'Cleanup has not started',
  'Cleanup is taking longer than expected',
  'Waste is still accumulating',
  'No update received',
  'Other',
]

const INCOMPLETE_REASONS = [
  'Waste is still present',
  'Cleanup was only partially completed',
  'Waste has accumulated again at the same reported location',
]

export const FollowUpRequestModal: React.FC<FollowUpRequestModalProps> = ({
  isOpen,
  onClose,
  incident,
  requestType,
}) => {
  const { t } = useTranslation()
  const { createFollowUp } = useIncidents()
  const reasons =
    requestType === 'delay_escalation' ? DELAY_REASONS : INCOMPLETE_REASONS

  const [reason, setReason] = useState(reasons[0])
  const [description, setDescription] = useState('')
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submittedId, setSubmittedId] = useState<string | null>(null)

  useEffect(() => {
    setReason(requestType === 'delay_escalation' ? DELAY_REASONS[0] : INCOMPLETE_REASONS[0])
    setDescription('')
    setEvidenceFile(null)
    setPreviewUrl(null)
    setError(null)
    setSubmittedId(null)
  }, [incident?.id, requestType, isOpen])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  if (!incident) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 8 * 1024 * 1024) {
      setError('Evidence image must be 8 MB or smaller.')
      return
    }
    setError(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setEvidenceFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setError(null)
    try {
      let evidencePath: string | undefined
      if (evidenceFile) {
        const uploaded = await uploadImageFile(evidenceFile)
        evidencePath = uploaded.url
      }
      const created = await createFollowUp({
        incidentId: incident.id,
        requestType,
        reason,
        description: description.trim() || undefined,
        evidencePath,
      })
      setSubmittedId(created.id)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to submit follow-up request.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const isDelay = requestType === 'delay_escalation'

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isDelay ? t('followUp.modalDelayTitle') : t('followUp.modalIncompleteTitle')
      }
      subtitle={`${incident.id} • ${incident.locationName}`}
      maxWidth="lg"
    >
      {submittedId ? (
        <div className="space-y-4 text-center py-4">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#176B3A] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-900">
            {isDelay
              ? t('followUp.successDelayTitle')
              : t('followUp.successIncompleteTitle')}
          </h4>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {t('followUp.successDesc', { id: submittedId })}
          </p>
          <Button variant="primary" size="sm" onClick={onClose}>
            {t('followUp.done')}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-slate-700">{incident.id}</span>
              <span className="text-[11px] font-semibold text-slate-600">
                {t(`enums.statuses.${incident.status}`, { defaultValue: incident.status })}
              </span>
            </div>
            <div className="font-semibold text-slate-900">{incident.title}</div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              {isDelay ? t('followUp.delayReasonLabel') : t('followUp.incompleteReasonLabel')}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            >
              {reasons.map((r, idx) => {
                const translated = (t(isDelay ? 'followUp.delayReasons' : 'followUp.incompleteReasons', { returnObjects: true }) as string[])[idx] || r
                return (
                  <option key={r} value={r}>
                    {translated}
                  </option>
                )
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              {t('followUp.detailsLabel')}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isDelay
                  ? t('followUp.delayPlaceholder')
                  : t('followUp.incompletePlaceholder')
              }
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            />
          </div>

          {!isDelay && (
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                {t('followUp.photoLabel')}
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                <span>{evidenceFile ? evidenceFile.name : t('followUp.attachPhoto')}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {previewUrl && (
                <div className="h-32 w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={previewUrl}
                    alt="Incomplete cleanup evidence"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
              disabled={submitting}
              icon={isDelay ? <Clock className="w-3.5 h-3.5" /> : <Flag className="w-3.5 h-3.5" />}
            >
              {isDelay ? t('followUp.submitDelay') : t('followUp.submitIncomplete')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
