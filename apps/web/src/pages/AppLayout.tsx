import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'
import { ErrorState } from '../components/ui'
import { ApiError, ensureSession } from '../lib/api'

export function AppLayout() {
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    ensureSession().then(
      () => setError(null),
      (e) => setError(e instanceof ApiError ? e.message : 'Não foi possível iniciar a sessão.'),
    )
  }, [attempt])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Header />
      <p className="demo-banner" role="note">
        {import.meta.env.VITE_PREVIA ? (
          <><strong>Prévia:</strong> tudo fica salvo só neste aparelho.</>
        ) : (
          <><strong>Modo demonstração:</strong> seus dados ficam só neste navegador e são apagados após 30 dias sem uso.</>
        )}
      </p>
      <main id="conteudo" className="app-main">
        {error ? <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} /> : <Outlet />}
      </main>
    </div>
  )
}
