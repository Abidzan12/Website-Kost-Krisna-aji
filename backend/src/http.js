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
      return failure(
        response,
        error.message || 'Terjadi kesalahan pada server',
        error.statusCode || 500,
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
  return failure(response, error.message || 'Terjadi kesalahan pada server', error.statusCode || 500)
}
