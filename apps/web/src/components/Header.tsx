import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { BrandMark } from './BrandMark'

const NAV = [
  { to: '/app/hoje', label: 'Hoje' },
  { to: '/app/prateleira', label: 'Prateleira' },
  { to: '/app/dias', label: 'Dias de lavagem' },
  { to: '/app/cronograma', label: 'Cronograma' },
]

export function Header({ variant = 'app' }: { variant?: 'app' | 'landing' }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    // Fecha o menu mobile ao trocar de página.
    setLastPath(location.pathname)
    setOpen(false)
  }

  return (
    <header className={`header header--${variant}`}>
      <div className="header__inner">
        <Link to="/" className="header__brand" aria-label="cronella., página inicial">
          <BrandMark size={30} />
        </Link>

        {variant === 'landing' ? (
          <nav className="header__landing-nav" aria-label="Principal">
            <a href="#como-funciona" className="header__link">Como funciona</a>
            <a href="#perguntas" className="header__link">Perguntas</a>
            <Link to="/app/prateleira" className="btn btn--secondary btn--small"><span>Abrir app</span></Link>
          </nav>
        ) : (
          <>
            <button
              className="header__menu-button"
              aria-expanded={open}
              aria-controls="app-nav"
              onClick={() => setOpen((v) => !v)}
            >
              <span className="visually-hidden">{open ? 'Fechar menu' : 'Abrir menu'}</span>
              <span className={`burger ${open ? 'burger--open' : ''}`} aria-hidden="true"><span /><span /><span /></span>
            </button>
            <nav id="app-nav" className={`header__nav ${open ? 'header__nav--open' : ''}`} aria-label="Aplicativo">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => `header__link ${isActive ? 'is-active' : ''}`}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </>
        )}
      </div>
    </header>
  )
}
