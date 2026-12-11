const fs = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')

function resolveDbPath() {
  if (process.env.SQLITE_DB_PATH) {
    return path.resolve(process.env.SQLITE_DB_PATH)
  }
  if (process.env.VERCEL) {
    return '/tmp/sweety.db'
  }
  return path.join(__dirname, '..', '..', 'data', 'sweety.db')
}

const dbPath = resolveDbPath()
fs.mkdirSync(path.dirname(dbPath), { recursive: true })

const db = new DatabaseSync(dbPath)
db.exec('PRAGMA foreign_keys = ON')

const schemaPath = path.join(__dirname, '..', '..', 'schema.sql')
const schemaSql = fs.readFileSync(schemaPath, 'utf8')
db.exec(schemaSql)

function query(sql, params = []) {
  const statement = db.prepare(sql)
  const trimmed = sql.trimStart().toUpperCase()
  const returnsRows = trimmed.startsWith('SELECT')
    || trimmed.startsWith('WITH')
    || /\bRETURNING\b/i.test(sql)

  if (returnsRows) {
    const rows = statement.all(...params)
    return { rows, rowCount: rows.length }
  }

  const info = statement.run(...params)
  return { rows: [], rowCount: Number(info.changes) }
}

function exec(sql) {
  db.exec(sql)
}

function isUniqueConstraintError(error, constraintText) {
  if (!error || error.code !== 'ERR_SQLITE_ERROR') return false
  const isUnique = error.errcode === 2067
    || (typeof error.message === 'string' && error.message.includes('UNIQUE constraint failed'))
  if (!isUnique) return false
  return constraintText ? error.message.includes(constraintText) : true
}

function close() {
  if (db.isOpen) {
    db.close()
  }
}

module.exports = {
  db,
  query,
  exec,
  isUniqueConstraintError,
  close,
}
