import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useIncidents } from '../context/IncidentContext'
import { WasteCategory, IncidentPriority } from '../types/incident'
import { DEMO_PRESET_PHOTOS } from '../data/seedIncidents'
import { AiAnalysisPanel } from '../components/ai/AiAnalysisPanel'
import { Button } from '../components/common/Button'
import {
  UploadCloud,
  AlertCircle,
  CheckCircle2,
  Camera,
  Compass,
  ArrowRight,
  Info,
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

export const ReportWastePage: React.FC = () => {
  const { addIncident, currentUser } = useIncidents()

  // Form State
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<WasteCategory>('Plastic')
  const [priority, setPriority] = useState<IncidentPriority>('High')
  const [description, setDescription] = useState('')
  const [locationName, setLocationName] = useState('')
  const [latitude, setLatitude] = useState<string>('37.7792')
  const [longitude, setLongitude] = useState<string>('-122.4180')
  const [dateTime, setDateTime] = useState<string>(
    () => new Date().toISOString().slice(0, 16)
  )
  const [imageUrl, setImageUrl] = useState<string>(DEMO_PRESET_PHOTOS[0].url)

  // Feedback State
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [successReportId, setSuccessReportId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Handle local file upload
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        setErrors((prev) => ({ ...prev, image: 'File size must be under 8MB' }))
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setImageUrl(reader.result as string)
        setErrors((prev) => {
          const next = { ...prev }
          delete next.image
          return next
        })
      }
      reader.readAsDataURL(file)
    }
  }

  // Geolocation helper
  const handleUseLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude.toFixed(5))
          setLongitude(pos.coords.longitude.toFixed(5))
          if (!locationName) {
            setLocationName('Current Geolocation Sensor Fix')
          }
        },
        (err) => {
          console.warn('Geolocation unavailable, setting simulated urban coordinate:', err)
          // Default to simulated urban test grid coordinate
          setLatitude((37.77 + Math.random() * 0.02).toFixed(5))
          setLongitude((-122.42 + Math.random() * 0.02).toFixed(5))
          if (!locationName) {
            setLocationName('Demo Urban Greenway Sector (Simulated)')
          }
        }
      )
    } else {
      setLatitude((37.77 + Math.random() * 0.02).toFixed(5))
      setLongitude((-122.42 + Math.random() * 0.02).toFixed(5))
    }
  }

  // Validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) {
      newErrors.title = 'Incident title is required'
    } else if (title.trim().length < 5) {
      newErrors.title = 'Title must be at least 5 characters'
    }

    if (!description.trim()) {
      newErrors.description = 'Please provide an incident description'
    } else if (description.trim().length < 10) {
      newErrors.description = 'Description should be at least 10 characters'
    }

    if (!locationName.trim()) {
      newErrors.locationName = 'Location or street landmark name is required'
    }

    const latNum = parseFloat(latitude)
    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      newErrors.latitude = 'Latitude must be between -90 and 90'
    }

    const lngNum = parseFloat(longitude)
    if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      newErrors.longitude = 'Longitude must be between -180 and 180'
    }

    if (!dateTime) {
      newErrors.dateTime = 'Observation date and time is required'
    }

    if (!imageUrl) {
      newErrors.image = 'An incident photograph is required for verification'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setIsSubmitting(true)

    try {
      const created = addIncident({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status: 'Reported',
        locationName: locationName.trim(),
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        imageUrl: imageUrl,
        reporterName: currentUser.name,
        reporterContact: `${currentUser.name.toLowerCase().replace(/\s+/g, '.')}@demo-user.org`,
      })

      setSuccessReportId(created.id)
      setIsSubmitting(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      console.error('Failed to submit report:', err)
      setErrors({ form: 'An unexpected error occurred while saving the report.' })
      setIsSubmitting(false)
    }
  }

  const handleResetForm = () => {
    setTitle('')
    setDescription('')
    setLocationName('')
    setSuccessReportId(null)
    setErrors({})
    setImageUrl(DEMO_PRESET_PHOTOS[0].url)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Report Waste Incident
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            Intake Portal
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Submit geotagged waste observations, debris photographs, and spatial coordinates for verification.
        </p>
      </div>

      {/* Success Notification */}
      {successReportId && (
        <div className="p-5 bg-emerald-50 border border-emerald-300 rounded-xl shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-emerald-600 text-white shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-emerald-950">
                Waste Incident Reported Successfully!
              </h4>
              <p className="text-xs text-emerald-800 mt-1">
                Your report has been logged with ID{' '}
                <strong className="font-mono bg-emerald-100 px-1.5 py-0.5 rounded text-emerald-900">
                  {successReportId}
                </strong>{' '}
                and queued for Municipal Protocol Verification.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link to="/map">
                  <Button variant="primary" size="sm" icon={<Compass className="w-3.5 h-3.5" />}>
                    View on Hotspot Map
                  </Button>
                </Link>
                <Link to={`/incidents?id=${successReportId}`}>
                  <Button variant="secondary" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                    Open in Incident Management
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleResetForm}>
                  Submit Another Report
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form */}
        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Photograph Section */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                1. Upload Incident Photograph <span className="text-rose-500">*</span>
              </label>

              {/* Demo Photo Presets */}
              <div className="mb-3">
                <span className="text-[11px] text-slate-500 block mb-1">
                  Quick test: Select a simulated waste photograph preset:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_PRESET_PHOTOS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url)
                        setCategory(preset.category)
                        if (!title) setTitle(`${preset.label} Observation`)
                      }}
                      className={`text-[11px] px-2.5 py-1 rounded-md border transition cursor-pointer ${
                        imageUrl === preset.url
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* File upload input & drop area */}
              <label className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition bg-slate-50/50 hover:bg-emerald-50/30">
                <Camera className="w-6 h-6 text-emerald-700 mb-1" />
                <span className="text-xs font-semibold text-slate-800">
                  Click to browse or drop photograph file
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  Supports JPG, PNG, WEBP (Max 8MB)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </label>
              {errors.image && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.image}</p>
              )}
            </div>

            {/* 2. Incident Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                2. Incident Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Plastic bottle accumulation obstructing canal outlet"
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
                  Waste Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WasteCategory)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white cursor-pointer"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Urgency Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IncidentPriority)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white cursor-pointer"
                >
                  {PRIORITIES.map((prio) => (
                    <option key={prio} value={prio}>
                      {prio}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Description */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                3. Incident Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the estimated volume, surrounding environment, accessibility, and observed hazards (e.g., blocking culvert, foul odor, sharp metal edges)..."
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {errors.description && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.description}</p>
              )}
            </div>

            {/* 5. Location Details */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  4. Location & Geographic Coordinates <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  className="text-xs text-[#1b4332] hover:text-[#2d6a4f] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Use Simulated GPS Fix</span>
                </button>
              </div>

              <div>
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Street name, landmark, or sector (e.g. Demo Canal Greenway - South Culvert)"
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                {errors.locationName && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.locationName}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {errors.latitude && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.latitude}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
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
                5. Incident Date & Time <span className="text-rose-500">*</span>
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

            {/* Reporter metadata pill */}
            <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-600 flex items-center justify-between">
              <span>
                Submitting as: <strong>{currentUser.name}</strong> ({currentUser.role})
              </span>
              <span className="text-emerald-800 font-mono">Verified Session</span>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={isSubmitting}
                icon={<UploadCloud className="w-4 h-4" />}
              >
                Submit Waste Incident Report
              </Button>
            </div>
          </form>
        </div>

        {/* Right Column: AI Waste Analysis & Live Preview */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Waste Analysis Panel */}
          <AiAnalysisPanel
            imageUrl={imageUrl}
            reportedCategory={category}
            verificationStatus="Pending Review"
          />

          {/* Quick Guidance Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-2">
            <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-800" />
              Reporting Guidelines & Quality Assurance
            </h5>
            <ul className="list-disc list-inside space-y-1 text-slate-500 text-[11px] leading-relaxed">
              <li>Clear daylight photographs improve hotspot categorization accuracy.</li>
              <li>Include visible landmarks to accelerate municipal inspector verification.</li>
              <li>Hazardous materials (e-waste batteries, chemical cans) are routed to specialist HazMat units.</li>
              <li>All submissions enter <em>Pending Review</em> and cannot be auto-verified without protocol checks.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
