const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

export const euros = (cents: number) => fmt.format(cents / 100)

/** "12,5" / "12.50" / "12" → 1250 céntimos. null si no es un importe válido. */
export function parseEuros(text: string): number | null {
  const t = text.replace(/\s|€/g, '').replace(',', '.')
  if (!t) return null
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return null
  return Math.round(Number(t) * 100)
}

export const toInput = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace('.', ','))

export const signed = (cents: number) => (cents > 0 ? '+' : cents < 0 ? '−' : '') + euros(Math.abs(cents))

const timeFmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const dateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })

export const time = (iso: string) => timeFmt.format(new Date(iso))
export const day = (iso: string) => dayFmt.format(new Date(iso))
export const dateLabel = (ymd: string) => dateFmt.format(new Date(`${ymd}T12:00:00`))
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** "0,5; 1; 2 5 10" → [0.5, 1, 2, 5, 10] (euros). null si algo no es un importe. */
export function parseValues(text: string): number[] | null {
  const parts = text.split(/[;\s·/|]+|,(?=\s)/).map((p) => p.trim()).filter(Boolean)
  const cents = parts.map(parseEuros)
  if (!cents.length || cents.some((c) => c === null || c <= 0)) return null
  return (cents as number[]).map((c) => c / 100)
}

export const formatValues = (cents: number[]) => cents.map(toInput).join(' · ')

/** Cómo entregar un importe con los tickets disponibles, de mayor a menor. */
export function breakdown(amount: number, values: number[]): { lines: { value: number; qty: number }[]; rest: number } {
  const lines: { value: number; qty: number }[] = []
  let rest = amount
  for (const v of [...values].sort((a, b) => b - a)) {
    const qty = Math.floor(rest / v)
    if (qty > 0) {
      lines.push({ value: v, qty })
      rest -= qty * v
    }
  }
  return { lines, rest }
}
