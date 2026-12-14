import jwt from 'jsonwebtoken'

const INSECURE_DEFAULTS = new Set([
  '',
  'development-secret',
  'replace-with-a-long-random-secret',
])

export function getJwtSecret(env = process.env) {
  const secret = String(env.JWT_SECRET || '').trim()
  if (env.NODE_ENV === 'production' && INSECURE_DEFAULTS.has(secret)) {
    throw new Error('JWT_SECRET wajib dikonfigurasi dengan secret acak yang aman di lingkungan production')
  }
  return secret || 'development-secret'
}

export function signAdmin(admin, env = process.env) {
  return jwt.sign(
    { id: admin.id, username: admin.username, name: admin.name },
    getJwtSecret(env),
    { expiresIn: '8h' },
  )
}

export function createRequireAuth(env = process.env) {
  return (request, response, next) => {
    const header = request.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) {
      return response.status(401).json({
        status: 'error',
        message: 'Autentikasi admin diperlukan',
        errors: [],
      })
    }
    try {
      request.admin = jwt.verify(token, getJwtSecret(env))
      next()
    } catch {
      response.status(401).json({
        status: 'error',
        message: 'Sesi admin sudah tidak berlaku',
        errors: [],
      })
    }
  }
}

export const requireAuth = createRequireAuth()
