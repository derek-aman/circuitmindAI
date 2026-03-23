import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store/authStore'
import AuthPage from './pages/AuthPage'
import AppLayout from './components/Layout/AppLayout'
import Dashboard from './pages/Dashboard'
import DebuggerPage from './pages/DebuggerPage'
import ComponentSelectorPage from './pages/ComponentSelectorPage'
import SpiceGenPage from './pages/SpiceGenPage'
import HistoryPage from './pages/HistoryPage'
import BuilderPage from './pages/BuilderPage'
import AnalyzerPage from './pages/AnalyzerPage'

function ProtectedLayout() {
  const { token } = useAuthStore()
  if (!token) return <Navigate to="/login" replace />
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a1d',
            color: '#f0f0f2',
            border: '1px solid #2a2a2e',
            fontSize: '13px',
            fontFamily: 'Syne, sans-serif',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="/app" element={<ProtectedLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="debug" element={<DebuggerPage />} />
          <Route path="components" element={<ComponentSelectorPage />} />
          <Route path="spice" element={<SpiceGenPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="builder" element={<BuilderPage />} />
          <Route path="analyzer" element={<AnalyzerPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}