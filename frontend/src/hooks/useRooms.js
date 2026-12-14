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
    rooms: [],
    summary: { total: 0, available: 0, occupied: 0 },
    loading: true,
    isFallback: false,
    error: '',
  })

  const fetchFromApi = useCallback(async () => {
    const params = {}
    if (status && status !== 'ALL') params.status = status
    if (search && search.trim()) params.search = search.trim()

    let lastError
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await api.get('/rooms', { params })
        const rawRooms = response?.data?.data?.rooms
        const rawSummary = response?.data?.data?.summary
        if (!Array.isArray(rawRooms)) {
          throw new Error('Format respons kamar tidak sesuai')
        }
        return {
          rooms: rawRooms.map(roomFromApi),
          summary: rawSummary || {
            total: rawRooms.length,
            available: rawRooms.filter((room) => room.status === 'AVAILABLE').length,
            occupied: rawRooms.filter((room) => room.status === 'OCCUPIED').length,
          },
          loading: false,
          isFallback: false,
          error: '',
        }
      } catch (err) {
        lastError = err
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1200))
        }
      }
    }
    throw lastError
  }, [status, search])

  const buildErrorMessage = (err) => {
    const serverMessage = err?.response?.data?.message
    if (serverMessage) return `${serverMessage}. Menampilkan katalog demo.`
    return 'Server backend belum aktif (port 3001) atau database belum tersambung. Menampilkan katalog demo.'
  }

  const reload = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }))
    try {
      setState(await fetchFromApi())
    } catch (err) {
      setState({
        rooms: filterFallbackRooms({ status: status === 'ALL' ? '' : status, search }),
        summary: fallbackSummary,
        loading: false,
        isFallback: true,
        error: buildErrorMessage(err),
      })
    }
  }, [fetchFromApi, search, status])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const next = await fetchFromApi()
        if (!cancelled) setState(next)
      } catch (err) {
        if (!cancelled) {
          setState({
            rooms: filterFallbackRooms({ status: status === 'ALL' ? '' : status, search }),
            summary: fallbackSummary,
            loading: false,
            isFallback: true,
            error: buildErrorMessage(err),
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
