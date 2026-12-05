import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { useIncidents } from '../context/IncidentContext'
import { API_BASE_URL } from '../services/api'
import { Button } from '../components/common/Button'
import {
  User,
  Database,
  Cpu,
  Download,
  CheckCircle2,
  Code2,
  KeyRound,
  AlertCircle,
} from 'lucide-react'

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  officer: 'Municipal Officer',
  resident: 'Resident',
}

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation()
  const { user, changePassword } = useAuth()
  const { incidents, realIncidents, showDemoData, setShowDemoData, backendConnected } =
    useIncidents()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwSuccess, setPwSuccess] = useState<string | null>(null)

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwError(null)
    setPwSuccess(null)

    if (newPassword !== confirmPassword) {
      setPwError(t('auth.register.errMismatch'))
      return
    }
    setPwSaving(true)
    try {
      await changePassword(currentPassword, newPassword)
      setPwSuccess(t('settings.pwUpdated'))
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password.')
    } finally {
      setPwSaving(false)
    }
  }

  const handleExportData = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(incidents, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute(
      'download',
      `ecolink_incidents_export_${new Date().toISOString().slice(0, 10)}.json`
    )
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('settings.title')}
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            {t('settings.badge')}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('settings.subtitle')}
        </p>
      </div>

      {user?.mustChangePassword && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{t('settings.tempWarningTitle')}</p>
            <p className="mt-0.5">
              {t('settings.tempWarningDesc')}
            </p>
          </div>
        </div>
      )}

      {/* 1. Authenticated Account Profile */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">{t('settings.profileTitle')}</h3>
            <p className="text-xs text-slate-500">
              {t('settings.profileSub')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] uppercase font-semibold text-slate-500">{t('admin.colName')}</div>
            <div className="font-bold text-slate-900 mt-1">{user?.fullName}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] uppercase font-semibold text-slate-500">{t('admin.colEmail')}</div>
            <div className="font-mono text-slate-800 mt-1">{user?.email}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-[10px] uppercase font-semibold text-slate-500">{t('admin.colRole')}</div>
            <div className="font-bold text-[#176B3A] mt-1">
              {user ? t(`enums.roles.${user.role}`, { defaultValue: ROLE_LABELS[user.role] || user.role }) : '--'}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Change Password */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">{t('settings.changePwTitle')}</h3>
            <p className="text-xs text-slate-500">
              {t('settings.changePwSub')}
            </p>
          </div>
        </div>

        {pwError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{pwError}</span>
          </div>
        )}
        {pwSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{pwSuccess}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder={t('settings.currentPw')}
            className="text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={t('settings.newPw')}
            className="text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t('settings.confirmPw')}
            className="text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
          />
          <div className="sm:col-span-3 flex justify-end">
            <Button type="submit" variant="primary" size="sm" isLoading={pwSaving}>
              {t('settings.updatePw')}
            </Button>
          </div>
        </form>
      </div>

      {/* 3. Architecture & Data */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">{t('settings.backendTitle')}</h3>
            <p className="text-xs text-slate-500">
              Real reports persist in backend SQLite ({backendConnected ? 'Connected' : 'Offline'}) at{' '}
              <span className="font-mono">{API_BASE_URL || 'unconfigured'}</span>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-xs">
            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-emerald-800" />
              Frontend Stack
            </span>
            <p className="text-[11px] text-slate-500">
              React 19, TypeScript, Vite, Tailwind CSS, Leaflet GIS, OpenStreetMap, Recharts.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-xs">
            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-800" />
              Google Gemini AI Integration
            </span>
            <p className="text-[11px] text-slate-500">
              Waste image analysis runs exclusively on the FastAPI backend via Google Gemini Vision.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs pt-2 border-t border-slate-100">
          <div>
            <div className="font-semibold text-slate-800">
              Persisted Reports: {realIncidents.length} | Visible Total: {incidents.length}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Toggle sample demo records or export visible incidents as JSON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={showDemoData}
                onChange={(e) => setShowDemoData(e.target.checked)}
                className="rounded text-emerald-700"
              />
              <span className="text-slate-700 font-medium">{t('settings.showDemo')}</span>
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportData}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              {t('common.exportJson')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
