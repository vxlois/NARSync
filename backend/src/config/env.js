import 'dotenv/config'

const parseOrigins = (value) =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins: parseOrigins(
    process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174',
  ),
}
