import React, { useState, useMemo } from 'react'
import { WasteIncident, WasteCategory, IncidentStatus, IncidentPriority } from '../../types/incident'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge'
import { Search, Filter, ArrowUpDown, Eye, FileText } from 'lucide-react'
import { Button } from '../common/Button'

interface IncidentTableProps {
  incidents: WasteIncident[]
  onSelectIncident: (incident: WasteIncident) => void
  initialSelectedId?: string
}

export const IncidentTable: React.FC<IncidentTableProps> = ({
  incidents,
  onSelectIncident,
  initialSelectedId,
}) => {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<WasteCategory | 'All'>('All')
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'All'>('All')
  const [priorityFilter, setPriorityFilter] = useState<IncidentPriority | 'All'>('All')
  const [sortField, setSortField] = useState<'reportedAt' | 'priority' | 'status' | 'id'>('reportedAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  // Filter and sort incidents
  const filteredIncidents = useMemo(() => {
    return incidents
      .filter((inc) => {
        const matchesSearch =
          inc.title.toLowerCase().includes(search.toLowerCase()) ||
          inc.locationName.toLowerCase().includes(search.toLowerCase()) ||
          inc.id.toLowerCase().includes(search.toLowerCase()) ||
          inc.category.toLowerCase().includes(search.toLowerCase())

        const matchesCategory = categoryFilter === 'All' || inc.category === categoryFilter
        const matchesStatus = statusFilter === 'All' || inc.status === statusFilter
        const matchesPriority = priorityFilter === 'All' || inc.priority === priorityFilter

        return matchesSearch && matchesCategory && matchesStatus && matchesPriority
      })
      .sort((a, b) => {
        let comp = 0
        if (sortField === 'reportedAt') {
          comp = new Date(a.reportedAt).getTime() - new Date(b.reportedAt).getTime()
        } else if (sortField === 'id') {
          comp = a.id.localeCompare(b.id)
        } else if (sortField === 'priority') {
          const priorityWeights = { Critical: 4, High: 3, Medium: 2, Low: 1 }
          comp = priorityWeights[a.priority] - priorityWeights[b.priority]
        } else if (sortField === 'status') {
          comp = a.status.localeCompare(b.status)
        }
        return sortOrder === 'asc' ? comp : -comp
      })
  }, [incidents, search, categoryFilter, statusFilter, priorityFilter, sortField, sortOrder])

  const toggleSort = (field: 'reportedAt' | 'priority' | 'status' | 'id') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Top Filter and Search Bar */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search incidents by ID, title, zone, or keyword..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Quick Stats Pill */}
          <div className="text-xs text-slate-500 font-mono flex items-center gap-2">
            <span>Showing: <strong>{filteredIncidents.length}</strong> of <strong>{incidents.length}</strong> records</span>
          </div>
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold mr-1">
            <Filter className="w-3.5 h-3.5 text-emerald-800" />
            <span>Filter:</span>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 cursor-pointer"
          >
            <option value="All">All Categories</option>
            <option value="Plastic">Plastic</option>
            <option value="E-Waste">E-Waste</option>
            <option value="Mixed Waste">Mixed Waste</option>
            <option value="Organic Waste">Organic Waste</option>
            <option value="Construction Waste">Construction Waste</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Reported">Reported</option>
            <option value="Under Verification">Under Verification</option>
            <option value="Verified">Verified</option>
            <option value="Cleanup In Progress">Cleanup In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 cursor-pointer"
          >
            <option value="All">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {(search || categoryFilter !== 'All' || statusFilter !== 'All' || priorityFilter !== 'All') && (
            <button
              onClick={() => {
                setSearch('')
                setCategoryFilter('All')
                setStatusFilter('All')
                setPriorityFilter('All')
              }}
              className="text-emerald-700 hover:text-emerald-900 font-medium text-xs ml-2 cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table view */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
              <th
                onClick={() => toggleSort('id')}
                className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Incident ID</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="py-3 px-4">Report Title</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Location</th>
              <th
                onClick={() => toggleSort('reportedAt')}
                className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Report Date</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th
                onClick={() => toggleSort('priority')}
                className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Priority</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th
                onClick={() => toggleSort('status')}
                className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition"
              >
                <div className="flex items-center gap-1">
                  <span>Status</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="py-3 px-4">Verification</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredIncidents.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <FileText className="w-8 h-8 text-slate-300" />
                    <p className="font-medium text-slate-600">No matching waste incidents found</p>
                    <p className="text-xs text-slate-400">Try adjusting your keyword search or status filter.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredIncidents.map((incident) => {
                const isHighlighted = initialSelectedId === incident.id

                return (
                  <tr
                    key={incident.id}
                    onClick={() => onSelectIncident(incident)}
                    className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                      isHighlighted ? 'bg-emerald-50/60 ring-1 ring-emerald-500' : ''
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {incident.id}
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900 truncate" title={incident.title}>
                        {incident.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        By {incident.reporterName}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <CategoryBadge category={incident.category} />
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="truncate text-slate-700" title={incident.locationName}>
                        {incident.locationName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-600">
                      {new Date(incident.reportedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge priority={incident.priority} />
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={incident.status} />
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        incident.verificationStatus === 'Verified Legitimate'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-amber-50 text-amber-800'
                      }`}>
                        {incident.verificationStatus}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectIncident(incident)
                        }}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Manage
                      </Button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
