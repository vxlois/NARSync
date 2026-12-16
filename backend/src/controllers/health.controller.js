const getHealth = (req, res) => {
  res.json({
    status: 'ok',
    service: 'narsync-api',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  })
}

export default { getHealth }
