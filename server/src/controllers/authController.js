const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { query, isUniqueConstraintError } = require('../config/db')

const SALT_ROUNDS = 10
const TOKEN_EXPIRY = '7d'
const MAX_NAME_LENGTH = 100
const MAX_EMAIL_LENGTH = 254
const MAX_PASSWORD_BYTES = 72

function sendValidationError(res, message) {
  return res.status(400).json({ message })
}

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY },
  )
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  }
}

async function register(req, res, next) {
  const { name, email, password } = req.body || {}

  if (typeof name !== 'string' || !name.trim() || name.trim().length > MAX_NAME_LENGTH) {
    return sendValidationError(res, `Please enter a name of ${MAX_NAME_LENGTH} characters or fewer.`)
  }
  if (
    typeof email !== 'string'
    || email.trim().length > MAX_EMAIL_LENGTH
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return sendValidationError(res, 'Please enter a valid email address.')
  }
  if (typeof password !== 'string' || password.length < 6) {
    return sendValidationError(res, 'Password must be at least 6 characters.')
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return sendValidationError(res, `Password must be ${MAX_PASSWORD_BYTES} bytes or fewer.`)
  }

  const normalizedEmail = email.trim().toLowerCase()

  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured'))
  }

  try {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
    const { rows } = query(
      `INSERT INTO users (name, email, password_hash)
       VALUES (?, ?, ?)
       RETURNING id, name, email`,
      [name.trim(), normalizedEmail, passwordHash],
    )
    const user = rows[0]

    return res.status(201).json({
      token: createToken(user),
      user: publicUser(user),
    })
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: 'An account with this email already exists.' })
    }
    return next(error)
  }
}

async function login(req, res, next) {
  const { email, password } = req.body || {}

  if (
    typeof email !== 'string'
    || !email.trim()
    || email.trim().length > MAX_EMAIL_LENGTH
    || typeof password !== 'string'
    || !password
  ) {
    return sendValidationError(res, 'Please enter your email and password.')
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return sendValidationError(res, `Password must be ${MAX_PASSWORD_BYTES} bytes or fewer.`)
  }
  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET is not configured'))
  }

  try {
    const { rows } = query(
      `SELECT id, name, email, password_hash
       FROM users
       WHERE email = ?`,
      [email.trim().toLowerCase()],
    )
    const user = rows[0]

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    return res.json({
      token: createToken(user),
      user: publicUser(user),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { register, login }
