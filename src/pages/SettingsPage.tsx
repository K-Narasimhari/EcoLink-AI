import React, { useState } from 'react'
import { useIncidents, DEMO_ROLES } from '../context/IncidentContext'
import { Button } from '../components/common/Button'
import {
  User,
  ShieldAlert,
  Database,
  Cpu,
  RotateCcw,
  Download,
  CheckCircle2,
  Code2,
} from 'lucide-react'

export const SettingsPage: React.FC = () => {
  const { currentUser, setCurrentUser, resetToDemoData, incidents } = useIncidents()
  const [savedNotice, setSavedNotice] = useState(false)

  const handleRoleChange = (roleName: string) => {
    const selected = DEMO_ROLES.find((r) => r.name === roleName)
    if (selected) {
      setCurrentUser(selected)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 3000)
    }
  }

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(incidents, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `ecolink_incidents_demo_export_${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Platform Settings & Prototype Specifications
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            Configuration
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Simulated user personas, prototype architecture boundaries, and local data store management.
        </p>
      </div>

      {savedNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Active demo persona switched successfully.</span>
        </div>
      )}

      {/* 1. Basic Profile & Role Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Demo User Persona</h3>
            <p className="text-xs text-slate-500">
              Switch roles to evaluate verification, reporting, and review privileges.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {DEMO_ROLES.map((role) => {
            const isSelected = currentUser.name === role.name
            return (
              <div
                key={role.name}
                onClick={() => handleRoleChange(role.name)}
                className={`p-4 rounded-xl border transition cursor-pointer text-xs space-y-1 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{role.role}</span>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  )}
                </div>
                <div className="font-medium text-slate-700">{role.name}</div>
                <div className="text-[11px] text-slate-500">{role.department}</div>
                <div className="text-[10px] text-slate-400 font-mono pt-1">
                  {role.jurisdiction}
                </div>
              </div>
            )
          })}
        </div>

        <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-600 flex items-center justify-between">
          <span>Active jurisdiction: <strong>{currentUser.jurisdiction}</strong></span>
          <span className="text-[11px] font-mono text-emerald-800 bg-emerald-100/60 px-2 py-0.5 rounded">
            Simulated Auth Session
          </span>
        </div>
      </div>

      {/* 2. Prototype Architecture & Limitations Notice */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
            <ShieldAlert className="w-4 h-4 text-emerald-800" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Prototype Information & Disclaimers</h3>
            <p className="text-xs text-slate-500">
              Technical implementation boundaries and security declarations.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
            <h5 className="font-bold text-amber-950 mb-1">
              No Production Security or Authentication Claimed
            </h5>
            <p className="text-[11px] leading-relaxed">
              This application is a <strong>front-end prototype</strong> for stakeholder concept validation.
              Authentication and role sessions are simulated locally for UX evaluation.
              Do not enter sensitive credentials, medical information, or private personal keys.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-emerald-800" />
                Frontend Stack
              </span>
              <p className="text-[11px] text-slate-500">
                React 19, TypeScript, Vite, Tailwind CSS, Leaflet GIS, OpenStreetMap, Recharts, Lucide Icons.
              </p>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-emerald-800" />
                AI Inference Decoupling
              </span>
              <p className="text-[11px] text-slate-500">
                AI analysis panel is architected and ready for PyTorch / ONNX / YOLO REST endpoint integration. No fake scores are generated.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Local Sandbox Storage Management */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Data Management</h3>
            <p className="text-xs text-slate-500">
              Incidents are persisted in browser localStorage with seed data fallback.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <div className="font-semibold text-slate-800">
              Active Storage: {incidents.length} Waste Incidents
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Reset to default seed dataset or export a portable JSON file.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportData}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Export JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (window.confirm('Reset all demo data back to default simulated incidents?')) {
                  resetToDemoData()
                }
              }}
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Reset to Demo Seed
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
