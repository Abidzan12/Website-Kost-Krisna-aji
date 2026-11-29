import { useCallback, useEffect, useState } from 'react'
import { api, apiMessage } from '../api'

export function useAdminData(path) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })

  const reload = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }))
    try {
      const response = await api.get(path)
      setState({ data: response.data.data, loading: false, error: '' })
    } catch (error) {
      setState({ data: null, loading: false, error: apiMessage(error) })
    }
  }, [path])

  useEffect(() => {
    let cancelled = false
    const fetchData = async () => {
      try {
        const response = await api.get(path)
        if (!cancelled) setState({ data: response.data.data, loading: false, error: '' })
      } catch (error) {
        if (!cancelled) setState({ data: null, loading: false, error: apiMessage(error) })
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [path])

  return { ...state, reload }
}
