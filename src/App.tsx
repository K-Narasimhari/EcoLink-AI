import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { IncidentProvider } from './context/IncidentContext'
import { RequireAuth, RequireRoles } from './components/auth/RouteGuards'
import { AppLayout } from './components/layout/AppLayout'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { DashboardPage } from './pages/DashboardPage'
import { ReportWastePage } from './pages/ReportWastePage'
import { HotspotMapPage } from './pages/HotspotMapPage'
import { IncidentManagementPage } from './pages/IncidentManagementPage'
import { CleanupTrackingPage } from './pages/CleanupTrackingPage'
import { ImpactAnalyticsPage } from './pages/ImpactAnalyticsPage'
import { SettingsPage } from './pages/SettingsPage'
import { AdminUsersPage } from './pages/AdminUsersPage'

export function App() {
  return (
    <AuthProvider>
      <IncidentProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated Application Routes */}
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="report" element={<ReportWastePage />} />
                <Route path="map" element={<HotspotMapPage />} />
                <Route path="incidents" element={<IncidentManagementPage />} />
                <Route path="cleanup" element={<CleanupTrackingPage />} />
                <Route path="analytics" element={<ImpactAnalyticsPage />} />
                <Route
                  path="admin/users"
                  element={
                    <RequireRoles allowedRoles={['admin']}>
                      <AdminUsersPage />
                    </RequireRoles>
                  }
                />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </IncidentProvider>
    </AuthProvider>
  )
}

export default App
