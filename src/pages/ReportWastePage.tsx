import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { useIncidents } from '../context/IncidentContext'
import { LocationSource, WasteAnalysisResult, WasteCategory, IncidentPriority } from '../types/incident'
import { analyzeWasteImage, uploadImageFile } from '../services/api'
import { AiAnalysisPanel } from '../components/ai/AiAnalysisPanel'
import { LocationPickerMap } from '../components/map/LocationPickerMap'
import { Button } from '../components/common/Button'
import {
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  Camera,
  Compass,
  ArrowRight,
  Info,
  Sparkles,
  Loader2,
  Trash2,
  RefreshCw,
  MapPin,
} from 'lucide-react'

const CATEGORIES: WasteCategory[] = [
  'Mixed Waste',
  'Plastic',
  'E-Waste',
  'Organic Waste',
  'Construction Waste',
  'Other',
]

const PRIORITIES: IncidentPriority[] = ['Low', 'Medium', 'High', 'Critical']
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const MAX_IMAGE_BYTES = 8 * 1024 * 1024

export const ReportWastePage: React.FC = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { addIncident } = useIncidents()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Reporting Option: 'ai' (Option A: Gemini) | 'direct' (Option B: Direct Upload, No AI)
  const [reportingMode, setReportingMode] = useState<'ai' | 'direct'>('ai')

  // Image State (Object URL preview — never stored as Base64 in localStorage)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined)

  // Form State
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<WasteCategory>('Plastic')
  const [priority, setPriority] = useState<IncidentPriority>('Medium')
  const [description, setDescription] = useState('')
  const [locationName, setLocationName] = useState('')
  const [zoneName, setZoneName] = useState('')
  const [latitude, setLatitude] = useState<string>('')
  const [longitude, setLongitude] = useState<string>('')
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = useState<number | null>(null)
  const [locationSource, setLocationSource] = useState<LocationSource>('manual')
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'captured' | 'error'>('idle')
  const [gpsMessage, setGpsMessage] = useState<string | null>(null)
  const [dateTime, setDateTime] = useState<string>(
    () => new Date().toISOString().slice(0, 16)
  )

  // Feedback & Upload State
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [successReportId, setSuccessReportId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number>(0)

  // Gemini AI Analysis State
  const [analysisStatus, setAnalysisStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle')
  const [analysisResult, setAnalysisResult] = useState<WasteAnalysisResult | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [aiProgress, setAiProgress] = useState<number>(0)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleModeChange = (mode: 'ai' | 'direct') => {
    setReportingMode(mode)
    if (mode === 'direct') {
      // Never call Gemini in Direct mode; preserve selected image and form inputs
      setAnalysisError(null)
      setAnalysisStatus('idle')
    }
  }

  const mapGeminiCategoryToForm = (rawCat: string): WasteCategory => {
    const catLower = rawCat.toLowerCase()
    if (catLower === 'plastic') return 'Plastic'
    if (catLower === 'electronic' || catLower === 'hazardous') return 'E-Waste'
    if (catLower === 'organic') return 'Organic Waste'
    if (catLower === 'construction') return 'Construction Waste'
    if (catLower === 'mixed' || catLower === 'paper' || catLower === 'metal') {
      return 'Mixed Waste'
    }
    return 'Other'
  }

  // Option A: Send selected image to FastAPI -> Google Gemini
  const analyzeUploadedImage = async (fileToAnalyze?: File) => {
    if (reportingMode !== 'ai') return
    const targetFile = fileToAnalyze || imageFile
    if (!targetFile) {
      setAnalysisStatus('error')
      setAnalysisError(t('report.errNoPhoto'))
      return
    }

    setAnalysisStatus('loading')
    setAnalysisError(null)
    setAiProgress(0)

    try {
      const parsed = await analyzeWasteImage(targetFile, (pct) => setAiProgress(pct))
      setAnalysisResult(parsed)
      setAnalysisStatus('success')
      setAnalysisError(null)

      if (parsed.category !== 'unknown') {
        setCategory(mapGeminiCategoryToForm(parsed.category))

        if (!title.trim() && parsed.item && parsed.item !== 'unknown') {
          const cap = parsed.item.charAt(0).toUpperCase() + parsed.item.slice(1)
          setTitle(`${cap} Report`)
        }

        if (!description.trim() && parsed.item && parsed.item !== 'unknown') {
          const concerns = parsed.environmental_concerns
            ? ` Concerns: ${parsed.environmental_concerns}`
            : ''
          setDescription(
            `Observed ${parsed.item}.${concerns} Suggested handling: ${parsed.suggested_disposal_method}`
          )
        }

        if (parsed.requires_special_disposal) {
          setPriority((prev) => (prev === 'Critical' ? 'Critical' : 'High'))
        }
      }
    } catch (error) {
      // Preserve imageFile and previewUrl on Gemini failure!
      setAnalysisStatus('error')
      setAnalysisResult(null)
      setAnalysisError(
        error instanceof Error
          ? error.message
          : 'Could not reach the Gemini analysis service.'
      )
    }
  }

  // Handle image selection (shared by Option A & Option B)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const validExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext)
    if (!ALLOWED_TYPES.has(file.type.toLowerCase()) && !validExt) {
      setErrors((prev) => ({
        ...prev,
        image: t('report.errFormat'),
      }))
      e.target.value = ''
      return
    }

    if (file.size === 0) {
      setErrors((prev) => ({
        ...prev,
        image: t('report.errEmpty'),
      }))
      e.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: t('report.errSize'),
      }))
      e.target.value = ''
      return
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const nextUrl = URL.createObjectURL(file)
    setImageFile(file)
    setPreviewUrl(nextUrl)
    setAnalysisResult(null)
    setAnalysisError(null)
    setAnalysisStatus('idle')
    setErrors((prev) => {
      const next = { ...prev }
      delete next.image
      return next
    })
  }

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setImageFile(null)
    setPreviewUrl(undefined)
    setAnalysisResult(null)
    setAnalysisError(null)
    setAnalysisStatus('idle')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Mandatory GPS Location Tracking (no fabricated coordinates)
  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error')
      setGpsMessage(t('report.gpsUnsupported'))
      return
    }

    setGpsStatus('locating')
    setGpsMessage(t('report.gpsRequesting'))

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6)
        const lng = pos.coords.longitude.toFixed(6)
        const accuracy = Math.round(pos.coords.accuracy)

        setLatitude(lat)
        setLongitude(lng)
        setGpsAccuracyMeters(accuracy)
        setLocationSource('gps')
        setGpsStatus('captured')
        setGpsMessage(t('report.gpsCaptured', { accuracy }))
        setErrors((prev) => {
          const next = { ...prev }
          delete next.latitude
          delete next.longitude
          return next
        })
      },
      (err) => {
        setGpsStatus('error')
        if (err.code === err.PERMISSION_DENIED) {
          setGpsMessage(t('report.gpsDenied'))
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsMessage(t('report.gpsUnavailable'))
        } else {
          setGpsMessage(t('report.gpsTimeout'))
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  const handleMapPinSelect = (lat: number, lng: number) => {
    setLatitude(lat.toFixed(6))
    setLongitude(lng.toFixed(6))
    setLocationSource('map_pin')
    setGpsAccuracyMeters(null)
    setGpsStatus('captured')
    setGpsMessage(t('report.mapPinSet'))
    setErrors((prev) => {
      const next = { ...prev }
      delete next.latitude
      delete next.longitude
      return next
    })
  }

  // Form Validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!imageFile) {
      newErrors.image = t('report.errNoPhoto')
    }

    if (!title.trim()) {
      newErrors.title = t('report.errTitleReq')
    } else if (title.trim().length < 5) {
      newErrors.title = t('report.errTitleMin')
    }

    if (!description.trim()) {
      newErrors.description = t('report.errDescReq')
    } else if (description.trim().length < 10) {
      newErrors.description = t('report.errDescMin')
    }

    if (!locationName.trim()) {
      newErrors.locationName = t('report.errLocReq')
    }

    const latNum = parseFloat(latitude)
    if (!latitude.trim() || Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
      newErrors.latitude = t('report.errLat')
    }

    const lngNum = parseFloat(longitude)
    if (!longitude.trim() || Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      newErrors.longitude = t('report.errLng')
    }

    if (!dateTime) {
      newErrors.dateTime = t('report.errDate')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    if (!validateForm() || !imageFile) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setIsSubmitting(true)
    setUploadProgress(0)
    setErrors((prev) => {
      const next = { ...prev }
      delete next.form
      return next
    })

    try {
      // 1. Upload original image to backend storage
      const uploaded = await uploadImageFile(imageFile, (pct) => setUploadProgress(pct))

      // 2. Persist incident record in backend database
      const created = await addIncident({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        locationName: locationName.trim(),
        zoneName: zoneName.trim() || undefined,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        gpsAccuracyMeters,
        locationSource,
        reportedAt: new Date(dateTime).toISOString(),
        imageUrl: uploaded.url,
        reportingMode,
        aiAnalysis: reportingMode === 'ai' ? analysisResult : null,
      })

      setSuccessReportId(created.id)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : 'Failed to submit waste report. Please verify the backend is running.',
      })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetForm = () => {
    handleRemoveImage()
    setTitle('')
    setDescription('')
    setLocationName('')
    setZoneName('')
    setLatitude('')
    setLongitude('')
    setGpsAccuracyMeters(null)
    setLocationSource('manual')
    setGpsStatus('idle')
    setGpsMessage(null)
    setSuccessReportId(null)
    setErrors({})
    setUploadProgress(0)
  }

  const parsedLat = latitude.trim() !== '' ? parseFloat(latitude) : null
  const parsedLng = longitude.trim() !== '' ? parseFloat(longitude) : null

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('report.title')}
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            {t('report.badge')}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('report.subtitle')}
        </p>
      </div>

      {/* Success Banner */}
      {successReportId && (
        <div className="p-5 bg-emerald-50 border border-emerald-300 rounded-xl shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-emerald-600 text-white shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-emerald-950">
                {t('report.successTitle')}
              </h4>
              <p className="text-xs text-emerald-800 mt-1">
                {t('report.successDesc', { id: successReportId })}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link to="/map">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Compass className="w-3.5 h-3.5" />}
                  >
                    {t('report.viewOnMap')}
                  </Button>
                </Link>
                <Link to={`/incidents?id=${successReportId}`}>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    {t('report.openInIncidents')}
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleResetForm}>
                  {t('report.submitAnother')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Summary Banner */}
      {errors.form && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errors.form}</span>
        </div>
      )}

      {/* Two Independent Reporting Options Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => handleModeChange('ai')}
          className={`text-left p-4 rounded-xl border-2 transition cursor-pointer ${
            reportingMode === 'ai'
              ? 'border-emerald-600 bg-emerald-50/70 shadow-xs'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              {t('report.optionATitle')}
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                reportingMode === 'ai'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {t('report.optionABadge')}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            {t('report.optionADesc')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('direct')}
          className={`text-left p-4 rounded-xl border-2 transition cursor-pointer ${
            reportingMode === 'direct'
              ? 'border-emerald-600 bg-emerald-50/70 shadow-xs'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 uppercase tracking-wider">
              <UploadCloud className="w-4 h-4 text-emerald-700" />
              {t('report.optionBTitle')}
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                reportingMode === 'direct'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {t('report.optionBBadge')}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            {t('report.optionBDesc')}
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form */}
        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Photograph Upload */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('report.step1')} <span className="text-rose-500">*</span>
              </label>

              <label className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition bg-slate-50/50 hover:bg-emerald-50/30">
                <Camera className="w-6 h-6 text-emerald-700 mb-1" />
                <span className="text-xs font-semibold text-slate-800">
                  {imageFile ? t('report.clickReplace') : t('report.clickSelect')}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {t('report.fileHint')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </label>

              {errors.image && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.image}</p>
              )}

              {imageFile && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-600 font-mono truncate max-w-[260px]">
                    {imageFile.name} ({(imageFile.size / 1024).toFixed(0)} KB)
                  </span>

                  <div className="flex items-center gap-2">
                    {reportingMode === 'ai' && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => analyzeUploadedImage()}
                        disabled={analysisStatus === 'loading'}
                        isLoading={analysisStatus === 'loading'}
                        icon={<Sparkles className="w-3.5 h-3.5" />}
                      >
                        {analysisStatus === 'loading'
                          ? t('report.analyzing')
                          : analysisResult
                          ? t('report.reanalyzeBtn')
                          : t('report.analyzeBtn')}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t('report.removeBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Incident Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('report.step2')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('report.titlePlaceholder')}
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {errors.title && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.title}</p>
              )}
            </div>

            {/* 3. Waste Category & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('report.categoryLabel')} <span className="text-rose-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WasteCategory)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white cursor-pointer"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(`enums.categories.${cat}`, { defaultValue: cat })}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  {t('report.priorityLabel')}
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IncidentPriority)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white cursor-pointer"
                >
                  {PRIORITIES.map((prio) => (
                    <option key={prio} value={prio}>
                      {t(`enums.priorities.${prio}`, { defaultValue: prio })}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Description */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('report.step3')} <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('report.descPlaceholder')}
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {errors.description && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.description}</p>
              )}
            </div>

            {/* 5. Mandatory GPS & Map Location */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  {t('report.step4')} <span className="text-rose-500">*</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    {t('report.sourceLabel')}:{' '}
                    {locationSource === 'gps'
                      ? `${t('report.sourceGps')}${gpsAccuracyMeters ? ` (±${gpsAccuracyMeters}m)` : ''}`
                      : locationSource === 'map_pin'
                      ? t('report.sourceMapPin')
                      : t('report.sourceManual')}
                  </span>
                  <button
                    type="button"
                    onClick={handleCaptureGps}
                    disabled={gpsStatus === 'locating'}
                    className="text-xs px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-[#1b4332] hover:bg-emerald-100 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {gpsStatus === 'locating' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : gpsStatus === 'error' ? (
                      <RefreshCw className="w-3.5 h-3.5" />
                    ) : (
                      <Compass className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {gpsStatus === 'locating'
                        ? t('report.locating')
                        : gpsStatus === 'error'
                        ? t('report.retryGps')
                        : t('report.captureGps')}
                    </span>
                  </button>
                </div>
              </div>

              {gpsMessage && (
                <div
                  className={`p-2.5 rounded-lg text-[11px] flex items-center gap-2 border ${
                    gpsStatus === 'error'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{gpsMessage}</span>
                </div>
              )}

              <LocationPickerMap
                latitude={parsedLat !== null && !Number.isNaN(parsedLat) ? parsedLat : null}
                longitude={parsedLng !== null && !Number.isNaN(parsedLng) ? parsedLng : null}
                accuracyMeters={gpsAccuracyMeters}
                onSelectLocation={handleMapPinSelect}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <input
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder={t('report.landmarkPlaceholder')}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {errors.locationName && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.locationName}</p>
                  )}
                </div>

                <div>
                  <input
                    type="text"
                    value={zoneName}
                    onChange={(e) => setZoneName(e.target.value)}
                    placeholder={t('report.zonePlaceholder')}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t('report.latitude')}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => {
                      setLatitude(e.target.value)
                      setLocationSource('manual')
                      setGpsAccuracyMeters(null)
                    }}
                    placeholder="e.g. 12.971600"
                    className="w-full text-xs rounded-lg border border-slate-300 p-2 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {errors.latitude && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.latitude}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t('report.longitude')}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => {
                      setLongitude(e.target.value)
                      setLocationSource('manual')
                      setGpsAccuracyMeters(null)
                    }}
                    placeholder="e.g. 77.594600"
                    className="w-full text-xs rounded-lg border border-slate-300 p-2 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {errors.longitude && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.longitude}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 6. Date & Time */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t('report.step5')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              />
              {errors.dateTime && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.dateTime}</p>
              )}
            </div>

            {/* Upload Progress Bar on Submit */}
            {isSubmitting && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-emerald-900 font-semibold">
                  <span>{t('report.uploadingProgress')}</span>
                  <span className="font-mono">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-emerald-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-700 h-1.5 rounded-full transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Reporter metadata pill */}
            <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-600 flex items-center justify-between">
              <span>
                {t('report.submittingAs')} <strong>{user?.fullName || 'Authenticated User'}</strong> ({t(`enums.roles.${user?.role || 'resident'}`, { defaultValue: user?.role || 'resident' })})
              </span>
              <span className="text-emerald-800 font-mono">
                {t('report.modeLabel')} {reportingMode === 'ai' ? t('report.modeAi') : t('report.modeDirect')}
              </span>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={isSubmitting}
                isLoading={isSubmitting}
                icon={<UploadCloud className="w-4 h-4" />}
              >
                {isSubmitting ? t('report.submittingBtn') : t('report.submitBtn')}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Column: AI Waste Analysis & Live Preview */}
        <div className="lg:col-span-5 space-y-6">
          <AiAnalysisPanel
            imageUrl={previewUrl}
            reportedCategory={category}
            verificationStatus="Pending Review"
            analysisResult={analysisResult}
            isLoading={analysisStatus === 'loading'}
            uploadProgress={aiProgress}
            error={analysisError}
            onAnalyze={() => analyzeUploadedImage()}
            onSwitchToDirect={() => handleModeChange('direct')}
            canAnalyze={!!imageFile}
            reportingMode={reportingMode}
          />

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-2">
            <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-800" />
              {t('report.guidelinesTitle')}
            </h5>
            <ul className="list-disc list-inside space-y-1 text-slate-500 text-[11px] leading-relaxed">
              {(t('report.guidelines', { returnObjects: true }) as string[]).map((g, idx) => (
                <li key={idx}>{g}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
