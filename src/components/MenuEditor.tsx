import { type FormEvent, useEffect, useRef, useState } from 'react'
import { type CashEvent, type MenuItem, api } from '../api'
import { euros, toInput } from '../money'
import { Icon } from './Icon'

/** La carta del evento: lo que se vende y su precio. */
export function MenuEditor({ event }: { event: CashEvent }) {
  const [items, setItems] = useState<MenuItem[]>([])
  const [others, setOthers] = useState<CashEvent[]>([])
  const [copyFrom, setCopyFrom] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.menu(event.id).then((r) => setItems(r.items)).catch(() => {})
    api
      .events()
      .then((r) => setOthers(r.events.filter((e) => e.id !== event.id)))
      .catch(() => {})
  }, [event.id])

  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))]

  const run = async (fn: () => Promise<{ items: MenuItem[] }>, ok?: string) => {
    setMsg(null)
    try {
      setItems((await fn()).items)
      if (ok) setMsg({ ok: true, text: ok })
      return true
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
      return false
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    if (await run(() => api.addMenuItem(event.id, { name: name.trim(), price: price.replace(',', '.'), category: category.trim() }))) {
      setName('')
      setPrice('')
      nameRef.current?.focus()
    }
  }

  async function remove(it: MenuItem) {
    if (!confirm(`¿Quitar «${it.name}» de la carta?`)) return
    setMsg(null)
    try {
      const r = await api.deleteMenuItem(it.id)
      setItems(r.items)
      if (r.hidden) setMsg({ ok: true, text: `«${it.name}» ya se había vendido: queda oculto para no perder las cuentas.` })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    }
  }

  return (
    <section className="card form">
      <div>
        <h2>Carta del evento</h2>
        <p className="muted small">Lo que se vende y su precio. Al vender tickets se elige de aquí y la cuenta sale sola.</p>
      </div>

      {items.length > 0 && (
        <ul className="menu-edit">
          {items.map((it, i) =>
            editing === it.id ? (
              <EditRow
                key={it.id}
                item={it}
                onCancel={() => setEditing(null)}
                categories={categories}
                onSave={async (n, p, c) => {
                  if (await run(() => api.updateMenuItem(it.id, { name: n, price: p, category: c }))) setEditing(null)
                }}
              />
            ) : (
              <li key={it.id} className={it.active ? '' : 'inactive'}>
                <div className="menu-edit-main">
                  <strong>{it.name}</strong>
                  <span>
                    {it.category ? `${it.category} · ` : ''}
                    {euros(it.price_cents)}
                    {it.active ? '' : ' · oculto'}
                  </span>
                </div>
                <div className="icon-buttons">
                  <button className="btn btn-icon btn-sm" disabled={i === 0} onClick={() => run(() => api.updateMenuItem(it.id, { move: -1 }))} aria-label={`Subir ${it.name}`} title="Subir">
                    <Icon name="up" size={18} />
                  </button>
                  <button className="btn btn-icon btn-sm" disabled={i === items.length - 1} onClick={() => run(() => api.updateMenuItem(it.id, { move: 1 }))} aria-label={`Bajar ${it.name}`} title="Bajar">
                    <Icon name="down" size={18} />
                  </button>
                  <button className="btn btn-icon btn-sm" onClick={() => setEditing(it.id)} aria-label={`Editar ${it.name}`} title="Editar">
                    <Icon name="edit" size={18} />
                  </button>
                  <button
                    className="btn btn-icon btn-sm"
                    onClick={() => run(() => api.updateMenuItem(it.id, { active: !it.active }))}
                    aria-label={it.active ? `Ocultar ${it.name}` : `Mostrar ${it.name}`}
                    title={it.active ? 'Ocultar al vender' : 'Mostrar al vender'}
                  >
                    <Icon name={it.active ? 'eye' : 'eyeOff'} size={18} />
                  </button>
                  <button className="btn btn-icon btn-sm danger" onClick={() => remove(it)} aria-label={`Quitar ${it.name}`} title="Quitar">
                    <Icon name="x" size={18} />
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <datalist id="menu-categories">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <form className="menu-add" onSubmit={add}>
        <label className="field">
          <span>Sección</span>
          <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Ej.: Comida" list="menu-categories" maxLength={40} />
        </label>
        <label className="field">
          <span>Producto</span>
          <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Patatas aliñadas" maxLength={60} required />
        </label>
        <label className="field">
          <span>Precio</span>
          <div className="money-input">
            <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" required />
            <span>€</span>
          </div>
        </label>
        <button className="btn btn-primary">Añadir</button>
      </form>

      {others.length > 0 && (
        <div className="menu-copy">
          <label className="field">
            <span>Copiar la carta de otro evento</span>
            <select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
              <option value="">Elige un evento…</option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.event_date.slice(0, 4)})
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn btn-outline"
            disabled={!copyFrom}
            onClick={() => run(() => api.copyMenu(event.id, Number(copyFrom)), 'Carta copiada').then(() => setCopyFrom(''))}
          >
            Copiar
          </button>
        </div>
      )}
      {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}
    </section>
  )
}

function EditRow(props: {
  item: MenuItem
  categories: string[]
  onSave: (name: string, price: string, category: string) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(props.item.name)
  const [category, setCategory] = useState(props.item.category)
  const [price, setPrice] = useState(toInput(props.item.price_cents))
  return (
    <li className="menu-editing">
      <form
        className="menu-add"
        onSubmit={(e) => {
          e.preventDefault()
          props.onSave(name.trim(), price.replace(',', '.'), category.trim())
        }}
      >
        <label className="field">
          <span>Sección</span>
          <input value={category} onChange={(e) => setCategory(e.target.value)} list="menu-categories" maxLength={40} />
        </label>
        <label className="field">
          <span>Producto</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoFocus />
        </label>
        <label className="field">
          <span>Precio</span>
          <div className="money-input">
            <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} required />
            <span>€</span>
          </div>
        </label>
        <div className="row-buttons">
          <button type="button" className="btn btn-outline" onClick={props.onCancel}>
            Cancelar
          </button>
          <button className="btn btn-primary">Guardar</button>
        </div>
      </form>
    </li>
  )
}
