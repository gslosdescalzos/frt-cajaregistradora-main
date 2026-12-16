import { type FormEvent, useEffect, useState } from 'react'
import { type CashEvent, api } from '../api'
import { Icon } from './Icon'
import { dateLabel, euros, parseValues, today } from '../money'

export function Cajas(props: { current: CashEvent | null; onPick: (ev: CashEvent) => void; version: number }) {
  const { current, onPick, version } = props
  const [events, setEvents] = useState<CashEvent[] | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    api
      .events()
      .then((r) => {
        setEvents(r.events)
        if (!r.events.length) setCreating(true)
      })
      .catch(() => setEvents([]))
  }, [version])

  return (
    <div className="stack">
      {creating ? (
        <NewEvent onCreated={onPick} onCancel={events?.length ? () => setCreating(false) : undefined} />
      ) : (
        <button className="btn btn-primary btn-block" onClick={() => setCreating(true)}>
          <Icon name="plus" size={18} /> Abrir caja para un evento nuevo
        </button>
      )}
      <section className="card">
        <div className="card-head">
          <h2>Eventos</h2>
        </div>
        {events === null ? (
          <p className="empty">Cargando…</p>
        ) : !events.length ? (
          <p className="empty">Aún no hay ninguna caja. Crea la primera para empezar a apuntar.</p>
        ) : (
          <ul className="events">
            {events.map((ev) => (
              <li key={ev.id}>
                <button className={`event-row ${current?.id === ev.id ? 'current' : ''}`} onClick={() => onPick(ev)}>
                  <div>
                    <strong>{ev.name}</strong>
                    <span className="muted">
                      {dateLabel(ev.event_date)} · {ev.status === 'open' ? 'Abierta' : 'Cerrada'}
                      {current?.id === ev.id ? ' · En uso' : ''}
                    </span>
                  </div>
                  <div className="event-figs">
                    <strong className={ev.summary.event_result_cents < 0 ? 'neg' : ''}>{euros(ev.summary.event_result_cents)}</strong>
                    <span className="muted">resultado</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function NewEvent(props: { onCreated: (ev: CashEvent) => void; onCancel?: () => void }) {
  const [name, setName] = useState('Zambomba')
  const [date, setDate] = useState(today())
  const [opening, setOpening] = useState('')
  const [values, setValues] = useState('0,50 · 1 · 2 · 5 · 10')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!parseValues(values)) return setError('Escribe los valores de los tickets separados por puntos o espacios, por ejemplo 0,50 · 1 · 2 · 5 · 10')
    setBusy(true)
    try {
      const r = await api.createEvent({
        name,
        event_date: date,
        opening_cash: (opening || '0').replace(',', '.'),
        ticket_values: parseValues(values) ?? [0.5, 1, 2, 5, 10],
      })
      props.onCreated(r.event)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>Nueva caja</h2>
      <label className="field">
        <span>Evento</span>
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
        <span>Fondo inicial (el cambio con el que abres la caja)</span>
        <div className="money-input">
          <input inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" />
          <span>€</span>
        </div>
      </label>
      {error && <p className="error">{error}</p>}
      <div className="row-buttons">
        {props.onCancel && (
          <button type="button" className="btn btn-outline" onClick={props.onCancel}>
            Cancelar
          </button>
        )}
        <button className="btn btn-primary" disabled={busy}>
          Abrir caja
        </button>
      </div>
    </form>
  )
}
