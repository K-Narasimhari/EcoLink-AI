import React from 'react'
import { Link } from 'react-router-dom'
import { Menu, Plus, UserCheck } from 'lucide-react'
import { useIncidents, DEMO_ROLES } from '../../context/IncidentContext'
import { Button } from '../common/Button'

interface HeaderProps {
  onOpenMobile: () => void
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobile }) => {
  const { currentUser, setCurrentUser } = useIncidents()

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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Prototype Demo Environment
          </span>
          <span className="text-xs text-slate-500 hidden md:inline">
            • Synthetic data mode
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Role Selector */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
          <div className="flex items-center gap-1.5 px-2 text-slate-500 font-medium hidden sm:flex">
            <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>Role:</span>
          </div>
          <select
            value={currentUser.name}
            onChange={(e) => {
              const selected = DEMO_ROLES.find((r) => r.name === e.target.value)
              if (selected) setCurrentUser(selected)
            }}
            className="bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
            aria-label="Select Demo Role"
          >
            {DEMO_ROLES.map((role) => (
              <option key={role.name} value={role.name}>
                {role.role} ({role.name.split(' ')[0]})
              </option>
            ))}
          </select>
        </div>

        {/* Quick Report Waste Button */}
        <Link to="/report">
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            <span className="hidden sm:inline">Report Waste</span>
            <span className="sm:hidden">Report</span>
          </Button>
        </Link>
      </div>
    </header>
  )
}
