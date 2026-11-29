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
  const api = '/api/v1'

  app.use(cors({ origin: env.FRONTEND_URL || 'http://localhost:5173' }))
  app.use(express.json())
  app.use('/uploads', express.static(uploadsDir))

  app.use(api, createPublicRouter({ dbPool, env, httpClient }))
  app.use(api, createAdminRouter({ dbPool, env, uploadsDir }))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
