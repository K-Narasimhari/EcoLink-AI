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
  zoneName?: string
  
  // Dates
  reportedAt: string
  updatedAt: string
  
  // Media
  imageUrl?: string
  afterImageUrl?: string
  
  // Reporter
  reporterName: string
  reporterContact?: string
  
  // Verification and Cleanup
  verificationEvidence?: VerificationEvidence
  cleanupEvidence?: CleanupEvidence
  
  // Audit Trail
  activityLog: ActivityLogEntry[]
  
  // Demo metadata
  isDemoData: boolean
}

export interface FilterOptions {
  search: string
  category: WasteCategory | 'All'
  status: IncidentStatus | 'All'
  priority: IncidentPriority | 'All'
}

export interface DemoUser {
  name: string
  role: 'Community Reporter' | 'Municipal Officer' | 'Cleanup Reviewer'
  department: string
  jurisdiction: string
}
