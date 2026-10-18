import React, { createContext, useContext, useState, useEffect } from 'react'
import { WasteIncident, IncidentStatus, ActivityLogEntry, DemoUser, VerificationEvidence, CleanupEvidence } from '../types/incident'
import { SEED_INCIDENTS } from '../data/seedIncidents'

interface IncidentContextType {
  incidents: WasteIncident[]
  activeIncident: WasteIncident | null
  setActiveIncident: (incident: WasteIncident | null) => void
  currentUser: DemoUser
  setCurrentUser: (user: DemoUser) => void
  addIncident: (newIncidentData: Omit<WasteIncident, 'id' | 'reportedAt' | 'updatedAt' | 'activityLog' | 'isDemoData' | 'verificationStatus'>) => WasteIncident
  updateIncidentStatus: (id: string, newStatus: IncidentStatus, notes?: string) => void
  verifyIncident: (id: string, evidence: VerificationEvidence) => void
  submitCleanupEvidence: (id: string, evidence: CleanupEvidence) => void
  confirmCleanupResolution: (id: string, reviewerNotes: string) => void
  resetToDemoData: () => void
  getIncidentById: (id: string) => WasteIncident | undefined
}

const LOCAL_STORAGE_KEY = 'ecolink_incidents_demo_v1'

export const DEMO_ROLES: DemoUser[] = [
  {
    name: 'Inspector Marcus Reed',
    role: 'Municipal Officer',
    department: 'Dept. of Environmental Protection',
    jurisdiction: 'Metro Eco-District Operations',
  },
  {
    name: 'Audit Officer Rachel Kim',
    role: 'Cleanup Reviewer',
    department: 'Waste Quality Assurance Board',
    jurisdiction: 'Regional Oversight Office',
  },
  {
    name: 'Jordan Vance',
    role: 'Community Reporter',
    department: 'Civic Environmental Council',
    jurisdiction: 'Community Sector 3',
  },
]

const IncidentContext = createContext<IncidentContextType | undefined>(undefined)

