import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout.jsx'
import { Loading } from './components/ui.jsx'
import { useAuth } from './lib/auth.jsx'
import { AuthPage } from './pages/AuthPage.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'

// pages with charts are loaded when they are opened, so the first screen stays light
const named = (load, name) => lazy(() => load().then((module) => ({ default: module[name] })))
const NetworkPage = named(() => import('./pages/NetworkPage.jsx'), 'NetworkPage')
const ExperimentsPage = named(() => import('./pages/ExperimentsPage.jsx'), 'ExperimentsPage')
const ExperimentPage = named(() => import('./pages/ExperimentPage.jsx'), 'ExperimentPage')
const ExperimentFormPage = named(() => import('./pages/ExperimentFormPage.jsx'), 'ExperimentFormPage')
const ResearchPage = named(() => import('./pages/ResearchPage.jsx'), 'ResearchPage')
const AdminPage = named(() => import('./pages/AdminPage.jsx'), 'AdminPage')

/** Only hides pages. The real protection is requireAuth / requireAdmin in the API. */
function Protected({ admin = false, children }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (admin && user.role !== 'admin') return <NotFoundPage />
  return children
}

export function App() {
  return (
    <Layout>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/network" element={<NetworkPage />} />
          <Route path="/research" element={<ResearchPage />} />
          <Route path="/experiments" element={<ExperimentsPage />} />
          <Route path="/experiments/new" element={<Protected><ExperimentFormPage /></Protected>} />
          <Route path="/experiments/:id" element={<ExperimentPage />} />
          <Route path="/experiments/:id/edit" element={<Protected><ExperimentFormPage /></Protected>} />
          <Route path="/admin" element={<Protected admin><AdminPage /></Protected>} />
          <Route path="/login" element={<AuthPage key="login" action="login" />} />
          <Route path="/register" element={<AuthPage key="register" action="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
