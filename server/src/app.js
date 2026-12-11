require('dotenv').config()

const cors = require('cors')
const express = require('express')
const authRoutes = require('./routes/authRoutes')
const errorHandler = require('./middleware/errorHandler')
const readingRoutes = require('./routes/readingRoutes')
const reportRoutes = require('./routes/reportRoutes')

const app = express()

const allowedOrigins = new Set(
  (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
)

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin))
  },
}))
app.use(express.json({ limit: '16kb' }))

app.use('/api/auth', authRoutes)
app.use('/api/readings', readingRoutes)
app.use('/api/reports', reportRoutes)

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'Sweety Glucose Tracker API' })
})

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found.' })
})

app.use(errorHandler)

module.exports = app
