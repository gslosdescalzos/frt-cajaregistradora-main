import type { CashEvent } from '../api'
import { euros } from '../money'

export function SummaryCards({ event }: { event: CashEvent }) {
  const s = event.summary
  return (
    <section className="summary" aria-label="Resumen">
      <div className="summary-main">
        <span className="label">Efectivo en caja</span>
        <strong className="amount-xl">{euros(s.expected_cash_cents)}</strong>
        <span className="hint">Fondo {euros(event.opening_cash_cents)} + evento + pagos aparte</span>
      </div>
      <div className="summary-side">
        <div className="stat">
          <span className="label">Resultado del evento</span>
          <strong className={`amount-md ${s.event_result_cents < 0 ? 'neg' : ''}`}>{euros(s.event_result_cents)}</strong>
          <span className="hint">
            +{euros(s.tickets.total)} · −{euros(s.materials.total)}
          </span>
        </div>
        <div className="stat">
          <span className="label">Pagos aparte</span>
          <strong className="amount-md pago">{euros(s.payments.total)}</strong>
          <span className="hint">
            {s.payments.count} {s.payments.count === 1 ? 'pago' : 'pagos'}, fuera del evento
          </span>
        </div>
      </div>
    </section>
  )
}
