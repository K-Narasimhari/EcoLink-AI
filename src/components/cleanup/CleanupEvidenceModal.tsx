import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../common/Modal'
import { Button } from '../common/Button'
import { WasteIncident } from '../../types/incident'
import { useAuth } from '../../context/AuthContext'
import { useIncidents } from '../../context/IncidentContext'
import { resolveMediaUrl, uploadImageFile } from '../../services/api'
import { CheckCircle, Image as ImageIcon, ShieldCheck, Camera, AlertCircle } from 'lucide-react'

interface CleanupEvidenceModalProps {
  isOpen: boolean
  onClose: () => void
  incident: WasteIncident
}

export const CleanupEvidenceModal: React.FC<CleanupEvidenceModalProps> = ({
  isOpen,
  onClose,
  incident,
}) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { submitCleanupEvidence } = useIncidents()

  const [afterFile, setAfterFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(
    resolveMediaUrl(incident.afterImageUrl)
  )
  const [contractorOrCrew, setContractorOrCrew] = useState(
    incident.cleanupEvidence?.contractorOrCrew || 'District Rapid Response Clean Crew'
  )
  const [disposalMethod, setDisposalMethod] = useState(
    incident.cleanupEvidence?.disposalMethod || 'Municipal Sorting & Recycling Transfer'
  )
  const [reviewerConfirmed, setReviewerConfirmed] = useState(false)
  const [reviewerNotes, setReviewerNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 8 * 1024 * 1024) {
      setError('After-photo must be 8 MB or smaller.')
      return
    }
    setError(null)
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setAfterFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setError(null)

    try {
      let afterPhotoUrl = incident.afterImageUrl
      if (afterFile) {
        const uploaded = await uploadImageFile(afterFile)
        afterPhotoUrl = uploaded.url
      }

      await submitCleanupEvidence(
        incident.id,
        {
          afterPhotoUrl,
          contractorOrCrew,
          disposalMethod,
          completedAt: new Date().toISOString(),
        },
        reviewerConfirmed,
        reviewerNotes.trim() || 'Remediation before/after photos audited and verified.'
      )

      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save cleanup evidence.')
    } finally {
      setSubmitting(false)
    }
  }

  const beforeSrc = resolveMediaUrl(incident.imageUrl)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${t('cleanup.evidence')}: ${incident.id}`}
      subtitle={t('incidents.uploadAfterHint')}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Before and After Preview Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>{t('cleanup.beforeLabel')}</span>
              <span className="text-[10px] font-mono text-slate-400">{t('nav.intakeBadge')}</span>
            </div>
            <div className="h-44 rounded-md overflow-hidden bg-slate-200">
              {beforeSrc ? (
                <img src={beforeSrc} alt="Before cleanup" className="w-full h-full object-cover" />
              ) : (
                <div className="flex items-center justify-center h-full text-xs text-slate-400">
                  {t('incidents.noPhoto')}
                </div>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>{t('cleanup.afterLabel')}</span>
              <span className="text-[10px] font-mono text-emerald-600 font-semibold">{t('cleanup.evidence')}</span>
            </div>
            <div className="h-44 rounded-md overflow-hidden bg-slate-200 relative">
              {previewUrl ? (
                <img src={previewUrl} alt="After cleanup" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
                  <ImageIcon className="w-8 h-8 mb-1" />
                  <span>{t('incidents.noCleanupPhoto')}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            {t('incidents.afterPhoto')}
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition">
            <Camera className="w-3.5 h-3.5" />
            <span>{afterFile ? afterFile.name : t('incidents.attachEvidence')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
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

        {/* Reviewer Confirmation */}
        <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h5 className="font-bold text-emerald-950">Reviewer Protocol Sign-off</h5>
              <p className="text-emerald-900/90 text-[11px] leading-relaxed">
                Confirm evidence before marking this incident as <strong>Resolved</strong>.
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
                I certify that the site has been cleared and waste removed
              </span>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Site restored and disposal stream documented.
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
                placeholder="e.g. Visual clearance audit passed."
                className="w-full text-xs rounded-lg border border-emerald-300 bg-white p-2 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500">
            Acting User: <strong>{user?.fullName}</strong> ({user?.role})
          </span>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting}
              isLoading={submitting}
              icon={<CheckCircle className="w-4 h-4" />}
            >
              {reviewerConfirmed ? t('incidents.auditResolve') : t('incidents.attachEvidence')}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
