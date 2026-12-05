import {
  AnalyticsSummary,
  AuthUser,
  FollowUpRequest,
  FollowUpRequestType,
  FollowUpStatus,
  FollowUpSummary,
  HotspotCluster,
  IncidentPriority,
  IncidentStatus,
  LocationSource,
  ReportingMode,
  VerificationEvidence,
  WasteAnalysisResult,
  WasteCategory,
  WasteIncident,
} from '../types/incident'

const rawConfiguredUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()

export const API_BASE_URL: string =
  rawConfiguredUrl && rawConfiguredUrl.length > 0
    ? rawConfiguredUrl.replace(/\/+$/, '')
    : import.meta.env.DEV
    ? 'http://127.0.0.1:8000'
    : ''

let inMemoryCsrfToken = ''

export function setCsrfToken(token: string | null | undefined) {
  inMemoryCsrfToken = token || ''
}

function getCsrfToken(): string {
  if (inMemoryCsrfToken) return inMemoryCsrfToken
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)ecolink_csrf=([^;]+)/)
    if (match) return decodeURIComponent(match[1])
  }
  return ''
}

export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0
}

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  if (url.startsWith('/') && API_BASE_URL) {
    return `${API_BASE_URL}${url}`
  }
  return url
}

function assertApiConfigured(): string {
  if (!API_BASE_URL) {
    throw new Error(
      'Backend API URL is not configured. Set VITE_API_BASE_URL in your environment.'
    )
  }
  return API_BASE_URL
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = assertApiConfigured()
  const method = (init?.method || 'GET').toUpperCase()
  const headers = new Headers(init?.headers || {})

  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
    const csrf = getCsrfToken()
    if (csrf) headers.set('X-CSRF-Token', csrf)
  }

  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new Error(
      'Cannot reach the EcoLink AI backend server. Please verify the backend service is running.'
    )
  }

  let data: any = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const detail =
      data?.detail ||
      data?.message ||
      `Request failed with status ${response.status}`
    const err: any = new Error(detail)
    err.status = response.status
    throw err
  }

  return data as T
}

function uploadWithProgress<T>(
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<T> {
  const baseUrl = assertApiConfigured()
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${baseUrl}${path}`)
    xhr.withCredentials = true

    const csrf = getCsrfToken()
    if (csrf) {
      xhr.setRequestHeader('X-CSRF-Token', csrf)
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      let data: any = null
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        data = null
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100)
        resolve(data as T)
      } else {
        const err: any = new Error(
          data?.detail || data?.message || `Upload failed (HTTP ${xhr.status})`
        )
        err.status = xhr.status
        reject(err)
      }
    }

    xhr.onerror = () => {
      reject(
        new Error(
          'Could not connect to the EcoLink AI backend server. Please check that it is running.'
        )
      )
    }

    const formData = new FormData()
    formData.append('file', file)
    xhr.send(formData)
  })
}

// --- Auth API ---

export async function registerResidentApi(payload: {
  fullName: string
  email: string
  password: string
}): Promise<{ user: AuthUser; message: string }> {
  return apiFetch<{ user: AuthUser; message: string }>('/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function loginApi(payload: {
  email: string
  password: string
  rememberMe?: boolean
}): Promise<{ user: AuthUser; csrfToken: string }> {
  const res = await apiFetch<{ user: AuthUser; csrfToken: string }>('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  setCsrfToken(res.csrfToken)
  return res
}

export async function logoutApi(): Promise<void> {
  try {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' })
  } finally {
    setCsrfToken(null)
  }
}

export async function fetchMeApi(): Promise<{ user: AuthUser; csrfToken: string }> {
  const res = await apiFetch<{ user: AuthUser; csrfToken: string }>('/api/v1/auth/me')
  setCsrfToken(res.csrfToken)
  return res
}

export async function changePasswordApi(payload: {
  currentPassword: string
  newPassword: string
}): Promise<{ user: AuthUser; message: string }> {
  return apiFetch<{ user: AuthUser; message: string }>('/api/v1/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

// --- Admin User Management API ---

export async function adminListUsersApi(search?: string): Promise<AuthUser[]> {
  const qs = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  const res = await apiFetch<{ users: AuthUser[] }>(`/api/v1/admin/users${qs}`)
  return res.users || []
}

export async function adminCreateOfficerApi(payload: {
  fullName: string
  email: string
  temporaryPassword: string
}): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>('/api/v1/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return res.user
}

export async function adminUpdateUserStatusApi(
  userId: string,
  isActive: boolean
): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    }
  )
  return res.user
}

export async function adminResetUserPasswordApi(
  userId: string,
  temporaryPassword: string
): Promise<AuthUser> {
  const res = await apiFetch<{ user: AuthUser }>(
    `/api/v1/admin/users/${encodeURIComponent(userId)}/reset-password`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ temporaryPassword }),
    }
  )
  return res.user
}

// --- Waste Analysis, Uploads, Incidents, Hotspots & Analytics ---

export async function analyzeWasteImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<WasteAnalysisResult> {
  const result = await uploadWithProgress<any>(
    '/api/v1/analyze-waste',
    file,
    onProgress
  )
  const payload = result.analysis || result
  return {
    category: payload.category || 'unknown',
    item: payload.item || 'Unidentified waste item',
    accumulation_type: payload.accumulation_type || 'unclear',
    environmental_concerns: payload.environmental_concerns || '',
    is_recyclable: Boolean(payload.is_recyclable),
    is_compostable: Boolean(payload.is_compostable),
    requires_special_disposal: Boolean(payload.requires_special_disposal),
    suggested_disposal_method:
      payload.suggested_disposal_method ||
      'Follow local municipal disposal guidelines.',
    confidence:
      typeof payload.confidence === 'number' ? payload.confidence : null,
    uncertainty_note: payload.uncertainty_note ?? null,
    disclaimer:
      payload.disclaimer ||
      'AI observation only — requires human/municipal verification.',
    ai_provider: result.ai_provider || 'gemini',
    model: result.model,
  }
}

export interface UploadedImageResponse {
  status: string
  filename: string
  originalFilename?: string
  contentType: string
  sizeBytes: number
  url: string
}

export async function uploadImageFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedImageResponse> {
  return uploadWithProgress<UploadedImageResponse>(
    '/api/v1/uploads',
    file,
    onProgress
  )
}

export async function fetchIncidentsApi(
  includeDemo = false
): Promise<WasteIncident[]> {
  const res = await apiFetch<{ incidents: WasteIncident[] }>(
    `/api/v1/incidents?include_demo=${includeDemo}`
  )
  return res.incidents || []
}

export interface CreateIncidentPayload {
  title: string
  description: string
  category: WasteCategory
  priority: IncidentPriority
  locationName: string
  latitude: number
  longitude: number
  gpsAccuracyMeters?: number | null
  locationSource: LocationSource
  zoneName?: string
  reportedAt?: string
  imageUrl?: string
  reportingMode: ReportingMode
  aiAnalysis?: WasteAnalysisResult | null
}

export async function createIncidentApi(
  payload: CreateIncidentPayload
): Promise<WasteIncident> {
  const res = await apiFetch<{ incident: WasteIncident }>('/api/v1/incidents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return res.incident
}

export async function updateIncidentStatusApi(
  id: string,
  payload: {
    status: IncidentStatus
    notes?: string
  }
): Promise<WasteIncident> {
  const res = await apiFetch<{ incident: WasteIncident }>(
    `/api/v1/incidents/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  )
  return res.incident
}

