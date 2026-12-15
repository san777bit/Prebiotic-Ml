import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout.jsx'
import { Loading } from './components/ui.jsx'
import { useAuth } from './lib/auth.jsx'
import { AuthPage } from './pages/AuthPage.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'

// every other page is loaded when it is opened, so the first screen stays light
const page = (load, name) => lazy(() => load().then((module) => ({ default: module[name] })))
const AtlasPage = page(() => import('./pages/AtlasPage.jsx'), 'AtlasPage')
const PathwayPage = page(() => import('./pages/PathwayPage.jsx'), 'PathwayPage')
const MoleculePage = page(() => import('./pages/MoleculePage.jsx'), 'MoleculePage')
const NetworksPage = page(() => import('./pages/NetworksPage.jsx'), 'NetworksPage')
const NetworkFormPage = page(() => import('./pages/NetworkFormPage.jsx'), 'NetworkFormPage')
const BuiltNetworkPage = page(() => import('./pages/BuiltNetworkPage.jsx'), 'BuiltNetworkPage')
const ReactorPage = page(() => import('./pages/ReactorPage.jsx'), 'ReactorPage')
const FormosePage = page(() => import('./pages/FormosePage.jsx'), 'FormosePage')
const ExperimentFormPage = page(() => import('./pages/ExperimentFormPage.jsx'), 'ExperimentFormPage')
const ExperimentPage = page(() => import('./pages/ExperimentPage.jsx'), 'ExperimentPage')
const ResearchPage = page(() => import('./pages/ResearchPage.jsx'), 'ResearchPage')
const AdminPage = page(() => import('./pages/AdminPage.jsx'), 'AdminPage')

/** Only hides pages. The real protection is requireAuth / requireAdmin in the API. */
function Protected({ admin = false, children }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  if (admin && user.role !== 'admin') return <NotFoundPage />
  return children
}

export function App() {
  return (
    <Layout>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/atlas" element={<AtlasPage />} />
          <Route path="/atlas/:slug" element={<PathwayPage />} />
          <Route path="/atlas/molecules/:slug" element={<MoleculePage />} />
          <Route path="/networks" element={<NetworksPage />} />
          <Route path="/networks/new" element={<Protected><NetworkFormPage /></Protected>} />
          <Route path="/networks/:id/edit" element={<Protected><NetworkFormPage /></Protected>} />
          <Route path="/networks/:id" element={<BuiltNetworkPage />} />
          <Route path="/reactor" element={<ReactorPage />} />
          <Route path="/reactor/network" element={<FormosePage />} />
          <Route path="/reactor/new" element={<Protected><ExperimentFormPage /></Protected>} />
          <Route path="/reactor/:id/edit" element={<Protected><ExperimentFormPage /></Protected>} />
          <Route path="/reactor/:id" element={<ExperimentPage />} />
          <Route path="/research" element={<ResearchPage />} />
          <Route path="/admin" element={<Protected admin><AdminPage /></Protected>} />
          <Route path="/login" element={<AuthPage key="login" action="login" />} />
          <Route path="/register" element={<AuthPage key="register" action="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
