import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Eye, EyeOff, Info, Leaf, Loader2, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { LanguageSelector } from '../components/common/LanguageSelector'

export const LoginPage: React.FC = () => {
  const { login } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [showForgotInfo, setShowForgotInfo] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fromPath = (location.state as { from?: string } | null)?.from

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError(t('auth.login.errEmailRequired'))
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t('auth.login.errEmailInvalid'))
      return
    }
    if (!password) {
      setError(t('auth.login.errPasswordRequired'))
      return
    }

    setIsSubmitting(true)
    try {
      const authenticatedUser = await login(trimmedEmail, password, rememberMe)
      if (authenticatedUser.mustChangePassword) {
        navigate('/settings?changePassword=1', { replace: true })
        return
      }
      if (fromPath && fromPath !== '/login' && fromPath !== '/register') {
        navigate(fromPath, { replace: true })
        return
      }
      if (authenticatedUser.role === 'admin') {
        navigate('/admin/users', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.login.errGeneric'))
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
          {t('auth.login.title')}
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-600">
          {t('auth.login.subtitle')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xs border border-slate-200 rounded-2xl sm:px-8 space-y-5">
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
                htmlFor="login-email"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                {t('auth.login.emailLabel')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.login.emailPlaceholder')}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                {t('auth.login.passwordLabel')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.login.passwordPlaceholder')}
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
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-[#176B3A] focus:ring-[#176B3A]"
                />
                <span>{t('auth.login.rememberMe')}</span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotInfo((prev) => !prev)}
                className="font-semibold text-[#176B3A] hover:underline cursor-pointer"
              >
                {t('auth.login.forgotPassword')}
              </button>
            </div>

            {showForgotInfo && (
              <div className="p-3 rounded-lg bg-[#F4FAF6] border border-[#CBE5D4] text-xs text-slate-700 flex items-start gap-2">
                <Info className="w-4 h-4 text-[#176B3A] shrink-0 mt-0.5" />
                <span>{t('auth.login.forgotInfo')}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#176B3A] hover:bg-[#12542D] disabled:opacity-60 text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600 space-y-2">
            <p>
              {t('auth.login.newResident')}{' '}
              <Link to="/register" className="font-semibold text-[#176B3A] hover:underline">
                {t('auth.login.createAccount')}
              </Link>
            </p>
            <p>
              <Link to="/" className="text-slate-500 hover:text-slate-800">
                ← {t('common.backToHome')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
