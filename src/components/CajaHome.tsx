import { useEffect, useState } from 'react'
import { type CashEvent, type Movement, type MovementType, api } from '../api'
import type { Route } from '../hooks'
import { TYPE_INFO } from '../types'
import { Icon, type IconName } from './Icon'
import { MovementList } from './MovementList'
import { MovementSheet } from './MovementSheet'
import { SummaryCards } from './SummaryCards'

const ACTION_ICON: Record<MovementType, IconName> = { ticket: 'ticket', material: 'cart', pago: 'coin' }

export function CajaHome(props: {
  event: CashEvent
  version: number
  onChanged: (ev: CashEvent) => void
  go: (r: Route) => void
}) {
  const { event, version, onChanged, go } = props
  const [sheet, setSheet] = useState<MovementType | null>(null)
  const [recent, setRecent] = useState<Movement[]>([])
  const [toast, setToast] = useState('')
  const open = event.status === 'open'

  useEffect(() => {
    api
      .movements(event.id)
      .then((r) => setRecent(r.movements.filter((m) => !m.voided_at).slice(0, 5)))
      .catch(() => {})
  }, [event.id, version])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 6000)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <div className="stack">
      <SummaryCards event={event} />

      <section className="actions" aria-label="Apuntar movimiento">
        {(Object.keys(TYPE_INFO) as MovementType[]).map((t) => (
          <button key={t} className={`action action-${t}`} disabled={!open} onClick={() => setSheet(t)}>
            <span className="action-icon">
              <Icon name={ACTION_ICON[t]} size={22} />
            </span>
            <span className="action-label">{TYPE_INFO[t].button}</span>
            <span className="action-hint">{TYPE_INFO[t].hint}</span>
          </button>
        ))}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Últimos movimientos</h2>
          <button className="btn btn-link" onClick={() => go('movimientos')}>
            Ver todos
          </button>
        </div>
        <MovementList movements={recent} compact />
      </section>

      {sheet && (
        <MovementSheet
          type={sheet}
          event={event}
          onClose={() => setSheet(null)}
          onSaved={(ev, msg) => {
            setSheet(null)
            setToast(msg)
            onChanged(ev)
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status" onClick={() => setToast('')}>
          ✓ {toast}
        </div>
      )}
    </div>
  )
}
