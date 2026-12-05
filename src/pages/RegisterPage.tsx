import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { LanguageSelector } from '../components/common/LanguageSelector'

export const RegisterPage: React.FC = () => {
  const { register } = useAuth()
  const { t } = useTranslation()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successEmail, setSuccessEmail] = useState<string | null>(null)

  const passwordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /\d/.test(password),
  }
  const passwordStrong = Object.values(passwordChecks).every(Boolean)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (fullName.trim().length < 2) {
      setError(t('auth.register.errNameMin'))
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('auth.register.errEmailInvalid'))
      return
    }
    if (!passwordStrong) {
      setError(t('auth.register.errPasswordWeak'))
      return
    }
    if (password !== confirmPassword) {
      setError(t('auth.register.errMismatch'))
      return
    }

    setIsSubmitting(true)
    try {
      const created = await register(fullName.trim(), email.trim(), password)
      setSuccessEmail(created.email)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.register.errGeneric'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F4FAF6] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <LanguageSelector />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-[#176B3A] text-white flex items-center justify-center shadow-xs">
            <Leaf className="w-5 h-5" />
          </span>
          <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
            EcoLink <span className="text-[#176B3A]">AI</span>
          </span>
        </Link>
        <h1 className="mt-6 text-center text-2xl font-extrabold text-slate-900 tracking-tight">
          {t('auth.register.title')}
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-600">
          {t('auth.register.subtitle')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xs border border-slate-200 rounded-2xl sm:px-8 space-y-5">
          {successEmail ? (
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-[#EBF5EE] text-[#176B3A] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {t('auth.register.successTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {t('auth.register.successDesc', { email: successEmail })}
              </p>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center py-2.5 px-4 rounded-lg bg-[#176B3A] hover:bg-[#12542D] text-white text-sm font-semibold transition-colors"
              >
                {t('auth.register.continueLogin')}
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    {t('auth.register.nameLabel')}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('auth.register.namePlaceholder')}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    {t('auth.register.emailLabel')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    {t('auth.register.passwordLabel')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('auth.register.passwordPlaceholder')}
                      className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      aria-label={
                        showPassword ? t('auth.login.hidePassword') : t('auth.login.showPassword')
                      }
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                    {[
                      { ok: passwordChecks.length, label: t('auth.register.ruleLength') },
                      { ok: passwordChecks.upper, label: t('auth.register.ruleUpper') },
                      { ok: passwordChecks.lower, label: t('auth.register.ruleLower') },
                      { ok: passwordChecks.digit, label: t('auth.register.ruleDigit') },
                    ].map((rule) => (
                      <span
                        key={rule.label}
                        className={rule.ok ? 'text-[#176B3A] font-medium' : 'text-slate-400'}
                      >
                        {rule.ok ? '✓' : '○'} {rule.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    {t('auth.register.confirmLabel')}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t('auth.register.confirmPlaceholder')}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#176B3A] hover:bg-[#12542D] disabled:opacity-60 text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
                  </span>
                </button>
              </form>

              <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
                {t('auth.register.alreadyHave')}{' '}
                <Link to="/login" className="font-semibold text-[#176B3A] hover:underline">
                  {t('auth.register.signIn')}
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
