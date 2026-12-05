export type WasteCategory =
  | 'Plastic'
  | 'E-Waste'
  | 'Mixed Waste'
  | 'Organic Waste'
  | 'Construction Waste'
  | 'Other'

export type IncidentPriority = 'Low' | 'Medium' | 'High' | 'Critical'

export type IncidentStatus =
  | 'Reported'
  | 'Under Verification'
  | 'Verified'
  | 'Cleanup In Progress'
  | 'Resolved'

export type HumanVerificationStatus =
  | 'Pending Review'
  | 'Verified Legitimate'
  | 'Rejected'
  | 'Duplicate'

export type LocationSource = 'gps' | 'manual' | 'map_pin' | 'demo'
export type ReportingMode = 'ai' | 'direct' | 'demo'

export interface WasteAnalysisResult {
  category: string
  item: string
  accumulation_type?: 'individual_item' | 'accumulated_waste' | 'unclear' | string
  environmental_concerns?: string
  is_recyclable: boolean
  is_compostable: boolean
  requires_special_disposal: boolean
  suggested_disposal_method: string
  confidence: number | null
  uncertainty_note?: string | null
  disclaimer?: string
  ai_provider?: string
  model?: string
}

export interface ActivityLogEntry {
  id: string
  timestamp: string
  action: string
  actor: string
  role: string
  notes?: string
  previousStatus?: IncidentStatus
  newStatus?: IncidentStatus
}

export interface VerificationEvidence {
  verifiedBy?: string
  verifiedAt?: string
  checklist: {
    photoReviewed: boolean
    locationConfirmed: boolean
    wasteCategoryConfirmed: boolean
    safetyHazardsAssessed: boolean
    disposalFacilityDesignated: boolean
  }
  notes?: string
}

export interface CleanupEvidence {
  beforePhotoUrl?: string
  afterPhotoUrl?: string
  completedAt?: string
  contractorOrCrew?: string
  disposalMethod?: string
  verifiedByReviewer?: boolean
  reviewerComments?: string
}

export interface WasteIncident {
  id: string
  title: string
  description: string
  category: WasteCategory
  priority: IncidentPriority
  status: IncidentStatus
  verificationStatus: HumanVerificationStatus

  // Location
  locationName: string
  latitude: number
  longitude: number
  gpsAccuracyMeters?: number | null
  locationSource?: LocationSource
  zoneName?: string

  // Dates
  reportedAt: string
  updatedAt: string

  // Media
  imageUrl?: string
  afterImageUrl?: string

  // Reporter & AI
  reporterName: string
  reporterContact?: string
  reporterUserId?: string | null
  reportingMode?: ReportingMode
  aiAnalysis?: WasteAnalysisResult | null

  // Verification and Cleanup
  verificationEvidence?: VerificationEvidence
  cleanupEvidence?: CleanupEvidence

  // Audit Trail
  activityLog: ActivityLogEntry[]

  // Demo metadata
  isDemoData: boolean
}

export interface HotspotCluster {
  id: string
  label: string
  centerLatitude: number
  centerLongitude: number
  radiusMeters: number
  totalReports: number
  unresolvedReports: number
  resolvedReports: number
  mostRecentReportAt: string
  oldestReportAt: string
  recurrenceSpanDays: number
  isRecurring: boolean
  oldestUnresolvedAgeDays: number
  priorityLevel: IncidentPriority
  categories: Record<string, number>
  incidentIds: string[]
}

export interface AnalyticsSummary {
  totalReports: number
  openIncidents: number
  verifiedIncidents: number
  cleanupInProgress: number
  resolvedIncidents: number
  potentialHotspots: number
  avgCleanupHours: number | null
  resolvedWithTimestamps: number
  completionRatePercent: number
  statusDistribution: { name: string; count: number }[]
  categoryDistribution: { name: string; count: number }[]
  areaDistribution: { area: string; total: number; open: number; resolved: number }[]
  monthlyTrends: { month: string; reports: number; resolved: number }[]
}

export interface FilterOptions {
  search: string
  category: WasteCategory | 'All'
  status: IncidentStatus | 'All'
  priority: IncidentPriority | 'All'
}

export type UserRole = 'resident' | 'officer' | 'admin'

export type FollowUpRequestType = 'delay_escalation' | 'incomplete_cleanup'

export type FollowUpStatus =
  | 'Pending'
  | 'Under Review'
  | 'Action Required'
  | 'Resolved'
  | 'Closed'

export interface FollowUpRequest {
  id: string
  incidentId: string
  residentUserId: string
  requestType: FollowUpRequestType
  reason: string
  description?: string | null
  evidencePath?: string | null
  status: FollowUpStatus
  officerResponse?: string | null
  assignedOfficerId?: string | null
  createdAt: string
  updatedAt: string
  resolvedAt?: string | null
  incidentTitle?: string | null
  incidentLocation?: string | null
  incidentStatus?: IncidentStatus | null
  incidentCategory?: WasteCategory | null
  incidentPriority?: IncidentPriority | null
  residentName?: string | null
  assignedOfficerName?: string | null
}

export interface FollowUpSummary {
  total: number
  pending: number
  underReview: number
  actionRequired: number
  resolved: number
  closed: number
  unresolved: number
}

export interface AuthUser {
  id: string
  fullName: string
  email: string
  role: UserRole
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
  updatedAt: string
}
