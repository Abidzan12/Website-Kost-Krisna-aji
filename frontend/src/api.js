import axios from 'axios'

const baseURL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:3001/api/v1'

export const api = axios.create({ baseURL, timeout: 10000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kka_admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) localStorage.removeItem('kka_admin_token')
    return Promise.reject(error)
  },
)

export function apiFieldErrors(error) {
  const list = error?.response?.data?.errors
  return Array.isArray(list) ? list : []
}

export function apiMessage(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  const baseMessage = error?.response?.data?.message
  const details = apiFieldErrors(error)
    .map((item) => item?.message)
    .filter(Boolean)
  if (baseMessage && details.length) {
    return `${baseMessage}: ${details.join('; ')}`
  }
  return baseMessage || fallback
}
