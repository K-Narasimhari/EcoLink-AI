import React, { useState } from 'react'
import { Sparkles, AlertCircle, Cpu, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react'
import { HumanVerificationStatus, WasteCategory } from '../../types/incident'

interface AiAnalysisPanelProps {
  imageUrl?: string
  reportedCategory?: WasteCategory
  verificationStatus?: HumanVerificationStatus
  compact?: boolean
}

export const AiAnalysisPanel: React.FC<AiAnalysisPanelProps> = ({
  imageUrl,
  reportedCategory,
  verificationStatus = 'Pending Review',
  compact: _compact = false,
}) => {
  const [showDocs, setShowDocs] = useState(false)

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-[#143224] p-4 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-white">AI Waste Analysis Module</h4>
            <p className="text-[11px] text-emerald-200/80">Computer Vision Hotspot Intelligence</p>
          </div>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold uppercase">
          Model Not Connected
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Mandatory Requirement Notice */}
        <div className="p-3.5 rounded-lg bg-amber-50/80 border border-amber-200 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <p className="font-semibold text-amber-950">Prototype Integration Notice</p>
            <p className="mt-0.5 leading-relaxed">
              <strong>AI analysis is not connected yet. This prototype is ready for model integration.</strong>
            </p>
            <p className="text-[11px] text-amber-800/90 mt-1">
              To preserve scientific integrity, simulated predictions and fabricated confidence scores are strictly omitted until a validated waste classification neural model is deployed.
            </p>
          </div>
        </div>

        {/* Status Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Inference Status
            </div>
            <div className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Awaiting Model Endpoint
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Predicted Waste Category
            </div>
            <div className="font-semibold text-slate-400 mt-1 italic">
              -- (Requires Connected Model)
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 text-[11px] font-medium uppercase tracking-wider">
              Model Confidence Score
            </div>
            <div className="font-semibold text-slate-400 mt-1 font-mono">
              N/A (Confidence not fabricated)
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
                Input Image Ready for Tensor Pipeline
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
              Model Integration Specification (REST / ONNX / FastAPI)
            </span>
            {showDocs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showDocs && (
            <div className="mt-3 p-3 bg-slate-900 text-slate-200 rounded-lg text-xs font-mono space-y-2">
              <p className="text-slate-400 text-[11px]">
                # Planned POST /api/v1/analyze-waste payload
              </p>
              <pre className="text-emerald-400 text-[11px] overflow-x-auto p-2 bg-slate-950 rounded">
{`{
  "image_url": "${imageUrl || 'https://api.ecolink.local/uploads/candidate.jpg'}",
  "coordinates": { "lat": 37.7785, "lng": -122.4172 },
  "expected_classes": ["Plastic", "E-Waste", "Construction", "Organic"]
}`}
              </pre>
              <p className="text-slate-400 text-[11px]">
                # Expected Output Schema:
              </p>
              <pre className="text-sky-300 text-[11px] overflow-x-auto p-2 bg-slate-950 rounded">
{`{
  "detected_category": "Plastic",
  "confidence": 0.942,
  "bounding_boxes": [[120, 45, 480, 520]],
  "model_version": "ecolink-yolov8x-waste-v1.2",
  "inference_latency_ms": 118
}`}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
