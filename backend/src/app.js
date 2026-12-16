import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import apiRouter from './routes/index.js'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'

const app = express()

app.disable('x-powered-by')
app.use(
  cors({
    origin: env.corsOrigins.length ? env.corsOrigins : true,
    credentials: true,
  }),
)
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.use('/api', apiRouter)

app.use(notFound)
app.use(errorHandler)

export default app
