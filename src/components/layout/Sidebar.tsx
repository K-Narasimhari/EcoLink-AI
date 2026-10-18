import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  PlusCircle,
  MapPin,
  ClipboardList,
  CheckCircle2,
  BarChart3,
  Settings,
  Leaf,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { useIncidents } from '../../context/IncidentContext'

interface SidebarProps {
  onCloseMobile?: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { incidents, resetToDemoData } = useIncidents()

  const pendingVerificationCount = incidents.filter(
    (i) => i.status === 'Reported' || i.status === 'Under Verification'
  ).length

  const inProgressCount = incidents.filter(
    (i) => i.status === 'Cleanup In Progress'
  ).length

  const navItems = [
    {
      to: '/',
      label: 'Overview',
      icon: LayoutDashboard,
    },
    {
      to: '/report',
      label: 'Report Waste',
      icon: PlusCircle,
      badge: 'Intake',
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      to: '/map',
      label: 'Hotspot Map',
      icon: MapPin,
    },
    {
      to: '/incidents',
      label: 'Incident Management',
      icon: ClipboardList,
      count: pendingVerificationCount > 0 ? pendingVerificationCount : incidents.length,
      countAlert: pendingVerificationCount > 0,
    },
    {
      to: '/cleanup',
      label: 'Cleanup Tracking',
      icon: CheckCircle2,
      count: inProgressCount > 0 ? inProgressCount : undefined,
      countAlert: inProgressCount > 0,
    },
    {
      to: '/analytics',
      label: 'Impact Analytics',
      icon: BarChart3,
    },
    {
      to: '/settings',
      label: 'Settings',
      icon: Settings,
    },
  ]

  const handleReset = () => {
    if (window.confirm('Reset all demo data back to default simulated incidents?')) {
      resetToDemoData()
    }
  }

  return (
    <aside className="w-64 bg-[#143224] text-white flex flex-col h-full shrink-0 border-r border-[#1e4432] select-none">
      {/* Brand Header */}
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
              Smarter Waste Intelligence
            </p>
          </div>
        </div>

        {/* Tagline & Prototype indicator */}
        <div className="mt-3.5 pt-3 border-t border-[#1e4432]/60 flex items-center justify-between text-[11px]">
          <span className="text-emerald-300/70 font-medium italic truncate" title="Turning Waste Data into Smarter Action">
            "Waste Data into Action"
          </span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            Prototype
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400/60">
          Navigation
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
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-emerald-300" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
              {item.count !== undefined && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-mono ${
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

        {/* AI Waste Analysis Highlight Card */}
        <div className="pt-4 mt-4 border-t border-[#1e4432]">
          <div className="p-3 rounded-lg bg-[#0e2419] border border-[#244c38] text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>AI Classifier Ready</span>
            </div>
            <p className="text-[11px] text-emerald-200/70 leading-relaxed">
              Inference pipeline decoupled in prototype. Ready for model integration.
            </p>
          </div>
        </div>
      </nav>

      {/* Demo Data Reset Footer */}
      <div className="p-3 border-t border-[#1e4432] bg-[#0f271c]">
        <button
          onClick={handleReset}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-200 hover:text-white bg-[#1a3f2e] hover:bg-[#23523b] rounded-lg transition-colors border border-[#2b5e45] cursor-pointer"
          title="Reset incidents back to seed demo dataset"
        >
          <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Reset Demo Data</span>
        </button>
        <p className="text-[10px] text-center text-emerald-300/50 mt-2 font-mono">
          Demo Environment v1.0.0
        </p>
      </div>
    </aside>
  )
}