export const IncidentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [incidents, setIncidents] = useState<WasteIncident[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
        }
      }
    } catch (e) {
      console.warn('Failed to parse cached incidents, using seed data:', e)
    }
    return SEED_INCIDENTS
  })

  const [currentUser, setCurrentUser] = useState<DemoUser>(DEMO_ROLES[0])
  const [activeIncident, setActiveIncident] = useState<WasteIncident | null>(null)

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(incidents))
    } catch (e) {
      console.error('Failed to save to localStorage:', e)
    }
  }, [incidents])

  const getIncidentById = (id: string) => {
    return incidents.find((inc) => inc.id === id)
  }

  const addIncident = (newIncidentData: Omit<WasteIncident, 'id' | 'reportedAt' | 'updatedAt' | 'activityLog' | 'isDemoData' | 'verificationStatus'>) => {
    const now = new Date().toISOString()
    const nextNum = incidents.length + 1
    const generatedId = `ECO-2026-${String(nextNum).padStart(3, '0')}`

    const initialLog: ActivityLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: now,
      action: 'Incident Reported',
      actor: currentUser.name,
      role: currentUser.role,
      notes: `Reported via EcoLink prototype web portal with initial triage metadata.`,
      newStatus: 'Reported',
    }

    const createdIncident: WasteIncident = {
      ...newIncidentData,
      id: generatedId,
      status: 'Reported',
      verificationStatus: 'Pending Review',
      reportedAt: now,
      updatedAt: now,
      activityLog: [initialLog],
      isDemoData: true,
    }

    setIncidents((prev) => [createdIncident, ...prev])
    return createdIncident
  }

  const updateIncidentStatus = (id: string, newStatus: IncidentStatus, notes?: string) => {
    const now = new Date().toISOString()
    setIncidents((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item

        const logEntry: ActivityLogEntry = {
          id: `log-${Date.now()}`,
          timestamp: now,
          action: `Status Changed to ${newStatus}`,
          actor: currentUser.name,
          role: currentUser.role,
          notes: notes || `Status updated during prototype simulation.`,
          previousStatus: item.status,
          newStatus: newStatus,
        }

        const updated: WasteIncident = {
          ...item,
          status: newStatus,
          updatedAt: now,
          activityLog: [logEntry, ...item.activityLog],
        }

        if (activeIncident?.id === id) {
          setActiveIncident(updated)
        }

        return updated
      })
    )
  }

  const verifyIncident = (id: string, evidence: VerificationEvidence) => {
    const now = new Date().toISOString()
    setIncidents((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item

        const logEntry: ActivityLogEntry = {
          id: `log-${Date.now()}`,
          timestamp: now,
          action: 'Incident Formally Verified',
          actor: currentUser.name,
          role: currentUser.role,
          notes: evidence.notes || 'Field verification checklist completed and signed off.',
          previousStatus: item.status,
          newStatus: 'Verified',
        }

        const updated: WasteIncident = {
          ...item,
          status: 'Verified',
          verificationStatus: 'Verified Legitimate',
          verificationEvidence: {
            ...evidence,
            verifiedBy: currentUser.name,
            verifiedAt: now,
          },
          updatedAt: now,
          activityLog: [logEntry, ...item.activityLog],
        }

        if (activeIncident?.id === id) {
          setActiveIncident(updated)
        }

        return updated
      })
    )
  }

  const submitCleanupEvidence = (id: string, evidence: CleanupEvidence) => {
    const now = new Date().toISOString()
    setIncidents((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item

        const logEntry: ActivityLogEntry = {
          id: `log-${Date.now()}`,
          timestamp: now,
          action: 'Cleanup Evidence Submitted',
          actor: currentUser.name,
          role: currentUser.role,
          notes: `After-photograph and remediation details submitted by ${evidence.contractorOrCrew || currentUser.name}. Awaiting QA confirmation.`,
          previousStatus: item.status,
          newStatus: item.status,
        }

        const updated: WasteIncident = {
          ...item,
          afterImageUrl: evidence.afterPhotoUrl || item.afterImageUrl,
          cleanupEvidence: {
            ...item.cleanupEvidence,
            ...evidence,
          },
          updatedAt: now,
          activityLog: [logEntry, ...item.activityLog],
        }

        if (activeIncident?.id === id) {
          setActiveIncident(updated)
        }

        return updated
      })
    )
  }

  const confirmCleanupResolution = (id: string, reviewerNotes: string) => {
    const now = new Date().toISOString()
    setIncidents((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item

        const logEntry: ActivityLogEntry = {
          id: `log-${Date.now()}`,
          timestamp: now,
          action: 'Cleanup Resolution Verified & Closed',
          actor: currentUser.name,
          role: currentUser.role,
          notes: reviewerNotes || 'Site photo cross-checked. Restoration verified.',
          previousStatus: item.status,
          newStatus: 'Resolved',
        }

        const updated: WasteIncident = {
          ...item,
          status: 'Resolved',
          cleanupEvidence: {
            ...item.cleanupEvidence,
            verifiedByReviewer: true,
            reviewerComments: reviewerNotes,
            completedAt: now,
          },
          updatedAt: now,
          activityLog: [logEntry, ...item.activityLog],
        }

        if (activeIncident?.id === id) {
          setActiveIncident(updated)
        }

        return updated
      })
    )
  }

  const resetToDemoData = () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY)
    setIncidents(SEED_INCIDENTS)
    setActiveIncident(null)
  }

  return (
    <IncidentContext.Provider
      value={{
        incidents,
        activeIncident,
        setActiveIncident,
        currentUser,
        setCurrentUser,
        addIncident,
        updateIncidentStatus,
        verifyIncident,
        submitCleanupEvidence,
        confirmCleanupResolution,
        resetToDemoData,
        getIncidentById,
      }}
    >
      {children}
    </IncidentContext.Provider>
  )
}

export const useIncidents = () => {
  const context = useContext(IncidentContext)
  if (!context) {
    throw new Error('useIncidents must be used within an IncidentProvider')
  }
  return context
}
