export interface Location {
  _id: string
  name: string
  type: string
  category: string
  description?: string
  aliases?: string[]
  latitude: number
  longitude: number
  available: boolean
}

export interface Resource {
  _id: string
  name: string
  type: string
  location: string
  capacity: number
  available: boolean
  booked: number
  seatsLeft: number
}

export interface Booking {
  _id: string
  seats: number
  status: 'active' | 'cancelled'
  createdAt: string
  resource: { _id: string; name: string; type: string; location: string } | null
}

export interface Alert {
  _id: string
  title: string
  message: string
  severity: 'info' | 'warning' | 'critical'
  createdAt: string
}

export interface Stats {
  locations: number
  availableLocations: number
  resources: number
  availableResources: number
  activeAlerts: number
  activeBookings: number
  health: number
}

export interface User {
  id: string
  name: string
  email: string
  role: 'student' | 'admin'
}

export type LatLng = [number, number]
