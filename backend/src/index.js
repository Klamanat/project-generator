import cors from 'cors'
import express from 'express'
import adminRouter from './routes/admin.js'
import generateRouter from './routes/generate.js'
import templatesRouter from './routes/templates.js'

const app  = express()
const PORT = process.env.PORT ?? 8000

app.use(cors())
app.use(express.json())

app.use('/api/admin',  adminRouter)
app.use('/api',        templatesRouter)
app.use('/api',        generateRouter)

app.get('/api/health', (_req, res) => res.json({ status: 'ok', version: '1.0.0' }))

app.listen(PORT, () => {
  console.log(`\n🚀 Backend running on http://localhost:${PORT}`)
  console.log(`📋 Health check: http://localhost:${PORT}/api/health\n`)
})
