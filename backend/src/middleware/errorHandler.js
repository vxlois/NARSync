const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error)

  const status = error.status || 500

  res.status(status).json({
    error: {
      status,
      message: error.message || 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && error.stack
        ? { stack: error.stack }
        : {}),
    },
  })
}

export default errorHandler
