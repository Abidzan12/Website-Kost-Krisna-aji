import dotenv from 'dotenv'
import { createApp } from './app.js'
import { getJwtSecret } from './auth.js'

dotenv.config({ path: new URL('../.env', import.meta.url), quiet: true })

getJwtSecret(process.env)

const port = Number(process.env.PORT || 3001)
const app = createApp()

app.listen(port, () => console.log(`Backend berjalan pada port ${port}`))
