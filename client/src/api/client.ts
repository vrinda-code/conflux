import axios from 'axios'

export const TOKEN_KEY = 'conflux_token'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Pull a human-readable message out of an axios error. */
export const errorMessage = (error: unknown, fallback = 'Something went wrong') => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? (error.code === 'ERR_NETWORK' ? 'Cannot reach the server' : fallback)
  }
  return fallback
}

export default api
