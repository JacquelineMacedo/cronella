import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom'
import '@fontsource/playfair-display/latin-500.css'
import '@fontsource/playfair-display/latin-500-italic.css'
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/latin-600.css'
import './styles/tokens.css'
import './styles/global.css'
import { ToastProvider } from './components/Toast'
import { EmptyState } from './components/ui'
import { AppLayout } from './pages/AppLayout'
import { BrandPage } from './pages/BrandPage'
import { CalendarPage } from './pages/CalendarPage'
import { LandingPage } from './pages/LandingPage'
import { ProductEditorPage } from './pages/ProductEditorPage'
import { ShelfPage } from './pages/ShelfPage'
import { TodayPage } from './pages/TodayPage'
import { WashDaysPage } from './pages/WashDaysPage'

// A prévia roda dentro de uma página hospedada que não aceita rotas na URL: navegação em memória.
const Router = import.meta.env.VITE_PREVIA ? MemoryRouter : BrowserRouter

function NotFound() {
  return (
    <main className="page">
      <EmptyState title="Página não encontrada" action={<Link className="btn btn--primary" to="/"><span>Voltar ao início</span></Link>} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/marca" element={<BrandPage />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Navigate to="/app/hoje" replace />} />
            <Route path="hoje" element={<TodayPage />} />
            <Route path="prateleira" element={<ShelfPage />} />
            <Route path="prateleira/novo" element={<ProductEditorPage />} />
            <Route path="prateleira/:id" element={<ProductEditorPage />} />
            <Route path="dias" element={<WashDaysPage />} />
            <Route path="cronograma" element={<CalendarPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </ToastProvider>
  </StrictMode>,
)
