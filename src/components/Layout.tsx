import type { ReactNode } from 'react'
import type { CashEvent, User } from '../api'
import type { Route } from '../hooks'
import { dateLabel } from '../money'
import { Icon, type IconName } from './Icon'

const NAV: { route: Route; label: string; icon: IconName }[] = [
  { route: 'caja', label: 'Caja', icon: 'caja' },
  { route: 'movimientos', label: 'Movimientos', icon: 'list' },
  { route: 'cierre', label: 'Cuentas', icon: 'sum' },
  { route: 'cajas', label: 'Eventos', icon: 'flag' },
  { route: 'ajustes', label: 'Ajustes', icon: 'gear' },
]

export function Layout(props: {
  user: User
  event: CashEvent | null
  route: Route
  go: (r: Route) => void
  onLogout: () => void
  children: ReactNode
}) {
  const { user, event, route, go, onLogout, children } = props
  return (
    <div className="shell">
      <header className="topbar">
        <img className="topbar-logo" src="./brand/logo-blanco.webp" alt="" />
        <div className="topbar-title">
          <strong>{event ? event.name : 'Caja registradora'}</strong>
          <span>
            {event && (
              <>
                {dateLabel(event.event_date)} · <span className={`status-dot ${event.status}`} />
                {event.status === 'open' ? 'Abierta' : 'Cerrada'} ·{' '}
              </>
            )}
            {user.display_name}
          </span>
        </div>
        <button className="btn btn-icon btn-on-dark" onClick={onLogout} aria-label="Salir" title="Salir">
          <Icon name="logout" />
        </button>
      </header>
      {event?.status === 'closed' && route !== 'cajas' && (
        <div className="banner">Caja cerrada. Para apuntar más, reábrela en «Cuentas».</div>
      )}
      <main className="content">{children}</main>
      <nav className="tabbar" aria-label="Secciones">
        {NAV.map((n) => (
          <button
            key={n.route}
            className={`tab ${route === n.route ? 'active' : ''}`}
            onClick={() => go(n.route)}
            aria-current={route === n.route ? 'page' : undefined}
            disabled={!event && n.route !== 'cajas' && n.route !== 'ajustes'}
          >
            <Icon name={n.icon} size={22} />
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
