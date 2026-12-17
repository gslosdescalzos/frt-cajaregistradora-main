// Cliente de la API. La URL sale de VITE_API_URL al compilar (en GitHub, de la variable API_URL).
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')

const TOKEN_KEY = 'caja.token'

export type MovementType = 'ticket' | 'material' | 'pago'

export interface User {
  id: number
  username: string
  display_name: string
  is_admin: boolean
}

export interface Summary {
  tickets: { count: number; total: number }
  materials: { count: number; total: number }
  payments: { count: number; total: number }
  event_result_cents: number
  expected_cash_cents: number
  difference_cents: number | null
  menu_sales: { name: string; qty: number; total: number }[]
  free_ticket_sales_cents: number
}

export interface MenuItem {
  id: number
  name: string
  category: string
  price_cents: number
  active: boolean
  sort: number
}

export interface CashEvent {
  id: number
  name: string
  event_date: string
  opening_cash_cents: number
  /** Valores de los tickets físicos, en céntimos y de menor a mayor. */
  ticket_values: number[]
  status: 'open' | 'closed'
  counted_cash_cents: number | null
  close_notes: string | null
  closed_at: string | null
  closed_by_name: string | null
  created_at: string
  summary: Summary
}

export interface Movement {
  id: number
  type: MovementType
  amount_cents: number
  concept: string
  received_cents: number | null
  change_cents: number | null
  created_at: string
  created_by_name: string
  voided_at: string | null
  voided_by_name: string | null
  items: { name: string; unit_price_cents: number; qty: number }[]
}

export interface AdminUser extends User {
  active: boolean
  created_at: string
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor de la caja. Comprueba internet y vuelve a probar.')
  }
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized()
    throw new ApiError(res.status, data.error || `Error ${res.status}`)
  }
  return data as T
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('POST', '/api/auth/login', { username, password }),
  logout: () => request<void>('POST', '/api/auth/logout'),
  me: () => request<{ user: User }>('GET', '/api/auth/me'),

  events: () => request<{ events: CashEvent[] }>('GET', '/api/events'),
  event: (id: number) => request<{ event: CashEvent }>('GET', `/api/events/${id}`),
  createEvent: (b: { name: string; event_date: string; opening_cash: string; ticket_values: number[] }) =>
    request<{ event: CashEvent }>('POST', '/api/events', b),
  updateEvent: (id: number, b: Partial<{ name: string; event_date: string; opening_cash: string; ticket_values: number[] }>) =>
    request<{ event: CashEvent }>('PATCH', `/api/events/${id}`, b),
  closeEvent: (id: number, b: { counted_cash: string; notes: string }) =>
    request<{ event: CashEvent }>('POST', `/api/events/${id}/close`, b),
  deleteEvent: (id: number, confirmName: string) => request<void>('DELETE', `/api/events/${id}`, { confirm_name: confirmName }),
  reopenEvent: (id: number) => request<{ event: CashEvent }>('POST', `/api/events/${id}/reopen`),

  movements: (eventId: number) => request<{ movements: Movement[] }>('GET', `/api/events/${eventId}/movements`),
  addMovement: (
    eventId: number,
    b: { type: MovementType; amount?: number; items?: { menu_item_id: number; qty: number }[]; concept: string; received?: number },
  ) =>
    request<{ id: number; change_cents: number | null; event: CashEvent }>('POST', `/api/events/${eventId}/movements`, b),
  voidMovement: (id: number) => request<{ event: CashEvent }>('DELETE', `/api/movements/${id}`),

  menu: (eventId: number) => request<{ items: MenuItem[] }>('GET', `/api/events/${eventId}/menu`),
  addMenuItem: (eventId: number, b: { name: string; price: string; category: string }) =>
    request<{ items: MenuItem[] }>('POST', `/api/events/${eventId}/menu`, b),
  copyMenu: (eventId: number, fromEventId: number) =>
    request<{ items: MenuItem[] }>('POST', `/api/events/${eventId}/menu/copy`, { from_event_id: fromEventId }),
  updateMenuItem: (id: number, b: Partial<{ name: string; price: string; category: string; active: boolean; move: -1 | 1 }>) =>
    request<{ items: MenuItem[] }>('PATCH', `/api/menu/${id}`, b),
  deleteMenuItem: (id: number) => request<{ items: MenuItem[]; hidden: boolean }>('DELETE', `/api/menu/${id}`),

  users: () => request<{ users: AdminUser[] }>('GET', '/api/users'),
  createUser: (b: { username: string; display_name: string; password: string; is_admin: boolean }) =>
    request<{ id: number }>('POST', '/api/users', b),
  updateUser: (id: number, b: Partial<{ active: boolean; is_admin: boolean; password: string }>) =>
    request<{ ok: true }>('PATCH', `/api/users/${id}`, b),
  changeMyPassword: (current: string, password: string) =>
    request<{ ok: true }>('POST', '/api/users/me/password', { current, password }),
}
