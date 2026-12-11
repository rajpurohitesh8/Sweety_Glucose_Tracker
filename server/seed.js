require('dotenv').config()

const bcrypt = require('bcrypt')
const pool = require('./src/config/db')
const { TIME_SLOTS } = require('./src/utils/validation')

const DEMO_EMAIL = 'demo@sweety.app'
const DEMO_PASSWORD = 'Demo@1234'

function dateString(date) {
  return date.toISOString().slice(0, 10)
}

function monthDates(offset) {
  const now = new Date()
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth() + offset, 1))
  const lastDay = offset === 0
    ? now.getDate()
    : new Date(Date.UTC(now.getFullYear(), now.getMonth() + offset + 1, 0)).getUTCDate()
  return { monthStart, lastDay }
}

function buildReadings() {
  const readings = []
  const current = monthDates(0)
  const currentReadings = []
  for (let day = 1; day <= current.lastDay && currentReadings.length < 17; day += 1) {
    const readingDate = dateString(new Date(Date.UTC(
      current.monthStart.getUTCFullYear(),
      current.monthStart.getUTCMonth(),
      day,
    )))
    const slotsForDay = day % 3 === 0 ? 1 : 2
    for (let index = 0; index < slotsForDay && currentReadings.length < 17; index += 1) {
      const slotIndex = (day + index) % TIME_SLOTS.length
      currentReadings.push({
        readingDate,
        timeSlot: TIME_SLOTS[slotIndex],
        glucoseValue: [104, 139, 128, 119][slotIndex] + ((day % 5) - 2) * 3 + index * 2,
      })
    }
  }

  const previous = monthDates(-1)
  const previousTarget = 35 - currentReadings.length
  for (let round = 0; round < TIME_SLOTS.length && readings.length < previousTarget; round += 1) {
    for (let day = 1; day <= previous.lastDay && readings.length < previousTarget; day += 1) {
      const slotIndex = (day + round) % TIME_SLOTS.length
      readings.push({
        readingDate: dateString(new Date(Date.UTC(
          previous.monthStart.getUTCFullYear(),
          previous.monthStart.getUTCMonth(),
          day,
        ))),
        timeSlot: TIME_SLOTS[slotIndex],
        glucoseValue: [104, 139, 128, 119][slotIndex] + ((day % 5) - 2) * 3 + round,
      })
    }
  }

  readings.push(...currentReadings)
  return readings
}

async function seed() {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('DELETE FROM users WHERE email = $1', [DEMO_EMAIL])
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ['Demo User', DEMO_EMAIL, passwordHash],
    )

    const readings = buildReadings()
    for (const reading of readings) {
      await client.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)`,
        [rows[0].id, reading.readingDate, reading.timeSlot, reading.glucoseValue],
      )
    }
    await client.query('COMMIT')
    console.log(`Seeded demo@sweety.app with ${readings.length} glucose readings.`)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

seed().catch((error) => {
  console.error('Failed to seed demo data:', error)
  process.exitCode = 1
})
