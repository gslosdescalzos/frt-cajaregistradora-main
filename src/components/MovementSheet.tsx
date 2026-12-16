import { type FormEvent, useEffect, useRef, useState } from 'react'
import { type CashEvent, type MenuItem, type MovementType, api } from '../api'
import { breakdown, euros, parseEuros, toInput } from '../money'
import { TYPE_INFO } from '../types'
import { Icon } from './Icon'

const BILLS = [5, 10, 20, 50, 100]

type Mode = 'carta' | 'importe'

export function MovementSheet(props: {
  type: MovementType
  event: CashEvent
  onClose: () => void
  onSaved: (ev: CashEvent, message: string) => void
}) {
  const { type, event, onClose, onSaved } = props
  const info = TYPE_INFO[type]
  const [amount, setAmount] = useState('')
  const [received, setReceived] = useState('')
  const [concept, setConcept] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Carta: solo en ventas de tickets. null = cargando.
  const [menu, setMenu] = useState<MenuItem[] | null>(type === 'ticket' ? null : [])
  const [order, setOrder] = useState<Record<number, number>>({})
  const [mode, setMode] = useState<Mode>(type === 'ticket' ? 'carta' : 'importe')
  const amountRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (type !== 'ticket') return
    api
      .menu(event.id)
      .then((r) => {
        const active = r.items.filter((i) => i.active)
        setMenu(active)
        if (!active.length) setMode('importe')
      })
      .catch(() => {
        setMenu([])
        setMode('importe')
      })
  }, [type, event.id])

  useEffect(() => {
    if (mode === 'importe' && menu !== null) amountRef.current?.focus()
  }, [mode, menu])

  const lines = (menu ?? []).filter((m) => order[m.id]).map((m) => ({ item: m, qty: order[m.id]! }))
  const orderCents = lines.reduce((acc, l) => acc + l.item.price_cents * l.qty, 0)
  const amountCents = mode === 'carta' ? orderCents || null : parseEuros(amount)
  const receivedCents = parseEuros(received)
  const takesCash = type !== 'material'
  const change = amountCents !== null && receivedCents !== null ? receivedCents - amountCents : null
  const bump = (id: number, d: number) =>
    setOrder((o) => {
      const next = { ...o, [id]: Math.max(0, (o[id] ?? 0) + d) }
      if (!next[id]) delete next[id]
      return next
    })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (mode === 'carta' && !lines.length) return setError('Toca los productos que pide el cliente')
    if (amountCents === null || amountCents <= 0) return setError('Escribe un importe válido, por ejemplo 12,50')
    if (type !== 'ticket' && !concept.trim())
      return setError(type === 'pago' ? 'Indica quién paga y de qué es el pago' : 'Indica qué se ha comprado')
    if (takesCash && received && receivedCents === null) return setError('El efectivo recibido no es válido')
    if (change !== null && change < 0) return setError(`Faltan ${euros(-change)}: el cliente ha dado menos de lo que cuesta`)
    setBusy(true)
    try {
      const r = await api.addMovement(event.id, {
        type,
        ...(mode === 'carta'
          ? { items: lines.map((l) => ({ menu_item_id: l.item.id, qty: l.qty })) }
          : { amount: amountCents / 100 }),
        concept: concept.trim(),
        received: takesCash && receivedCents !== null ? receivedCents / 100 : undefined,
      })
      const base = `${info.label}: ${euros(amountCents)}`
      onSaved(r.event, r.change_cents ? `${base} · Devuelve ${euros(r.change_cents)}` : base)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form
        className={`sheet sheet-${type} ${mode === 'carta' && menu?.length ? 'sheet-wide' : ''}`}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
      >
        <header className="sheet-head">
          <div>
            <h2 id="sheet-title">{info.label}</h2>
            <p className="muted">{info.hint}</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Cerrar">
            <Icon name="x" />
          </button>
        </header>
        <div className="sheet-body">

        {type === 'ticket' && menu !== null && menu.length > 0 && (
          <div className="segmented" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'carta'} className={mode === 'carta' ? 'on' : ''} onClick={() => setMode('carta')}>
              De la carta
            </button>
            <button type="button" role="tab" aria-selected={mode === 'importe'} className={mode === 'importe' ? 'on' : ''} onClick={() => setMode('importe')}>
              Importe libre
            </button>
          </div>
        )}

        {type !== 'ticket' && (
          <label className="field">
            <span>{type === 'pago' ? '¿Quién paga y de qué?' : '¿Qué se ha comprado?'}</span>
            <input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder={type === 'pago' ? 'Ej.: Campamento de Navidad – Lucía García' : 'Ej.: Vasos, servilletas, carbón…'}
              maxLength={140}
              autoFocus
            />
          </label>
        )}

        {mode === 'carta' && menu && menu.length > 0 && (
          <div className="order">
            {groupByCategory(menu).map(([cat, items]) => (
              <div key={cat} className="menu-group">
                {cat && <h3>{cat}</h3>}
                <div className="menu-grid">
                  {items.map((m) => (
                    <button type="button" key={m.id} className={`menu-btn ${order[m.id] ? 'picked' : ''}`} onClick={() => bump(m.id, 1)}>
                      <span className="menu-name">{m.name}</span>
                      <span className="menu-price">{euros(m.price_cents)}</span>
                      {order[m.id] ? <span className="menu-qty">{order[m.id]}</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {lines.length > 0 && (
              <div className="order-lines">
                <ul>
                  {lines.map((l) => (
                    <li key={l.item.id}>
                      <button type="button" className="btn btn-icon btn-sm btn-round" onClick={() => bump(l.item.id, -1)} aria-label={`Quitar un ${l.item.name}`}>
                        <Icon name="minus" size={16} />
                      </button>
                      <span className="order-qty">{l.qty}×</span>
                      <span className="order-name">{l.item.name}</span>
                      <strong>{euros(l.item.price_cents * l.qty)}</strong>
                      <button type="button" className="btn btn-icon btn-sm btn-round" onClick={() => bump(l.item.id, 1)} aria-label={`Añadir otro ${l.item.name}`}>
                        <Icon name="plus" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="order-total">
                  <button type="button" className="btn btn-link" onClick={() => setOrder({})}>
                    Vaciar
                  </button>
                  <span>Total</span>
                  <strong>{euros(orderCents)}</strong>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'importe' && (
          <>
            <label className="field">
              <span>{type === 'ticket' ? 'Importe en tickets' : 'Importe'}</span>
              <div className="money-input">
                <input ref={amountRef} inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
                <span>€</span>
              </div>
            </label>
            {type === 'ticket' && (
              <div className="quick">
                {menu !== null && !menu.length && (
                  <p className="muted small">¿Quieres que la cuenta salga sola? Añade la carta del evento en Ajustes.</p>
                )}
              </div>
            )}
          </>
        )}

        {takesCash && (
          <div className="calc">
            <label className="field field-inline">
              <span>Te da</span>
              <div className="money-input">
                <input inputMode="decimal" autoComplete="off" value={received} onChange={(e) => setReceived(e.target.value)} placeholder="Opcional" />
                <span>€</span>
              </div>
            </label>
            <div className="chips chips-6">
              <button type="button" className="chip" disabled={amountCents === null} onClick={() => amountCents !== null && setReceived(toInput(amountCents))}>
                Justo
              </button>
              {BILLS.map((v) => (
                <button
                  type="button"
                  key={v}
                  className={`chip ${amountCents !== null && v * 100 >= amountCents ? 'chip-bill' : ''}`}
                  onClick={() => setReceived(String(v))}
                >
                  {v} €
                </button>
              ))}
            </div>
            <div className={`change ${change !== null && change < 0 ? 'change-bad' : ''}`} aria-live="polite">
              {change === null ? (
                <span className="muted">Pon lo que te da y te digo el cambio</span>
              ) : change < 0 ? (
                <>
                  <span>Faltan</span>
                  <strong>{euros(-change)}</strong>
                </>
              ) : (
                <>
                  <span>Cambio</span>
                  <strong>{euros(change)}</strong>
                </>
              )}
            </div>
          </div>
        )}

        {type === 'ticket' && (
          <label className="field">
            <span>Nota (opcional)</span>
            <input value={concept} onChange={(e) => setConcept(e.target.value)} maxLength={140} />
          </label>
        )}

        </div>
        <footer className="sheet-foot">
          {amountCents !== null && amountCents > 0 && (type === 'ticket' || change !== null) && (
            <div className="foot-summary" aria-live="polite">
              {type === 'ticket' ? <TicketsToGive amount={amountCents} values={event.ticket_values} /> : <span />}
              {change !== null && (
                <span className={`foot-change ${change < 0 ? 'bad' : ''}`}>
                  {change < 0 ? 'Faltan' : 'Cambio'} <strong>{euros(Math.abs(change))}</strong>
                </span>
              )}
            </div>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className={`btn btn-lg btn-${type}`} disabled={busy}>
            {busy ? 'Guardando…' : `${info.action}${amountCents ? ` · ${euros(amountCents)}` : ''}`}
          </button>
        </footer>
      </form>
    </div>
  )
}

/** Productos agrupados por sección, en el orden de la carta. */
export function groupByCategory<T extends { category: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const it of items) {
    const key = it.category.trim()
    groups.set(key, [...(groups.get(key) ?? []), it])
  }
  return [...groups]
}

/** Qué tickets darle al cliente para ese importe, con los valores que hay. */
function TicketsToGive({ amount, values }: { amount: number; values: number[] }) {
  const { lines, rest } = breakdown(amount, values)
  return (
    <div className="give">
      <span>Entrega</span>
      <div className="give-tickets">
        {lines.map((l) => (
          <span key={l.value} className="ticket">
            <strong>{l.qty}×</strong> {toInput(l.value)} €
          </span>
        ))}
        {rest > 0 && <span className="muted small">y {euros(rest)} sin ticket exacto</span>}
      </div>
    </div>
  )
}
