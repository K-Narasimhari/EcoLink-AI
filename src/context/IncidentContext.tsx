import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  AnalyticsSummary,
  CleanupEvidence,
  FollowUpRequest,
  FollowUpRequestType,
  FollowUpStatus,
  FollowUpSummary,
  HotspotCluster,
  IncidentStatus,
  VerificationEvidence,
  WasteIncident,
} from '../types/incident'
import { SEED_INCIDENTS } from '../data/seedIncidents'
import {
  createFollowUpApi,
  CreateIncidentPayload,
  createIncidentApi,
  fetchAnalyticsApi,
  fetchFollowUpsApi,
  fetchHotspotsApi,
  fetchIncidentsApi,
  submitCleanupEvidenceApi,
  updateFollowUpApi,
  updateIncidentStatusApi,
  verifyIncidentApi,
} from '../services/api'
import { useAuth } from './AuthContext'

interface IncidentContextType {
  incidents: WasteIncident[]
  realIncidents: WasteIncident[]
  hotspots: HotspotCluster[]
  analytics: AnalyticsSummary | null
  followUps: FollowUpRequest[]
  followUpSummary: FollowUpSummary | null
  hotspotRadiusMeters: number
  setHotspotRadiusMeters: (radius: number) => void
  showDemoData: boolean
  setShowDemoData: (show: boolean) => void
  backendConnected: boolean
  backendError: string | null
  isLoading: boolean
  activeIncident: WasteIncident | null
  setActiveIncident: (incident: WasteIncident | null) => void
  refreshData: () => Promise<void>
  addIncident: (payload: CreateIncidentPayload) => Promise<WasteIncident>
  updateIncidentStatus: (id: string, newStatus: IncidentStatus, notes?: string) => Promise<void>
  verifyIncident: (id: string, evidence: VerificationEvidence) => Promise<void>
  submitCleanupEvidence: (
    id: string,
    evidence: CleanupEvidence,
    resolve?: boolean,
    reviewerComments?: string
  ) => Promise<void>
  createFollowUp: (payload: {
    incidentId: string
    requestType: FollowUpRequestType
    reason: string
    description?: string
    evidencePath?: string
  }) => Promise<FollowUpRequest>
  updateFollowUp: (
    requestId: string,
    payload: {
      status: FollowUpStatus
      officerResponse?: string
    }
  ) => Promise<FollowUpRequest>
  getIncidentById: (id: string) => WasteIncident | undefined
}

const IncidentContext = createContext<IncidentContextType | undefined>(undefined)

