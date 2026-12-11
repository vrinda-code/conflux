import type { LatLng } from '../types'

// MAHE Bengaluru campus, Govindapura, Yelahanka (centre taken from OpenStreetMap data).
export const CAMPUS_CENTER: LatLng = [13.12645, 77.58906]
export const CAMPUS_NAME = 'MAHE Bengaluru'

const toRad = (v: number) => (v * Math.PI) / 180

export const haversineKm = (a: LatLng, b: LatLng) => {
  const dLat = toRad(b[0] - a[0])
  const dLon = toRad(b[1] - a[1])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export const walkingMinutes = (km: number) => Math.max(1, Math.ceil((km / 4.8) * 60))
