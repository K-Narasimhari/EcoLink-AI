import React, { useState } from 'react'
import {
  Sparkles,
  AlertCircle,
  Cpu,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Recycle,
  Leaf,
  AlertTriangle,
  Trash2,
  Loader2,
  RefreshCw,
  Info,
} from 'lucide-react'
import { HumanVerificationStatus, WasteCategory } from '../../types/incident'

export interface WasteAnalysisResult {
  category: string
  item: string
  is_recyclable: boolean
  is_compostable: boolean
  requires_special_disposal: boolean
  suggested_disposal_method: string
  confidence: number
}

export interface AiAnalysisPanelProps {
  imageUrl?: string
  reportedCategory?: WasteCategory
  verificationStatus?: HumanVerificationStatus
  compact?: boolean
  analysisResult?: WasteAnalysisResult | null
  isLoading?: boolean
  error?: string | null
  onAnalyze?: () => void
  canAnalyze?: boolean
}

export const AiAnalysisPanel: React.FC<AiAnalysisPanelProps> = ({
  imageUrl,
  reportedCategory,
  verificationStatus = 'Pending Review',
  compact: _compact = false,
  analysisResult,
  isLoading = false,
  error = null,
  onAnalyze,
  canAnalyze = false,
}) => {
  const [showDocs, setShowDocs] = useState(false)

  const confidencePercent = analysisResult
    ? Math.round(analysisResult.confidence * 100)
    : 0

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#143224] p-4 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-white">AI Waste Analysis Module</h4>
            <p className="text-[11px] text-emerald-200/80">Gemini 3.8 Flash Vision Intelligence</p>
          </div>
        </div>

        {isLoading ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-semibold uppercase flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            Analyzing...
          </span>
        ) : analysisResult ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Gemini Connected
          </span>
        ) : error ? (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold uppercase">
            Analysis Failed
          </span>
        ) : (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold uppercase">
            Awaiting Analysis
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Loading State Banner */}
        {isLoading && (
          <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 flex items-start gap-3">
            <Loader2 className="w-4 h-4 text-sky-600 animate-spin shrink-0 mt-0.5" />
            <div className="text-xs text-sky-900">
              <p className="font-semibold text-sky-950">Analyzing Photograph with Gemini AI...</p>
              <p className="mt-0.5 leading-relaxed text-sky-800">
                Evaluating visual waste signatures, material composition, recyclability criteria, and local disposal procedures.
              </p>
            </div>
          </div>
        )}

        {/* Error State Banner */}
        {error && !isLoading && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900 flex-1">
              <p className="font-semibold text-rose-950">AI Analysis Error</p>
              <p className="mt-0.5 leading-relaxed text-rose-800">{error}</p>
              {onAnalyze && canAnalyze && (
                <button
                  type="button"
                  onClick={onAnalyze}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-800 hover:text-rose-950 underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Try Again
                </button>
              )}
            </div>
          </div>
        )}

        {/* Success / Classification Overview */}
        {analysisResult && !isLoading && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-md bg-emerald-600 text-white">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold text-emerald-950">
                  Identified Item:{' '}
                  <span className="capitalize text-emerald-900 underline decoration-emerald-400">
                    {analysisResult.item}
                  </span>
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-bold uppercase tracking-wider">
                {analysisResult.category}
              </span>
            </div>
          </div>
        )}

        {/* Status Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Inference Status
            </div>
            <div className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5">
              {isLoading ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping" />
                  <span className="text-sky-700">Processing Tensor...</span>
                </>
              ) : analysisResult ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-emerald-800 font-bold">Classified (Gemini 3.8 Flash)</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Awaiting User Trigger</span>
                </>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Detected Waste Category
            </div>
            <div className="font-semibold mt-1">
              {analysisResult ? (
                <span className="capitalize text-slate-900 font-bold">
                  {analysisResult.category}
                </span>
              ) : (
                <span className="text-slate-400 italic">-- (Run Analysis)</span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Model Confidence Score
            </div>
            <div className="font-semibold mt-1">
              {analysisResult ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-800 font-bold">{confidencePercent}%</span>
                    <span className="text-[10px] text-slate-400">
                      {analysisResult.confidence.toFixed(3)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(10, confidencePercent))}%` }}
                    />
                  </div>
                </div>
              ) : (
                <span className="text-slate-400 italic">N/A</span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Human Verification Status
            </div>
            <div className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {verificationStatus}
            </div>
          </div>
        </div>

        {/* Waste Properties Badges (Recyclable / Compostable / Special Disposal) */}
        {analysisResult && (
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Material & Disposal Attributes
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* Recyclability */}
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
                <div className="truncate">
                  <div className="text-[10px] text-slate-500 uppercase tracking-tight">
                    Recyclable
                  </div>
                  <span>{analysisResult.is_recyclable ? 'Yes' : 'No'}</span>
                </div>
              </div>

              {/* Compostability */}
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
                <div className="truncate">
                  <div className="text-[10px] text-slate-500 uppercase tracking-tight">
                    Compostable
                  </div>
                  <span>{analysisResult.is_compostable ? 'Yes' : 'No'}</span>
                </div>
              </div>

              {/* Special Disposal */}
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
                <div className="truncate">
                  <div className="text-[10px] text-slate-500 uppercase tracking-tight">
                    Special Disposal
                  </div>
                  <span>
                    {analysisResult.requires_special_disposal ? 'Required' : 'Standard'}
                  </span>
                </div>
              </div>
            </div>

            {/* Suggested Disposal Guidance Box */}
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs space-y-1 mt-2">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                <Info className="w-3.5 h-3.5 text-emerald-700" />
                <span>Recommended Disposal Procedure</span>
              </div>
              <p className="text-emerald-900 leading-relaxed text-[11px]">
                {analysisResult.suggested_disposal_method}
              </p>
            </div>
          </div>
        )}

        {/* Ready to Analyze Prompt if not yet analyzed */}
        {!analysisResult && !isLoading && !error && canAnalyze && onAnalyze && (
          <div className="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <p className="font-semibold">Photograph Ready for Analysis</p>
              <p className="text-[11px] text-emerald-800">
                Run Gemini AI classification to identify material, recyclability, and disposal instructions.
              </p>
            </div>
            <button
              type="button"
              onClick={onAnalyze}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Analyze Now
            </button>
          </div>
        )}

        {/* Uploaded Photograph reference */}
        {imageUrl && (
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center justify-between">
              <span>Candidate Incident Photograph</span>
              {reportedCategory && (
                <span className="text-[11px] font-normal text-slate-500">
                  User Reported: <strong>{reportedCategory}</strong>
                </span>
              )}
            </div>
            <div className="relative rounded-lg overflow-hidden bg-slate-200 max-h-52 flex items-center justify-center">
              <img
                src={imageUrl}
                alt="Analyzed waste candidate"
                className="w-full h-48 object-cover rounded-md"
              />
              <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[10px] px-2 py-0.5 rounded font-mono">
                {analysisResult
                  ? `Identified: ${analysisResult.item}`
                  : 'Input Image Ready for Gemini Vision'}
              </div>
            </div>
          </div>
        )}

        {/* Expandable Model Interface Documentation */}
        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowDocs(!showDocs)}
            className="flex items-center justify-between w-full text-xs font-semibold text-[#1b4332] hover:text-[#2d6a4f] cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              Model Integration Specification (REST / FastAPI / Gemini 3.8 Flash)
            </span>
            {showDocs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showDocs && (
            <div className="mt-3 p-3 bg-slate-900 text-slate-200 rounded-lg text-xs font-mono space-y-2">
              <p className="text-slate-400 text-[11px]">
                # Active POST http://127.0.0.1:8000/api/v1/analyze-waste
              </p>
              <pre className="text-emerald-400 text-[11px] overflow-x-auto p-2 bg-slate-950 rounded">
{`Content-Type: multipart/form-data
Field Name: file (JPEG, PNG, WebP <= 8MB)
Model: gemini-3.8-flash`}
              </pre>
              <p className="text-slate-400 text-[11px]">
                # Structured Output Schema:
              </p>
              <pre className="text-sky-300 text-[11px] overflow-x-auto p-2 bg-slate-950 rounded">
{`{
  "category": "plastic" | "metal" | "organic" | ...,
  "item": "string",
  "is_recyclable": boolean,
  "is_compostable": boolean,
  "requires_special_disposal": boolean,
  "suggested_disposal_method": "string",
  "confidence": 0.0 - 1.0
}`}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