export const IncidentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth()
  const [realIncidents, setRealIncidents] = useState<WasteIncident[]>([])
  const [hotspots, setHotspots] = useState<HotspotCluster[]>([])
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null)
  const [followUps, setFollowUps] = useState<FollowUpRequest[]>([])
  const [followUpSummary, setFollowUpSummary] = useState<FollowUpSummary | null>(null)
  const [hotspotRadiusMeters, setHotspotRadiusMeters] = useState<number>(250)
  const [showDemoData, setShowDemoData] = useState<boolean>(false)
  const [backendConnected, setBackendConnected] = useState<boolean>(false)
  const [backendError, setBackendError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [activeIncident, setActiveIncident] = useState<WasteIncident | null>(null)

  const refreshData = useCallback(async () => {
    if (!isAuthenticated) {
      setRealIncidents([])
      setHotspots([])
      setAnalytics(null)
      setFollowUps([])
      setFollowUpSummary(null)
      setBackendConnected(true)
      setBackendError(null)
      return
    }

    setIsLoading(true)
    try {
      const [fetchedIncidents, analyticsPayload, followUpsPayload] = await Promise.all([
        fetchIncidentsApi(false),
        fetchAnalyticsApi(hotspotRadiusMeters),
        fetchFollowUpsApi(),
      ])
      setRealIncidents(fetchedIncidents)
      setAnalytics(analyticsPayload.analytics)
      setHotspots(analyticsPayload.hotspots)
      setFollowUps(followUpsPayload.followUps)
      setFollowUpSummary(followUpsPayload.summary)
      setBackendConnected(true)
      setBackendError(null)
    } catch (err) {
      setBackendConnected(false)
      setBackendError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to EcoLink AI backend.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [hotspotRadiusMeters, isAuthenticated, user?.id])

  useEffect(() => {
    refreshData()
  }, [refreshData])

  const refreshHotspotsOnly = useCallback(
    async (radius: number) => {
      if (!isAuthenticated) return
      try {
        const hs = await fetchHotspotsApi(radius, 2)
        setHotspots(hs)
      } catch {
        // Ignore if backend unavailable
      }
    },
    [isAuthenticated]
  )

  const handleSetHotspotRadius = (radius: number) => {
    setHotspotRadiusMeters(radius)
    refreshHotspotsOnly(radius)
  }

  const incidents = showDemoData
    ? [...realIncidents, ...SEED_INCIDENTS]
    : realIncidents

  const getIncidentById = (id: string) => {
    return (
      realIncidents.find((inc) => inc.id === id) ||
      SEED_INCIDENTS.find((inc) => inc.id === id)
    )
  }

  const addIncident = async (payload: CreateIncidentPayload): Promise<WasteIncident> => {
    const created = await createIncidentApi(payload)
    setRealIncidents((prev) => [created, ...prev])
    await refreshData()
    return created
  }

  const syncUpdatedIncident = (updated: WasteIncident) => {
    setRealIncidents((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    )
    if (activeIncident?.id === updated.id) {
      setActiveIncident(updated)
    }
  }

  const updateIncidentStatus = async (
    id: string,
    newStatus: IncidentStatus,
    notes?: string
  ) => {
    const target = getIncidentById(id)
    if (target?.isDemoData) {
      throw new Error('Sample demo records are read-only. Submit a real report to test persisted workflows.')
    }
    const updated = await updateIncidentStatusApi(id, {
      status: newStatus,
      notes: notes || `Status updated to ${newStatus}.`,
    })
    syncUpdatedIncident(updated)
    await refreshData()
  }

  const verifyIncident = async (id: string, evidence: VerificationEvidence) => {
    const target = getIncidentById(id)
    if (target?.isDemoData) {
      throw new Error('Sample demo records are read-only.')
    }
    const updated = await verifyIncidentApi(id, {
      checklist: evidence.checklist,
      notes: evidence.notes,
    })
    syncUpdatedIncident(updated)
    await refreshData()
  }

  const submitCleanupEvidence = async (
    id: string,
    evidence: CleanupEvidence,
    resolve = false,
    reviewerComments?: string
  ) => {
    const target = getIncidentById(id)
    if (target?.isDemoData) {
      throw new Error('Sample demo records are read-only.')
    }
    const updated = await submitCleanupEvidenceApi(id, {
      afterPhotoUrl: evidence.afterPhotoUrl,
      contractorOrCrew: evidence.contractorOrCrew || 'Municipal Cleanup Crew',
      disposalMethod: evidence.disposalMethod || 'Municipal Transfer Station',
      completedAt: evidence.completedAt,
      resolve,
      reviewerComments,
    })
    syncUpdatedIncident(updated)
    await refreshData()
  }

  const createFollowUp = async (payload: {
    incidentId: string
    requestType: FollowUpRequestType
    reason: string
    description?: string
    evidencePath?: string
  }): Promise<FollowUpRequest> => {
    const created = await createFollowUpApi(payload)
    await refreshData()
    return created
  }

  const updateFollowUp = async (
    requestId: string,
    payload: {
      status: FollowUpStatus
      officerResponse?: string
    }
  ): Promise<FollowUpRequest> => {
    const updated = await updateFollowUpApi(requestId, payload)
    await refreshData()
    return updated
  }

  return (
    <IncidentContext.Provider
      value={{
        incidents,
        realIncidents,
        hotspots,
        analytics,
        followUps,
        followUpSummary,
        hotspotRadiusMeters,
        setHotspotRadiusMeters: handleSetHotspotRadius,
        showDemoData,
        setShowDemoData,
        backendConnected,
        backendError,
        isLoading,
        activeIncident,
        setActiveIncident,
        refreshData,
        addIncident,
        updateIncidentStatus,
        verifyIncident,
        submitCleanupEvidence,
        createFollowUp,
        updateFollowUp,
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
