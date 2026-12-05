import React, { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react'
import { AuthUser, WasteIncident } from '../types/incident'
import {
  adminCreateOfficerApi,
  adminListUsersApi,
  adminResetUserPasswordApi,
  adminUpdateUserStatusApi,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import { FollowUpRequestsSection } from '../components/cleanup/FollowUpRequestsSection'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { Button } from '../components/common/Button'

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  officer: 'Municipal Officer',
  resident: 'Resident',
}

export const AdminUsersPage: React.FC = () => {
  const { t } = useTranslation()
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<AuthUser[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Officer creation form
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [temporaryPassword, setTemporaryPassword] = useState('')
  const [creating, setCreating] = useState(false)

  // Admin password reset state
  const [resetTarget, setResetTarget] = useState<AuthUser | null>(null)
  const [resetPasswordVal, setResetPasswordVal] = useState('')
  const [resetting, setResetting] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState<WasteIncident | null>(null)

  const loadUsers = useCallback(async (query?: string) => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminListUsersApi(query)
      setUsers(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    loadUsers(search)
  }

  const handleCreateOfficer = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    setCreating(true)
    try {
      const created = await adminCreateOfficerApi({
        fullName: fullName.trim(),
        email: email.trim(),
        temporaryPassword,
      })
      setSuccessMsg(
        `Municipal Officer account created for ${created.email}. Share the temporary password securely; they will be prompted to change it on login.`
      )
      setFullName('')
      setEmail('')
      setTemporaryPassword('')
      await loadUsers(search)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create officer account.')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleStatus = async (target: AuthUser) => {
    setError(null)
    setSuccessMsg(null)
    try {
      const updated = await adminUpdateUserStatusApi(target.id, !target.isActive)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      setSuccessMsg(
        `Account ${updated.email} is now ${updated.isActive ? 'Active' : 'Deactivated'}.`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account status.')
    }
  }

  const handleAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetTarget) return
    setError(null)
    setSuccessMsg(null)
    setResetting(true)
    try {
      const updated = await adminResetUserPasswordApi(resetTarget.id, resetPasswordVal)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      setSuccessMsg(
        `Temporary password updated for ${updated.email}. They must change it after signing in.`
      )
      setResetTarget(null)
      setResetPasswordVal('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('admin.title')}
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            {t('admin.badge')}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('admin.subtitle')}
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Create Municipal Officer Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="p-2 rounded-lg bg-[#EBF5EE] text-[#176B3A] border border-[#CBE5D4]">
            <UserPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-sm text-slate-900">
              {t('admin.createTitle')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('admin.createSub')}
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateOfficer} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t('admin.fullName')}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Officer Marcus Reed"
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t('admin.email')}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="officer@municipality.gov"
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              {t('admin.tempPassword')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.value)}
              placeholder="Min 8 chars, upper, lower, digit"
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={creating}
            disabled={creating}
            icon={<UserPlus className="w-4 h-4" />}
          >
            {t('admin.createBtn')}
          </Button>
        </form>
      </div>

      {/* Admin Password Reset Inline Panel */}
      {resetTarget && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-950 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-700" />
              {t('admin.resetTitle', { email: resetTarget.email })}
            </span>
            <button
              type="button"
              onClick={() => {
                setResetTarget(null)
                setResetPasswordVal('')
              }}
              className="text-amber-800 hover:underline cursor-pointer"
            >
              {t('common.cancel')}
            </button>
          </div>

          <form onSubmit={handleAdminResetPassword} className="flex flex-col sm:flex-row gap-3">
            <input
              type="password"
              required
              minLength={8}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder={t('admin.tempPassword')}
              className="flex-1 text-xs rounded-lg border border-amber-300 bg-white p-2 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            />
            <Button type="submit" variant="primary" size="sm" isLoading={resetting}>
              {t('admin.setTempBtn')}
            </Button>
          </form>
        </div>
      )}

      {/* User Directory */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#176B3A]" />
            <h2 className="font-bold text-sm text-slate-900">
              {t('admin.directoryTitle', { count: users.length })}
            </h2>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('admin.searchPlaceholder')}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              {t('common.search')}
            </Button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">{t('admin.colName')}</th>
                <th className="py-3 px-4">{t('admin.colEmail')}</th>
                <th className="py-3 px-4">{t('admin.colRole')}</th>
                <th className="py-3 px-4">{t('admin.colStatus')}</th>
                <th className="py-3 px-4 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    {t('followUp.noMatching')}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUser?.id
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {u.fullName}
                        {u.mustChangePassword && (
                          <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            {t('admin.tempBadge')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">{u.email}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase border ${
                            u.role === 'admin'
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : u.role === 'officer'
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {t(`enums.roles.${u.role}`, { defaultValue: ROLE_LABELS[u.role] || u.role })}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                            u.isActive
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.isActive ? t('admin.active') : t('admin.deactivated')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setResetTarget(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-medium cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" />
                          {t('admin.resetPassword')}
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                              u.isActive
                                ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.isActive ? (
                              <>
                                <UserX className="w-3 h-3" />
                                {t('admin.deactivate')}
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3 h-3" />
                                {t('admin.reactivate')}
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Follow-up Request Monitoring */}
      <FollowUpRequestsSection
        mode="admin"
        onInspectIncident={setSelectedIncident}
      />

      <IncidentDetailModal
        isOpen={!!selectedIncident}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />
    </div>
  )
}
