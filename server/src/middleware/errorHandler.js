function errorHandler(err, _req, res, _next) {
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500

  if (status >= 500) console.error(err)

  const message = status === 413
    ? 'Request body is too large.'
    : status === 400 && err.type === 'entity.parse.failed'
      ? 'Request body must contain valid JSON.'
      : status >= 500
        ? 'Internal server error.'
        : err.message

  res.status(status).json({ message })
}

module.exports = errorHandler
