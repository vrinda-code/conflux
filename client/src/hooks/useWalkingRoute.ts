import { useEffect, useState } from 'react'
import { fetchWalkingRoute, type RouteResult } from '../lib/routing'
import type { LatLng } from '../types'

/** Walking route between two points. `route` is null while loading or when either end is missing. */
export function useWalkingRoute(from: LatLng | null, to: LatLng | null) {
  const [result, setResult] = useState<{ key: string; route: RouteResult } | null>(null)

  const fromLat = from?.[0]
  const fromLng = from?.[1]
  const toLat = to?.[0]
  const toLng = to?.[1]
  const key =
    fromLat === undefined || fromLng === undefined || toLat === undefined || toLng === undefined
      ? ''
      : `${fromLat},${fromLng}|${toLat},${toLng}`

  useEffect(() => {
    if (!key) return
    const ctrl = new AbortController()
    fetchWalkingRoute([fromLat!, fromLng!], [toLat!, toLng!], ctrl.signal)
      .then((route) => setResult({ key, route }))
      .catch(() => {})
    return () => ctrl.abort()
  }, [key, fromLat, fromLng, toLat, toLng])

  const route = result && result.key === key ? result.route : null
  return { route, loading: Boolean(key) && !route }
}
