import type { MovementType } from './api'

export const TYPE_INFO: Record<
  MovementType,
  { label: string; short: string; button: string; sign: 1 | -1; hint: string; action: string }
> = {
  ticket: { label: 'Venta de tickets', short: 'Tickets', button: 'Vender tickets', sign: 1, hint: 'Ingreso del evento', action: 'Registrar venta' },
  material: { label: 'Compra de materiales', short: 'Materiales', button: 'Compra', sign: -1, hint: 'Gasto del evento', action: 'Registrar gasto' },
  pago: { label: 'Pago aparte', short: 'Pagos', button: 'Pago aparte', sign: 1, hint: 'Fuera del evento', action: 'Registrar pago' },
}
