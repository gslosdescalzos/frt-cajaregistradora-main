import { useEffect, useState } from 'react'

export type Route = 'caja' | 'movimientos' | 'cierre' | 'cajas' | 'ajustes'
const ROUTES: Route[] = ['caja', 'movimientos', 'cierre', 'cajas', 'ajustes']

const read = (): Route => {
  const r = location.hash.replace(/^#\/?/, '') as Route
  return ROUTES.includes(r) ? r : 'caja'
}

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(read)
  useEffect(() => {
    const on = () => setRoute(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return [route, (r) => (location.hash = `/${r}`)]
}

/** Llama a fn cada `ms` y al volver a la pestaña, para ver lo que apuntan los demás. */
export function usePolling(fn: () => void, ms: number, active = true) {
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => document.visibilityState === 'visible' && fn(), ms)
    const onVis = () => document.visibilityState === 'visible' && fn()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [fn, ms, active])
}
