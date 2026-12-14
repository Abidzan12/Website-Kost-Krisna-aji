export class HttpError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message)
    this.name = 'HttpError'
    this.statusCode = statusCode
    this.errors = errors
  }
}

export function success(response, message, data, status = 200) {
  return response.status(status).json({ status: 'success', message, data })
}

export function failure(response, message, status = 500, errors = []) {
  return response.status(status).json({ status: 'error', message, errors })
}

export function rateLimit({
  windowMs = 15 * 60 * 1000,
  max = 60,
  message = 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi',
} = {}) {
  const hits = new Map()
  return (request, response, next) => {
    const now = Date.now()
    if (hits.size > 1000) {
      for (const [key, entry] of hits) {
        if (entry.resetAt <= now) hits.delete(key)
      }
    }
    const key = request.ip || request.socket?.remoteAddress || 'unknown'
    const current = hits.get(key)
    if (!current || current.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      return next()
    }
    current.count += 1
    if (current.count > max) {
      return failure(response, message, 429)
    }
    return next()
  }
}

export function database(dbPool, handler) {
  return async (request, response) => {
    if (!dbPool) {
      return failure(response, 'Database belum terhubung. Atur DATABASE_URL terlebih dahulu', 503)
    }
    try {
      await handler(request, response)
    } catch (error) {
      if (error instanceof HttpError) {
        return failure(response, error.message, error.statusCode, error.errors)
      }
      if (error?.code === '23505') {
        return failure(response, 'Data dengan kode atau nomor tersebut sudah terdaftar', 409)
      }
      if (error?.code === '23503') {
        return failure(response, 'Data masih terhubung dengan catatan lain', 409)
      }
      console.error(error)
      const status = Number.isInteger(error?.statusCode) && error.statusCode < 500 ? error.statusCode : 500
      return failure(
        response,
        status < 500 ? error.message : 'Terjadi kesalahan pada server',
        status,
      )
    }
  }
}

export function notFoundHandler(_request, response) {
  return failure(response, 'Endpoint tidak ditemukan', 404)
}

export function errorHandler(error, _request, response, _next) {
  if (error instanceof HttpError) {
    return failure(response, error.message, error.statusCode, error.errors)
  }
  const status =
    Number.isInteger(error?.statusCode) && error.statusCode >= 400 && error.statusCode < 500
      ? error.statusCode
      : Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
        ? error.status
        : 500
  if (status >= 500) console.error(error)
  return failure(
    response,
    status < 500 ? error.message || 'Permintaan tidak valid' : 'Terjadi kesalahan pada server',
    status,
  )
}
