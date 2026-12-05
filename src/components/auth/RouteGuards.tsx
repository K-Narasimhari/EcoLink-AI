import React from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { UserRole } from '../../types/incident'

export const RequireAuth: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth()
  const { t } = useTranslation()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#176B3A]" />
          <span>{t('auth.verifyingSession')}</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <Outlet />
}

export const RequireRoles: React.FC<{
  allowedRoles: UserRole[]
  children: React.ReactNode
}> = ({ allowedRoles, children }) => {
  const { user } = useAuth()
  const { t } = useTranslation()

  if (!user || !allowedRoles.includes(user.role)) {
    const roleLabel = user ? t(`enums.roles.${user.role}`) : 'unknown'
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center max-w-lg mx-auto mt-10 space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          {t('auth.accessRestrictedTitle')}
        </h2>
        <p className="text-sm text-slate-600">
          {t('auth.accessRestrictedDesc', { role: roleLabel })}
        </p>
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#176B3A] hover:bg-[#12542D] text-white text-sm font-semibold transition-colors"
          >
            {t('auth.returnDashboard')}
          </Link>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
