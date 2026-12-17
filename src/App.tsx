import { useCallback, useEffect, useState } from 'react'
import { type CashEvent, type User, api, getToken, setToken, setUnauthorizedHandler } from './api'
import { Cajas } from './components/Cajas'
import { CajaHome } from './components/CajaHome'
import { Cierre } from './components/Cierre'
import { Layout } from './components/Layout'
import { Login } from './components/Login'
import { Movimientos } from './components/Movimientos'
import { Ajustes } from './components/Ajustes'
import { usePolling, useRoute } from './hooks'

const EVENT_KEY = 'caja.event'

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(!!getToken())
  const [route, go] = useRoute()
  const [event, setEvent] = useState<CashEvent | null>(null)
  const [eventId, setEventIdState] = useState<number | null>(() => Number(localStorage.getItem(EVENT_KEY)) || null)
  // Sube cada vez que cambia algo, para que las listas se recarguen.
  const [version, setVersion] = useState(0)

  const setEventId = (id: number | null) => {
    setEventIdState(id)
    if (id) localStorage.setItem(EVENT_KEY, String(id))
    else localStorage.removeItem(EVENT_KEY)
  }

  const logout = useCallback(() => {
    api.logout().catch(() => {})
    setToken(null)
    setUser(null)
    setEvent(null)
    history.replaceState(null, '', location.pathname)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      setUser(null)
    })
    if (!getToken()) return
    api
      .me()
      .then((r) => setUser(r.user))
      .catch(() => {})
      .finally(() => setChecking(false))
  }, [])

  // Caja activa: la guardada o, si no hay, la abierta más reciente.
  const loadEvent = useCallback(async () => {
    if (!user) return
    if (eventId) {
      try {
        setEvent((await api.event(eventId)).event)
        return
      } catch {
        /* se borró o no existe: busca otra */
      }
    }
    const { events } = await api.events()
    const pick = events.find((e) => e.status === 'open') ?? events[0] ?? null
    setEvent(pick)
    setEventId(pick?.id ?? null)
  }, [user, eventId])

  useEffect(() => {
    loadEvent().catch(() => {})
  }, [loadEvent])

  const refresh = useCallback(() => {
    loadEvent().catch(() => {})
    setVersion((v) => v + 1)
  }, [loadEvent])
  usePolling(refresh, 20_000, !!user)

  if (checking) return <div className="splash"><img src="./brand/logo.webp" alt="" /></div>
  if (!user) return <Login onLogin={(u) => setUser(u)} />

  const updated = (ev: CashEvent) => {
    setEvent(ev)
    setVersion((v) => v + 1)
  }

  const needsEvent = !event && route !== 'ajustes'

  return (
    <Layout user={user} event={event} route={needsEvent ? 'cajas' : route} go={go} onLogout={logout}>
      {needsEvent || route === 'cajas' ? (
        <Cajas
          current={event}
          onPick={(ev) => {
            setEventId(ev.id)
            setEvent(ev)
            go('caja')
          }}
          version={version}
        />
      ) : route === 'ajustes' ? (
        <Ajustes
          user={user}
          event={event}
          onEventUpdated={updated}
          onEventDeleted={() => {
            setEvent(null)
            setEventId(null)
            setVersion((v) => v + 1)
            go('cajas')
          }}
        />
      ) : route === 'movimientos' ? (
        <Movimientos event={event!} version={version} onChanged={updated} />
      ) : route === 'cierre' ? (
        <Cierre event={event!} version={version} onChanged={updated} />
      ) : (
        <CajaHome event={event!} version={version} onChanged={updated} go={go} />
      )}
    </Layout>
  )
}
