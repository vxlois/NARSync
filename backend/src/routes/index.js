import { Router } from 'express'
import healthController from '../controllers/health.controller.js'

const router = Router()

router.get('/health', healthController.getHealth)

router.get('/', (req, res) => {
  res.json({
    name: 'NARSync API',
    version: '1.0.0',
    status: 'ok',
    message: 'API routes will be added as the PostgreSQL integration is implemented.',
  })
})

export default router
