import React from 'react'
import { IncidentPriority, IncidentStatus, WasteCategory } from '../../types/incident'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  size?: 'sm' | 'md'
  className?: string
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  const variantStyles = {
    default: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    success: 'bg-teal-50 text-teal-800 border-teal-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
    info: 'bg-sky-50 text-sky-800 border-sky-200',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  }

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 rounded-md font-medium border',
    md: 'text-xs px-2.5 py-1 rounded-full font-semibold border',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}>
      {children}
    </span>
  )
}

export const StatusBadge: React.FC<{ status: IncidentStatus }> = ({ status }) => {
  switch (status) {
    case 'Reported':
      return (
        <Badge variant="neutral">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          Reported
        </Badge>
      )
    case 'Under Verification':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          Under Verification
        </Badge>
      )
    case 'Verified':
      return (
        <Badge variant="info">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
          Verified
        </Badge>
      )
    case 'Cleanup In Progress':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          Cleanup In Progress
        </Badge>
      )
    case 'Resolved':
      return (
        <Badge variant="success">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          Resolved
        </Badge>
      )
    default:
      return <Badge variant="neutral">{status}</Badge>
  }
}

export const PriorityBadge: React.FC<{ priority: IncidentPriority }> = ({ priority }) => {
  switch (priority) {
    case 'Critical':
      return (
        <Badge variant="danger">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
          Critical
        </Badge>
      )
    case 'High':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
          High
        </Badge>
      )
    case 'Medium':
      return (
        <Badge variant="info">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
          Medium
        </Badge>
      )
    case 'Low':
      return (
        <Badge variant="neutral">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Low
        </Badge>
      )
    default:
      return <Badge variant="neutral">{priority}</Badge>
  }
}

export const CategoryBadge: React.FC<{ category: WasteCategory }> = ({ category }) => {
  const colors: Record<WasteCategory, string> = {
    Plastic: 'bg-blue-50 text-blue-700 border-blue-200',
    'E-Waste': 'bg-purple-50 text-purple-700 border-purple-200',
    'Mixed Waste': 'bg-stone-50 text-stone-700 border-stone-200',
    'Organic Waste': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Construction Waste': 'bg-amber-50 text-amber-700 border-amber-200',
    Other: 'bg-slate-50 text-slate-700 border-slate-200',
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${colors[category] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
      {category}
    </span>
  )
}
