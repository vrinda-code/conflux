import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'
import type { Alert, Location, Resource, Stats } from '../types'

/** Small fetch-on-mount hook that also exposes a reload function. */
function useApiData<T>(path: string, initial: T) {
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      const res = await api.get(path)
      setData(res.data.data)
      setError('')
    } catch (e) {
      setError(errorMessage(e, 'Failed to load data'))
    } finally {
      setLoading(false)
    }
  }, [path])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload()
  }, [reload])

  return { data, loading, error, reload, setData }
}

export const useLocations = () => useApiData<Location[]>('/locations', [])
export const useResources = () => useApiData<Resource[]>('/resources', [])
export const useAlerts = () => useApiData<Alert[]>('/alerts', [])
export const useStats = () => useApiData<Stats | null>('/stats', null)
