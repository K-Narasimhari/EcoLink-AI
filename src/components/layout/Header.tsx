import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogOut, Menu, Plus, UserCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useIncidents } from '../../context/IncidentContext'
import { Button } from '../common/Button'
import { LanguageSelector } from '../common/LanguageSelector'

interface HeaderProps {
  onOpenMobile: () => void
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobile }) => {
  const { user, logout } = useAuth()
  const { backendConnected } = useIncidents()
  const { t } = useTranslation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              backendConnected
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                backendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />
            {backendConnected ? t('common.apiConnected') : t('common.backendOffline')}
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        <LanguageSelector compact />

        {user && (
          <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <UserCheck className="w-3.5 h-3.5 text-[#176B3A] shrink-0" />
            <span className="font-semibold text-slate-800 truncate max-w-[140px]">
              {user.fullName}
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#EBF5EE] text-[#176B3A] font-bold uppercase">
              {t(`enums.roles.${user.role}`)}
            </span>
          </div>
        )}

        <Link to="/report">
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            <span className="hidden sm:inline">{t('nav.reportWaste')}</span>
            <span className="sm:hidden">{t('nav.intakeBadge')}</span>
          </Button>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
          title={t('nav.logout')}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{t('nav.logout')}</span>
        </button>
      </div>
    </header>
  )
}
