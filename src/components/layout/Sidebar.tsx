import React from 'react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard,
  PlusCircle,
  MapPin,
  ClipboardList,
  CheckCircle2,
  BarChart3,
  Settings,
  Leaf,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useIncidents } from '../../context/IncidentContext'

interface SidebarProps {
  onCloseMobile?: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user } = useAuth()
  const { incidents, backendConnected, refreshData } = useIncidents()
  const { t } = useTranslation()

  const isOfficerOrAdmin = user?.role === 'officer' || user?.role === 'admin'
  const isAdmin = user?.role === 'admin'

  const pendingVerificationCount = incidents.filter(
    (i) => i.status === 'Reported' || i.status === 'Under Verification'
  ).length

  const inProgressCount = incidents.filter(
    (i) => i.status === 'Cleanup In Progress'
  ).length

  const navItems = [
    {
      to: '/dashboard',
      label: t('nav.overview'),
      icon: LayoutDashboard,
      visible: true,
    },
    {
      to: '/report',
      label: t('nav.reportWaste'),
      icon: PlusCircle,
      badge: t('nav.intakeBadge'),
      badgeColor: 'bg-emerald-100 text-emerald-800',
      visible: true,
    },
    {
      to: '/map',
      label: t('nav.hotspotMap'),
      icon: MapPin,
      visible: true,
    },
    {
      to: '/incidents',
      label: isOfficerOrAdmin ? t('nav.incidentManagement') : t('nav.myReports'),
      icon: ClipboardList,
      count: pendingVerificationCount > 0 ? pendingVerificationCount : incidents.length,
      countAlert: pendingVerificationCount > 0,
      visible: true,
    },
    {
      to: '/cleanup',
      label: isOfficerOrAdmin ? t('nav.cleanupTracking') : t('nav.myCleanupTracking'),
      icon: CheckCircle2,
      count: isOfficerOrAdmin && inProgressCount > 0 ? inProgressCount : undefined,
      countAlert: isOfficerOrAdmin && inProgressCount > 0,
      visible: true,
    },
    {
      to: '/analytics',
      label: t('nav.impactAnalytics'),
      icon: BarChart3,
      visible: true,
    },
    {
      to: '/admin/users',
      label: t('nav.userManagement'),
      icon: Users,
      badge: t('enums.roles.admin'),
      badgeColor: 'bg-purple-100 text-purple-800',
      visible: isAdmin,
    },
    {
      to: '/settings',
      label: t('nav.settings'),
      icon: Settings,
      visible: true,
    },
  ].filter((item) => item.visible)

  return (
    <aside className="w-64 bg-[#143224] text-white flex flex-col h-full shrink-0 border-r border-[#1e4432] select-none">
      <div className="p-5 border-b border-[#204936]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-[#2d6a4f] flex items-center justify-center shadow-md shadow-emerald-950/40">
            <Leaf className="w-5 h-5 text-emerald-950 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-white tracking-tight flex items-center gap-1.5">
              EcoLink <span className="text-emerald-400 font-semibold">AI</span>
            </h1>
            <p className="text-[11px] text-emerald-200/80 leading-tight">
              {t('common.tagline')}
            </p>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-[#1e4432]/60 flex items-center justify-between text-[11px] gap-2">
          <span className="text-emerald-300/70 font-medium italic truncate">
            &ldquo;{t('common.motto')}&rdquo;
          </span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
            {user ? t(`enums.roles.${user.role}`) : ''}
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400/60">
          {t('nav.sectionTitle')}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#24523b] text-white shadow-xs font-semibold'
                    : 'text-emerald-100/80 hover:bg-[#1a3f2e] hover:text-white'
                }`
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 text-emerald-300 shrink-0" />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
              {item.count !== undefined && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-mono shrink-0 ${
                    item.countAlert
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-[#183929] text-emerald-300 border border-[#234d38]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </NavLink>
          )
        })}

        <div className="pt-4 mt-4 border-t border-[#1e4432]">
          <div className="p-3 rounded-lg bg-[#0e2419] border border-[#244c38] text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('nav.aiCardTitle')}</span>
            </div>
            <p className="text-[11px] text-emerald-200/70 leading-relaxed">
              {t('nav.aiCardDesc')}
            </p>
          </div>
        </div>
      </nav>

      <div className="p-3 border-t border-[#1e4432] bg-[#0f271c]">
        <button
          onClick={() => refreshData()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-200 hover:text-white bg-[#1a3f2e] hover:bg-[#23523b] rounded-lg transition-colors border border-[#2b5e45] cursor-pointer"
          title={t('common.syncBackend')}
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t('common.syncBackend')}</span>
        </button>
        <p className="text-[10px] text-center text-emerald-300/70 mt-2 font-mono">
          {backendConnected ? t('common.backendStatusOnline') : t('common.backendStatusOffline')}
        </p>
      </div>
    </aside>
  )
}
