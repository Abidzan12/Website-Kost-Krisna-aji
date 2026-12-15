import path from 'node:path'
import { fileURLToPath } from 'node:url'
import axios from 'axios'
import cors from 'cors'
import express from 'express'
import { pool } from './db.js'
import { errorHandler, notFoundHandler } from './http.js'
import { createAdminRouter } from './routes/admin.routes.js'
import { createPublicRouter } from './routes/public.routes.js'

const defaultUploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads')

export function createApp({
  dbPool = pool,
  env = process.env,
  httpClient = axios,
  uploadsDir = defaultUploadsDir,
} = {}) {
  const app = express()
  app.set('trust proxy', 1)
  const api = '/api/v1'

  const configuredOrigins = String(env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (
          configuredOrigins.includes(origin) ||
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true)
        }
        return callback(null, false)
      },
    }),
  )
  app.use(express.json())
  app.use('/uploads', express.static(uploadsDir))

  app.use(api, createPublicRouter({ dbPool, env, httpClient }))
  app.use(api, createAdminRouter({ dbPool, env, uploadsDir }))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
