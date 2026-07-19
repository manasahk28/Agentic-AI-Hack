import React, { Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Dashboard from './pages/Dashboard'
import ThemeDetail from './pages/ThemeDetail'
import InsightsLibrary from './pages/InsightsLibrary'

// Loading fallback
const LoadingFallback = () => (
  <div className="min-h-screen bg-bg-primary flex items-center justify-center">
    <div className="text-center space-y-4">
      <div className="inline-block w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
      <p className="text-text-muted">Loading...</p>
    </div>
  </div>
)

export default function App() {
  return (
    <>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/theme/:themeName" element={<ThemeDetail />} />
          <Route path="/insights-library" element={<InsightsLibrary />} />
        </Routes>
      </Suspense>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#1E1B4B',
            border: '1px solid #C7D2FE',
            borderRadius: '0.75rem',
            boxShadow: '0 20px 50px rgba(99, 102, 241, 0.15)',
            fontSize: '14px',
            fontWeight: '600',
          },
          success: {
            style: {
              background: '#F0FDF4',
              color: '#166534',
              border: '1px solid #BBF7D0',
            },
            iconTheme: {
              primary: '#10B981',
              secondary: '#F0FDF4',
            },
          },
          error: {
            style: {
              background: '#FEF2F2',
              color: '#991B1B',
              border: '1px solid #FECACA',
            },
            iconTheme: {
              primary: '#EF4444',
              secondary: '#FEF2F2',
            },
          },
        }}
      />
    </>
  )
}
