import React from 'react'
import { useTranslation } from 'react-i18next'
import { IncidentStatus, ActivityLogEntry } from '../../types/incident'
import { Check, Clock } from 'lucide-react'

interface CleanupTimelineProps {
  currentStatus: IncidentStatus
  activityLog?: ActivityLogEntry[]
}

const PIPELINE_STEPS: { status: IncidentStatus; label: string; desc: string }[] = [
  { status: 'Reported', label: 'Reported', desc: 'Intake & geotagging' },
  { status: 'Under Verification', label: 'Verification', desc: 'Protocol audit' },
  { status: 'Verified', label: 'Verified', desc: 'Site validated' },
  { status: 'Cleanup In Progress', label: 'Remediation', desc: 'Crews active' },
  { status: 'Resolved', label: 'Resolved', desc: 'Evidence certified' },
]

export const CleanupTimeline: React.FC<CleanupTimelineProps> = ({
  currentStatus,
  activityLog = [],
}) => {
  const { t } = useTranslation()
  const currentIndex = PIPELINE_STEPS.findIndex((s) => s.status === currentStatus)

  return (
    <div className="py-2">
      {/* Horizontal Step Tracker */}
      <div className="relative">
        <div className="hidden sm:block absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 relative z-10">
          {PIPELINE_STEPS.map((step, idx) => {
            const isCompleted = idx <= currentIndex
            const isCurrent = idx === currentIndex

            return (
              <div
                key={step.status}
                className={`flex flex-col items-center text-center p-3 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                    : isCompleted
                    ? 'bg-white border-emerald-200 text-slate-800'
                    : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#1b4332] text-white ring-4 ring-emerald-100'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isCompleted && !isCurrent ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <div className="text-xs font-bold text-slate-900">
                  {t(`enums.statuses.${step.status}`, { defaultValue: step.label })}
                </div>
                <div className="text-[10px] text-slate-500 hidden sm:block mt-0.5">
                  {t(`enums.residentTimeline.${step.status}`, { defaultValue: step.desc })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent Activity Log Snippet */}
      {activityLog.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            Audit Trail & Event Log ({activityLog.length} recorded events)
          </h5>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {activityLog.map((log) => (
              <div
                key={log.id}
                className="text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{log.action}</span>
                    {log.newStatus && (
                      <span className="text-[10px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-medium">
                        {t(`enums.statuses.${log.newStatus}`, { defaultValue: log.newStatus })}
                      </span>
                    )}
                  </div>
                  {log.notes && (
                    <p className="text-slate-600 text-[11px] mt-0.5 leading-snug">
                      {log.notes}
                    </p>
                  )}
                </div>

                <div className="text-right shrink-0 text-[11px] text-slate-500 font-mono">
                  <div>{log.actor} ({log.role})</div>
                  <div>{new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
