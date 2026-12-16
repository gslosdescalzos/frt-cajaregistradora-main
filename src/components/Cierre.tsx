import { type FormEvent, useEffect, useState } from 'react'
import { type CashEvent, type Movement, api } from '../api'
import { dateLabel, euros, parseEuros, signed } from '../money'
import { TYPE_INFO } from '../types'
import { Icon } from './Icon'

export function Cierre(props: { event: CashEvent; version: number; onChanged: (ev: CashEvent) => void }) {
  const { event, version, onChanged } = props
  const s = event.summary
  const [payments, setPayments] = useState<Movement[]>([])
  const [all, setAll] = useState<Movement[]>([])
  const [counted, setCounted] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .movements(event.id)
      .then((r) => {
        setAll(r.movements)
        setPayments(r.movements.filter((m) => m.type === 'pago' && !m.voided_at))
      })
      .catch(() => {})
  }, [event.id, version])

  const countedCents = parseEuros(counted)
  const diff = event.status === 'closed' ? s.difference_cents : countedCents === null ? null : countedCents - s.expected_cash_cents

  async function close(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (countedCents === null) return setError('Escribe el efectivo que has contado, por ejemplo 245,50')
    if (!confirm('¿Cerrar la caja? Ya no se podrán apuntar movimientos hasta que la reabras.')) return
    setBusy(true)
    try {
      onChanged((await api.closeEvent(event.id, { counted_cash: counted.replace(',', '.'), notes })).event)
      setCounted('')
      setNotes('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function reopen() {
    if (!confirm('¿Reabrir la caja? Se borrará el recuento guardado.')) return
    try {
      onChanged((await api.reopenEvent(event.id)).event)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function downloadCsv() {
    const rows = [
      ['Fecha', 'Hora', 'Tipo', 'Concepto', 'Productos', 'Importe', 'Recibido', 'Cambio', 'Usuario', 'Anulado'],
      ...[...all].reverse().map((m) => {
        const d = new Date(m.created_at)
        return [
          d.toLocaleDateString('es-ES'),
          d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          TYPE_INFO[m.type].label,
          m.concept,
          m.items.map((i) => `${i.qty}x ${i.name}`).join(', '),
          ((TYPE_INFO[m.type].sign * m.amount_cents) / 100).toFixed(2).replace('.', ','),
          m.received_cents === null ? '' : (m.received_cents / 100).toFixed(2).replace('.', ','),
          m.change_cents === null ? '' : (m.change_cents / 100).toFixed(2).replace('.', ','),
          m.created_by_name,
          m.voided_at ? `Sí (${m.voided_by_name})` : '',
        ]
      }),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `caja-${event.event_date}-${event.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="stack ledger-grid">
      <section className="card ledger">
        <div className="card-head">
          <h2>Cuentas del evento</h2>
          <span className="muted">{dateLabel(event.event_date)}</span>
        </div>
        <dl>
          <div className="row">
            <dt>
              Venta de tickets
              <small>
                {s.tickets.count} {s.tickets.count === 1 ? 'venta' : 'ventas'}
              </small>
            </dt>
            <dd className="pos">+{euros(s.tickets.total)}</dd>
          </div>
          <div className="row">
            <dt>
              Compra de materiales<small>{s.materials.count} {s.materials.count === 1 ? 'compra' : 'compras'}</small>
            </dt>
            <dd className="neg">−{euros(s.materials.total)}</dd>
          </div>
          <div className="row total">
            <dt>Resultado del evento</dt>
            <dd className={s.event_result_cents < 0 ? 'neg' : ''}>{euros(s.event_result_cents)}</dd>
          </div>
        </dl>
      </section>

      {s.menu_sales.length > 0 && (
        <section className="card ledger">
          <div className="card-head">
            <h2>Vendido por la carta</h2>
          </div>
          <dl>
            {s.menu_sales.map((r) => (
              <div className="row" key={r.name}>
                <dt>
                  <span className="qty">{r.qty}×</span> {r.name}
                </dt>
                <dd>{euros(r.total)}</dd>
              </div>
            ))}
            {s.free_ticket_sales_cents > 0 && (
              <div className="row">
                <dt>
                  Importe libre<small>sin carta</small>
                </dt>
                <dd>{euros(s.free_ticket_sales_cents)}</dd>
              </div>
            )}
            <div className="row total">
              <dt>Total en tickets</dt>
              <dd>{euros(s.tickets.total)}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="card ledger">
        <div className="card-head">
          <h2>Efectivo en la caja</h2>
        </div>
        <dl>
          <div className="row">
            <dt>Fondo inicial (cambio)</dt>
            <dd>{euros(event.opening_cash_cents)}</dd>
          </div>
          <div className="row">
            <dt>Resultado del evento</dt>
            <dd>{signed(s.event_result_cents)}</dd>
          </div>
          <div className="row">
            <dt>
              Pagos aparte<small>{s.payments.count} {s.payments.count === 1 ? 'pago' : 'pagos'}</small>
            </dt>
            <dd className="pos">+{euros(s.payments.total)}</dd>
          </div>
          <div className="row total">
            <dt>Debería haber</dt>
            <dd>{euros(s.expected_cash_cents)}</dd>
          </div>
          {event.status === 'closed' && event.counted_cash_cents !== null && (
            <div className="row">
              <dt>
                Contado al cerrar
                <small>
                  {event.closed_by_name} · {new Date(event.closed_at!).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                </small>
              </dt>
              <dd>{euros(event.counted_cash_cents)}</dd>
            </div>
          )}
        </dl>
        {payments.length > 0 && (
          <details className="payments">
            <summary>Ver los pagos aparte</summary>
            <ul>
              {payments.map((p) => (
                <li key={p.id}>
                  <span>{p.concept}</span>
                  <strong>{euros(p.amount_cents)}</strong>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {event.status === 'open' ? (
        <form className="card close-form" onSubmit={close}>
          <h2>Cerrar la caja</h2>
          <p className="muted small">Cuenta el dinero y escríbelo. No hace falta cerrar para consultar las cuentas.</p>
          <label className="field">
            <span>Efectivo contado</span>
            <div className="money-input">
              <input inputMode="decimal" autoComplete="off" value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="0" />
              <span>€</span>
            </div>
          </label>
          {diff !== null && <Difference cents={diff} />}
          <label className="field">
            <span>Notas (opcional)</span>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            Cerrar caja
          </button>
        </form>
      ) : (
        <section className="card close-form">
          <h2>Caja cerrada</h2>
          {diff !== null && <Difference cents={diff} />}
          {event.close_notes && <p>«{event.close_notes}»</p>}
          {error && <p className="error">{error}</p>}
          <button className="btn btn-outline" onClick={reopen}>
            Reabrir caja
          </button>
        </section>
      )}

      <div className="row-buttons no-print">
        <button className="btn btn-outline" onClick={downloadCsv}>
          <Icon name="download" size={18} /> Movimientos CSV
        </button>
        <button className="btn btn-outline" onClick={() => print()}>
          <Icon name="print" size={18} /> Imprimir
        </button>
      </div>
    </div>
  )
}

function Difference({ cents }: { cents: number }) {
  if (cents === 0) return <p className="diff diff-ok">✓ La caja cuadra</p>
  return (
    <p className={`diff ${cents > 0 ? 'diff-over' : 'diff-under'}`}>
      {cents > 0 ? `Sobran ${euros(cents)}` : `Faltan ${euros(-cents)}`}
    </p>
  )
}
