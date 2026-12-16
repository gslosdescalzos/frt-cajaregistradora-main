import type { Movement } from '../api'
import { day, euros, time } from '../money'
import { TYPE_INFO } from '../types'
import { Icon } from './Icon'

export function MovementList(props: {
  movements: Movement[]
  onVoid?: (m: Movement) => void
  showDay?: boolean
  /** Sin el detalle de efectivo recibido y cambio. */
  compact?: boolean
}) {
  const { movements, onVoid, showDay, compact } = props
  if (!movements.length) return <p className="empty">Todavía no hay movimientos.</p>
  return (
    <ul className="moves">
      {movements.map((m) => {
        const info = TYPE_INFO[m.type]
        const order = m.items.map((i) => `${i.qty}× ${i.name}`).join(', ')
        const title = order || m.concept || info.label
        const meta = [
          title === info.label ? null : info.short,
          order && m.concept ? m.concept : null,
          `${showDay ? `${day(m.created_at)} ` : ''}${time(m.created_at)}`,
          m.created_by_name,
          !compact && m.received_cents !== null && m.change_cents ? `pagó ${euros(m.received_cents)}, cambio ${euros(m.change_cents)}` : null,
          m.voided_at ? `anulado por ${m.voided_by_name}` : null,
        ].filter(Boolean)
        return (
          <li key={m.id} className={`move move-${m.type} ${m.voided_at ? 'voided' : ''}`}>
            <span className={`dot dot-${m.type}`} aria-hidden />
            <div className="move-main">
              <span className="move-title" title={title}>
                {title}
              </span>
              <span className="move-meta">{meta.join(' · ')}</span>
            </div>
            <span className={`move-amount amount-${m.type}`}>
              {info.sign < 0 ? '−' : '+'}
              {euros(m.amount_cents)}
            </span>
            {onVoid &&
              (m.voided_at ? (
                <span className="move-void-spacer" />
              ) : (
                <button className="btn btn-icon btn-sm" onClick={() => onVoid(m)} aria-label="Anular movimiento" title="Anular">
                  <Icon name="x" size={18} />
                </button>
              ))}
          </li>
        )
      })}
    </ul>
  )
}
