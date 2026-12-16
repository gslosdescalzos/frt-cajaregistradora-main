import { useEffect, useState } from 'react'
import { type CashEvent, type Movement, type MovementType, api } from '../api'
import { euros } from '../money'
import { TYPE_INFO } from '../types'
import { MovementList } from './MovementList'

type Filter = 'all' | MovementType | 'voided'

export function Movimientos(props: { event: CashEvent; version: number; onChanged: (ev: CashEvent) => void }) {
  const { event, version, onChanged } = props
  const [movements, setMovements] = useState<Movement[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .movements(event.id)
      .then((r) => setMovements(r.movements))
      .catch((e) => setError(e.message))
  }, [event.id, version])

  async function voidOne(m: Movement) {
    const label = `${m.concept || TYPE_INFO[m.type].label} (${euros(m.amount_cents)})`
    if (!confirm(`¿Anular «${label}»? Dejará de contar en la caja.`)) return
    try {
      onChanged((await api.voidMovement(m.id)).event)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const shown = movements.filter((m) =>
    filter === 'all' ? !m.voided_at : filter === 'voided' ? !!m.voided_at : m.type === filter && !m.voided_at,
  )
  const total = shown.reduce((acc, m) => acc + TYPE_INFO[m.type].sign * m.amount_cents, 0)
  const multiDay = new Set(movements.map((m) => m.created_at.slice(0, 10))).size > 1

  const FILTERS: [Filter, string][] = [
    ['all', 'Todos'],
    ['ticket', 'Tickets'],
    ['material', 'Materiales'],
    ['pago', 'Pagos'],
    ['voided', 'Anulados'],
  ]

  return (
    <div className="stack">
      <div className="filters" role="tablist">
        {FILTERS.map(([f, label]) => (
          <button key={f} role="tab" aria-selected={filter === f} className={`filter ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      <section className="card">
        <div className="card-head">
          <h2>
            {shown.length} {shown.length === 1 ? 'movimiento' : 'movimientos'}
          </h2>
          {filter !== 'voided' && <strong className={`card-figure ${total < 0 ? 'neg' : ''}`}>{euros(total)}</strong>}
        </div>
        <MovementList movements={shown} onVoid={event.status === 'open' ? voidOne : undefined} showDay={multiDay} />
      </section>
    </div>
  )
}
