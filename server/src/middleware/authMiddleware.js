const jwt = require('jsonwebtoken')

function authMiddleware(req, res, next) {
  const authorization = req.get('authorization')
  const match = typeof authorization === 'string'
    ? authorization.match(/^Bearer\s+(\S+)$/i)
    : null

  if (!match) {
    return res.status(401).json({ message: 'Authentication required.' })
  }
  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured'))
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET)
    if (!payload || typeof payload !== 'object' || payload.id == null || typeof payload.email !== 'string') {
      return res.status(401).json({ message: 'Invalid or expired token.' })
    }

    req.user = { id: payload.id, email: payload.email }
    return next()
  } catch (_error) {
    return res.status(401).json({ message: 'Invalid or expired token.' })
  }
}

module.exports = authMiddleware
