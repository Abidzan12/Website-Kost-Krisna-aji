import dotenv from 'dotenv'
import pg from 'pg'

if (!process.env.NODE_TEST_CONTEXT && !process.execArgv.includes('--test')) {
  dotenv.config({ path: new URL('../.env', import.meta.url), quiet: true })
}

const { Pool } = pg
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value)

export const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.DATABASE_SSL === 'false'
          ? false
          : process.env.NODE_ENV === 'production',
      connectionTimeoutMillis: 15000,
      idleTimeoutMillis: 30000,
    })
  : null

if (pool) {
  pool.on('error', (error) => {
    console.error('PostgreSQL pool error:', error.message)
  })
}

export async function withTransaction(callback, dbPool = pool) {
  if (!dbPool) throw new Error('DATABASE_URL belum dikonfigurasi')
  const client = await dbPool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
