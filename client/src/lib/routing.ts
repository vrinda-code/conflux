import type { LatLng } from '../types'
import { haversineKm, walkingMinutes } from './geo'

export interface RouteResult {
  path: LatLng[]
  distanceKm: number
  minutes: number
  /** true when the routing service was unreachable and we drew a straight line instead */
  estimated: boolean
}

// Walking routes from OpenStreetMap data, served by the FOSSGIS community OSRM instance.
// Fair-use public service: fine for a student project, self-host or use a paid provider at scale.
const ENDPOINT = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot'

export const fetchWalkingRoute = async (
  from: LatLng,
  to: LatLng,
  signal?: AbortSignal
): Promise<RouteResult> => {
  const straight = (): RouteResult => {
    const km = haversineKm(from, to)
    return { path: [from, to], distanceKm: km, minutes: walkingMinutes(km), estimated: true }
  }

  try {
    const url = `${ENDPOINT}/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`
    const res = await fetch(url, { signal })
    if (!res.ok) return straight()

    const data = await res.json()
    const route = data.routes?.[0]
    if (!route) return straight()

    const path = (route.geometry.coordinates as [number, number][]).map(
      ([lon, lat]) => [lat, lon] as LatLng
    )
    const distanceKm = route.distance / 1000
    // The foot profile's duration is reliable enough, but never show less than a minute.
    return {
      path,
      distanceKm,
      minutes: Math.max(1, Math.round(route.duration / 60)),
      estimated: false,
    }
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error
    return straight()
  }
}