export async function verifyIncidentApi(
  id: string,
  payload: {
    checklist: VerificationEvidence['checklist']
    notes?: string
  }
): Promise<WasteIncident> {
  const res = await apiFetch<{ incident: WasteIncident }>(
    `/api/v1/incidents/${encodeURIComponent(id)}/verify`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  )
  return res.incident
}

export async function submitCleanupEvidenceApi(
  id: string,
  payload: {
    afterPhotoUrl?: string
    contractorOrCrew: string
    disposalMethod: string
    completedAt?: string
    resolve: boolean
    reviewerComments?: string
  }
): Promise<WasteIncident> {
  const res = await apiFetch<{ incident: WasteIncident }>(
    `/api/v1/incidents/${encodeURIComponent(id)}/cleanup-evidence`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  )
  return res.incident
}

export async function fetchHotspotsApi(
  radiusMeters = 250,
  minReports = 2
): Promise<HotspotCluster[]> {
  const res = await apiFetch<{ hotspots: HotspotCluster[] }>(
    `/api/v1/hotspots?radius_meters=${radiusMeters}&min_reports=${minReports}`
  )
  return res.hotspots || []
}

export async function fetchAnalyticsApi(
  radiusMeters = 250
): Promise<{ analytics: AnalyticsSummary; hotspots: HotspotCluster[] }> {
  return apiFetch<{ analytics: AnalyticsSummary; hotspots: HotspotCluster[] }>(
    `/api/v1/analytics?radius_meters=${radiusMeters}`
  )
}

// --- Resident Follow-Up & Delay Escalation API ---

export async function createFollowUpApi(payload: {
  incidentId: string
  requestType: FollowUpRequestType
  reason: string
  description?: string
  evidencePath?: string
}): Promise<FollowUpRequest> {
  const res = await apiFetch<{ followUp: FollowUpRequest }>('/api/v1/follow-ups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return res.followUp
}

export async function fetchFollowUpsApi(filters?: {
  status?: string
  incidentId?: string
  requestType?: string
  dateFrom?: string
  dateTo?: string
}): Promise<{ followUps: FollowUpRequest[]; summary: FollowUpSummary }> {
  const params = new URLSearchParams()
  if (filters?.status && filters.status !== 'All') params.set('status', filters.status)
  if (filters?.incidentId?.trim()) params.set('incident_id', filters.incidentId.trim())
  if (filters?.requestType && filters.requestType !== 'All') {
    params.set('request_type', filters.requestType)
  }
  if (filters?.dateFrom) params.set('date_from', filters.dateFrom)
  if (filters?.dateTo) params.set('date_to', filters.dateTo)
  const qs = params.toString() ? `?${params.toString()}` : ''
  return apiFetch<{ followUps: FollowUpRequest[]; summary: FollowUpSummary }>(
    `/api/v1/follow-ups${qs}`
  )
}

export async function updateFollowUpApi(
  requestId: string,
  payload: {
    status: FollowUpStatus
    officerResponse?: string
  }
): Promise<FollowUpRequest> {
  const res = await apiFetch<{ followUp: FollowUpRequest }>(
    `/api/v1/follow-ups/${encodeURIComponent(requestId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  )
  return res.followUp
}
