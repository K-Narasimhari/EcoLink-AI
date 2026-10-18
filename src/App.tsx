import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { IncidentProvider } from './context/IncidentContext'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { ReportWastePage } from './pages/ReportWastePage'
import { HotspotMapPage } from './pages/HotspotMapPage'
import { IncidentManagementPage } from './pages/IncidentManagementPage'
import { CleanupTrackingPage } from './pages/CleanupTrackingPage'
import { ImpactAnalyticsPage } from './pages/ImpactAnalyticsPage'
import { SettingsPage } from './pages/SettingsPage'

export function App() {
  return (
    <IncidentProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="report" element={<ReportWastePage />} />
            <Route path="map" element={<HotspotMapPage />} />
            <Route path="incidents" element={<IncidentManagementPage />} />
            <Route path="cleanup" element={<CleanupTrackingPage />} />
            <Route path="analytics" element={<ImpactAnalyticsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </IncidentProvider>
  )
}

export default App
