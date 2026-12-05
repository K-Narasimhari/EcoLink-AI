import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Recycle,
  Leaf,
  AlertTriangle,
  Trash2,
  Loader2,
  RefreshCw,
  Info,
  ShieldAlert,
  UploadCloud,
} from 'lucide-react'
import { HumanVerificationStatus, WasteAnalysisResult, WasteCategory } from '../../types/incident'

export interface AiAnalysisPanelProps {
  imageUrl?: string
  reportedCategory?: WasteCategory
  verificationStatus?: HumanVerificationStatus
  analysisResult?: WasteAnalysisResult | null
  isLoading?: boolean
  uploadProgress?: number
  error?: string | null
  onAnalyze?: () => void
  onSwitchToDirect?: () => void
  canAnalyze?: boolean
  reportingMode?: 'ai' | 'direct' | 'demo'
}

export const AiAnalysisPanel: React.FC<AiAnalysisPanelProps> = ({
  imageUrl,
  reportedCategory,
  verificationStatus = 'Pending Review',
  analysisResult,
  isLoading = false,
  uploadProgress = 0,
  error = null,
  onAnalyze,
  onSwitchToDirect,
  canAnalyze = false,
  reportingMode = 'ai',
}) => {
  const { t } = useTranslation()
  const hasConfidence =
    analysisResult !== null &&
    analysisResult !== undefined &&
    typeof analysisResult.confidence === 'number'
  const confidencePercent = hasConfidence
    ? Math.round((analysisResult!.confidence as number) * 100)
    : null

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#143224] p-4 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-white">
              {reportingMode === 'direct'
                ? t('ai.directTitle')
                : t('ai.geminiTitle')}
            </h4>
            <p className="text-[11px] text-emerald-200/80">
              {reportingMode === 'direct'
                ? t('ai.directSubtitle')
                : t('ai.geminiSubtitle')}
            </p>
          </div>
        </div>

        {reportingMode === 'direct' ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-700 text-slate-200 border border-slate-600 font-semibold uppercase">
            {t('ai.badgeBypassed')}
          </span>
        ) : isLoading ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-semibold uppercase flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            {t('ai.badgeAnalyzing')}
          </span>
        ) : analysisResult ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            {t('ai.badgeVerified')}
          </span>
        ) : error ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold uppercase">
            {t('ai.badgeUnavailable')}
          </span>
        ) : (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold uppercase">
            {t('ai.badgeReady')}
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Direct mode info */}
        {reportingMode === 'direct' && !analysisResult && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
            <UploadCloud className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">{t('ai.directActiveTitle')}</p>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                {t('ai.directActiveDesc')}
              </p>
            </div>
          </div>
        )}

        {/* Loading State Banner */}
        {isLoading && (
          <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 space-y-2">
            <div className="flex items-start gap-3">
              <Loader2 className="w-4 h-4 text-sky-600 animate-spin shrink-0 mt-0.5" />
              <div className="text-xs text-sky-900">
                <p className="font-semibold text-sky-950">
                  {t('ai.analyzingTitle')}
                </p>
                <p className="mt-0.5 leading-relaxed text-sky-800">
                  {t('ai.analyzingDesc')}
                </p>
              </div>
            </div>
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div className="w-full bg-sky-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-sky-600 h-1.5 rounded-full transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Error State Banner with Direct Upload Fallback */}
        {error && !isLoading && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 space-y-2.5">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 flex-1">
                <p className="font-semibold text-rose-950">
                  {t('ai.unavailableBanner')}
                </p>
                <p className="mt-1 text-[11px] text-rose-700">{error}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pl-7">
              {onAnalyze && canAnalyze && (
                <button
                  type="button"
                  onClick={onAnalyze}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-rose-300 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  {t('ai.retryGemini')}
                </button>
              )}
              {onSwitchToDirect && (
                <button
                  type="button"
                  onClick={onSwitchToDirect}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-700 text-[11px] font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <UploadCloud className="w-3 h-3" />
                  {t('ai.continueDirect')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Classification Result */}
        {analysisResult && !isLoading && (
          <>
            <div
              className={`p-3.5 rounded-lg border ${
                analysisResult.category === 'unknown'
                  ? 'bg-amber-50 border-amber-300'
                  : 'bg-emerald-50 border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`p-1 rounded-md text-white ${
                      analysisResult.category === 'unknown'
                        ? 'bg-amber-600'
                        : 'bg-emerald-600'
                    }`}
                  >
                    {analysisResult.category === 'unknown' ? (
                      <AlertCircle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {analysisResult.category === 'unknown'
                      ? t('ai.unclearImage')
                      : t('ai.identified', { item: analysisResult.item })}
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/80 text-slate-800 border border-slate-200 font-bold uppercase tracking-wider">
                  {analysisResult.category}
                </span>
              </div>

              {analysisResult.uncertainty_note && (
                <p className="text-[11px] text-amber-900 mt-2 leading-relaxed">
                  {analysisResult.uncertainty_note}
                </p>
              )}
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
                  {t('ai.accumulationPattern')}
                </div>
                <div className="font-semibold text-slate-800 mt-1 capitalize">
                  {analysisResult.accumulation_type
                    ? analysisResult.accumulation_type.replace('_', ' ')
                    : '--'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
                  {t('ai.modelConfidence')}
                </div>
                <div className="font-semibold mt-1">
                  {confidencePercent !== null ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-emerald-800 font-bold">{confidencePercent}%</span>
                        <span className="text-[10px] text-slate-400">
                          {analysisResult.model || 'Gemini'}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(5, confidencePercent))}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-slate-500 text-[11px] italic">
                      {t('ai.notSupported')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Material & Disposal Attributes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div
                className={`p-2.5 rounded-lg border flex items-center gap-2 text-xs font-medium ${
                  analysisResult.is_recyclable
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Recycle
                  className={`w-4 h-4 shrink-0 ${
                    analysisResult.is_recyclable ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">{t('ai.recyclable')}</div>
                  <span>{analysisResult.is_recyclable ? t('common.yes') : t('common.no')}</span>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-lg border flex items-center gap-2 text-xs font-medium ${
                  analysisResult.is_compostable
                    ? 'bg-green-50 border-green-200 text-green-900 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Leaf
                  className={`w-4 h-4 shrink-0 ${
                    analysisResult.is_compostable ? 'text-green-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">{t('ai.compostable')}</div>
                  <span>{analysisResult.is_compostable ? t('common.yes') : t('common.no')}</span>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-lg border flex items-center gap-2 text-xs font-medium ${
                  analysisResult.requires_special_disposal
                    ? 'bg-amber-50 border-amber-300 text-amber-950 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {analysisResult.requires_special_disposal ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <Trash2 className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">{t('ai.specialDisposal')}</div>
                  <span>
                    {analysisResult.requires_special_disposal
                      ? t('common.required')
                      : t('common.standard')}
                  </span>
                </div>
              </div>
            </div>

            {/* Environmental Concerns */}
            {analysisResult.environmental_concerns && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-950">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                  <span>{t('ai.concernsTitle')}</span>
                </div>
                <p className="text-amber-900 leading-relaxed text-[11px]">
                  {analysisResult.environmental_concerns}
                </p>
              </div>
            )}

            {/* Recommended Disposal */}
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                <Info className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('ai.disposalTitle')}</span>
              </div>
              <p className="text-emerald-900 leading-relaxed text-[11px]">
                {analysisResult.suggested_disposal_method}
              </p>
            </div>

            {/* Municipal Verification Disclaimer */}
            <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <span>
                {analysisResult.disclaimer ||
                  'AI observation only — requires human/municipal verification.'}
              </span>
              <span className="font-mono text-[10px] text-slate-600 shrink-0">
                Status: {verificationStatus}
              </span>
            </div>
          </>
        )}

        {/* Ready to Analyze Prompt */}
        {reportingMode === 'ai' && !analysisResult && !isLoading && !error && canAnalyze && onAnalyze && (
          <div className="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <p className="font-semibold">{t('ai.readyPromptTitle')}</p>
              <p className="text-[11px] text-emerald-800">
                {t('ai.readyPromptDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={onAnalyze}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t('ai.analyzeNow')}
            </button>
          </div>
        )}

        {/* Image Preview */}
        {imageUrl && (
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center justify-between">
              <span>{t('ai.selectedPhoto')}</span>
              {reportedCategory && (
                <span className="text-[11px] font-normal text-slate-500">
                  {t('report.categoryLabel')}:{' '}
                  <strong>
                    {t(`enums.categories.${reportedCategory}`, { defaultValue: reportedCategory })}
                  </strong>
                </span>
              )}
            </div>
            <div className="relative rounded-lg overflow-hidden bg-slate-200 max-h-52 flex items-center justify-center">
              <img
                src={imageUrl}
                alt="Selected waste incident"
                className="w-full h-48 object-cover rounded-md"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
