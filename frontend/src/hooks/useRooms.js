import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { rooms as fallbackRooms } from '../data/rooms'
import { roomFromApi } from '../utils/format'

function filterFallbackRooms({ status, search } = {}) {
  const normalizedSearch = String(search || '').trim().toLowerCase()
  return fallbackRooms.filter((room) => {
    if (status && room.status !== status) return false
    if (!normalizedSearch) return true
    return (
      room.number.toLowerCase().includes(normalizedSearch) ||
      room.type.toLowerCase().includes(normalizedSearch)
    )
  })
}

const fallbackSummary = {
  total: fallbackRooms.length,
  available: fallbackRooms.filter((room) => room.status === 'AVAILABLE').length,
  occupied: fallbackRooms.filter((room) => room.status === 'OCCUPIED').length,
}

export function useRooms({ status = '', search = '' } = {}) {
  const [state, setState] = useState({
    rooms: fallbackRooms,
    summary: fallbackSummary,
    loading: true,
    error: '',
  })

  const fetchFromApi = useCallback(async () => {
    const params = {}
    if (status && status !== 'ALL') params.status = status
    if (search && search.trim()) params.search = search.trim()
    const response = await api.get('/rooms', { params })
    return {
      rooms: response.data.data.rooms.map(roomFromApi),
      summary: response.data.data.summary,
      loading: false,
      error: '',
    }
  }, [status, search])

  const reload = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }))
    try {
      setState(await fetchFromApi())
    } catch {
      setState({
        rooms: filterFallbackRooms({ status: status === 'ALL' ? '' : status, search }),
        summary: fallbackSummary,
        loading: false,
        error: 'Database belum tersambung. Menampilkan katalog demo.',
      })
    }
  }, [fetchFromApi, search, status])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const next = await fetchFromApi()
        if (!cancelled) setState(next)
      } catch {
        if (!cancelled) {
          setState({
            rooms: filterFallbackRooms({ status: status === 'ALL' ? '' : status, search }),
            summary: fallbackSummary,
            loading: false,
            error: 'Database belum tersambung. Menampilkan katalog demo.',
          })
        }
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [fetchFromApi, search, status])

  return { ...state, reload }
}
