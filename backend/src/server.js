import 'dotenv/config'
import { createApp } from './app.js'
import { getJwtSecret } from './auth.js'

getJwtSecret(process.env)

const port = Number(process.env.PORT || 3001)
const app = createApp()

app.listen(port, () => console.log(`Backend berjalan pada port ${port}`))
