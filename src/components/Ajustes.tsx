import { type FormEvent, useEffect, useState } from 'react'
import { type AdminUser, type CashEvent, type User, API_URL, api } from '../api'
import { formatValues, parseValues, toInput } from '../money'
import { Icon } from './Icon'
import { MenuEditor } from './MenuEditor'

export function Ajustes(props: {
  user: User
  event: CashEvent | null
  onEventUpdated: (ev: CashEvent) => void
  onEventDeleted: () => void
}) {
  return (
    <div className="stack settings-grid">
      {props.event && (
        <div className="wide">
          <MenuEditor event={props.event} />
        </div>
      )}
      {props.event && <EventSettings event={props.event} onUpdated={props.onEventUpdated} />}
      {props.event && props.user.is_admin && <DeleteEvent event={props.event} onDeleted={props.onEventDeleted} />}
      <MyPassword />
      {props.user.is_admin && <Users me={props.user} />}
      <p className="muted small center wide">Servidor: {API_URL}</p>
    </div>
  )
}

function useForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<string>) => {
    setBusy(true)
    setMsg(null)
    try {
      setMsg({ ok: true, text: await fn() })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  const view = msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>
  return { busy, run, view }
}

function EventSettings({ event, onUpdated }: { event: CashEvent; onUpdated: (ev: CashEvent) => void }) {
  const [name, setName] = useState(event.name)
  const [date, setDate] = useState(event.event_date)
  const [opening, setOpening] = useState(toInput(event.opening_cash_cents))
  const [values, setValues] = useState(formatValues(event.ticket_values))
  const f = useForm()

  useEffect(() => {
    setName(event.name)
    setDate(event.event_date)
    setOpening(toInput(event.opening_cash_cents))
    setValues(formatValues(event.ticket_values))
  }, [event.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e: FormEvent) => {
    e.preventDefault()
    f.run(async () => {
      const ticket_values = parseValues(values)
      if (!ticket_values) throw new Error('Escribe los valores de los tickets separados por puntos o espacios, por ejemplo 0,50 · 1 · 2 · 5 · 10')
      const r = await api.updateEvent(event.id, {
        name,
        event_date: date,
        opening_cash: (opening || '0').replace(',', '.'),
        ticket_values,
      })
      onUpdated(r.event)
      return 'Guardado'
    })
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>Este evento</h2>
      <label className="field">
        <span>Nombre</span>
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Fecha</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label className="field">
          <span>Valores de los tickets (€)</span>
          <input value={values} onChange={(e) => setValues(e.target.value)} placeholder="0,50 · 1 · 2 · 5 · 10" required />
        </label>
      </div>
      <label className="field">
        <span>Fondo inicial</span>
        <div className="money-input">
          <input inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} />
          <span>€</span>
        </div>
      </label>
      {f.view}
      <button className="btn btn-primary" disabled={f.busy}>
        Guardar
      </button>
    </form>
  )
}

function DeleteEvent({ event, onDeleted }: { event: CashEvent; onDeleted: () => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const f = useForm()
  const s = event.summary
  const count = s.tickets.count + s.materials.count + s.payments.count
  const matches = name.trim().toLowerCase() === event.name.trim().toLowerCase()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!matches) return
    await f.run(async () => {
      await api.deleteEvent(event.id, name)
      onDeleted()
      return 'Evento borrado'
    })
  }

  if (!open) {
    return (
      <section className="card danger-zone">
        <h2>Borrar este evento</h2>
        <p className="muted small">Se borran la caja, sus {count} movimientos y su carta. No se puede deshacer.</p>
        <button type="button" className="btn btn-danger-outline" onClick={() => setOpen(true)}>
          <Icon name="x" size={18} /> Borrar evento…
        </button>
      </section>
    )
  }

  return (
    <form className="card form danger-zone" onSubmit={submit}>
      <h2>Borrar «{event.name}»</h2>
      <p className="small">
        Se borrarán para siempre {count} {count === 1 ? 'movimiento' : 'movimientos'}, la carta y el cierre de este evento.
        Si quieres conservar las cuentas, descarga antes el CSV en Cuentas.
      </p>
      <label className="field">
        <span>Escribe el nombre del evento para confirmar</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={event.name} autoComplete="off" autoFocus />
      </label>
      {f.view}
      <div className="row-buttons">
        <button type="button" className="btn btn-outline" onClick={() => { setOpen(false); setName('') }}>
          Cancelar
        </button>
        <button className="btn btn-danger" disabled={!matches || f.busy}>
          Borrar para siempre
        </button>
      </div>
    </form>
  )
}

function MyPassword() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const f = useForm()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    f.run(async () => {
      await api.changeMyPassword(current, next)
      setCurrent('')
      setNext('')
      return 'Contraseña cambiada'
    })
  }
  return (
    <form className="card form" onSubmit={submit}>
      <h2>Mi contraseña</h2>
      <div className="grid-2">
        <label className="field">
          <span>Actual</span>
          <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </label>
        <label className="field">
          <span>Nueva (mínimo 8)</span>
          <input type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
        </label>
      </div>
      {f.view}
      <button className="btn btn-outline" disabled={f.busy}>
        Cambiar contraseña
      </button>
    </form>
  )
}

function Users({ me }: { me: User }) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const f = useForm()
  const load = () => api.users().then((r) => setUsers(r.users))

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    f.run(async () => {
      await api.createUser({ username: username.trim(), display_name: displayName.trim(), password, is_admin: isAdmin })
      setUsername('')
      setDisplayName('')
      setPassword('')
      setIsAdmin(false)
      await load()
      return `Usuario ${username.trim()} creado`
    })
  }

  const toggle = (u: AdminUser) =>
    f.run(async () => {
      await api.updateUser(u.id, { active: !u.active })
      await load()
      return u.active ? `${u.username} ya no puede entrar` : `${u.username} puede volver a entrar`
    })

  const reset = (u: AdminUser) => {
    const pw = prompt(`Nueva contraseña para ${u.username} (mínimo 8 caracteres):`)
    if (!pw) return
    f.run(async () => {
      await api.updateUser(u.id, { password: pw })
      return `Contraseña de ${u.username} cambiada`
    })
  }

  return (
    <section className="card form">
      <h2>Usuarios</h2>
      <ul className="users">
        {users.map((u) => (
          <li key={u.id} className={u.active ? '' : 'inactive'}>
            <div>
              <strong>{u.display_name}</strong>
              <span className="muted">
                {u.username}
                {u.is_admin ? ' · administrador' : ''}
                {u.active ? '' : ' · desactivado'}
              </span>
            </div>
            <div className="row-buttons">
              <button className="btn btn-sm btn-outline" onClick={() => reset(u)}>
                Contraseña
              </button>
              {u.id !== me.id && (
                <button className="btn btn-sm btn-outline" onClick={() => toggle(u)}>
                  {u.active ? 'Desactivar' : 'Activar'}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="form">
        <h3>Añadir usuario</h3>
        <div className="grid-2">
          <label className="field">
            <span>Usuario</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" required pattern="[a-zA-Z0-9._\-]{3,32}" title="3 a 32 letras, números, puntos o guiones" />
          </label>
          <label className="field">
            <span>Nombre visible</span>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Opcional" />
          </label>
        </div>
        <label className="field">
          <span>Contraseña (mínimo 8)</span>
          <input type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <label className="check">
          <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} /> Administrador (puede gestionar usuarios)
        </label>
        {f.view}
        <button className="btn btn-primary" disabled={f.busy}>
          Crear usuario
        </button>
      </form>
    </section>
  )
}
