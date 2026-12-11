const pool = require('../config/db')
const { validateReading } = require('../utils/validation')

function sendValidationError(res, message) {
  return res.status(400).json({ message })
}

function duplicateMessage(timeSlot) {
  return `You already have an ${timeSlot} reading for this date.`
}

function handleUniqueViolation(error, res, timeSlot) {
  if (error.code === '23505' && error.constraint === 'readings_user_id_reading_date_time_slot_key') {
    return sendValidationError(res, duplicateMessage(timeSlot))
  }
  return null
}

async function getReadings(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT id, user_id, reading_date::text AS reading_date, time_slot,
              glucose_value, created_at
       FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, created_at DESC`,
      [req.user.id],
    )
    return res.json(rows)
  } catch (error) {
    return next(error)
  }
}

async function checkDateLimits(userId, readingDate, timeSlot, excludedId) {
  const duplicateParameters = [userId, readingDate, timeSlot]
  let duplicateSql = `SELECT 1
                      FROM readings
                      WHERE user_id = $1
                        AND reading_date = $2
                        AND time_slot = $3`
  if (excludedId !== undefined) {
    duplicateSql += ' AND id <> $4'
    duplicateParameters.push(excludedId)
  }

  const duplicate = await pool.query(duplicateSql, duplicateParameters)
  if (duplicate.rowCount > 0) {
    return duplicateMessage(timeSlot)
  }

  const countParameters = [userId, readingDate]
  let countSql = `SELECT COUNT(*)::int AS count
                  FROM readings
                  WHERE user_id = $1
                    AND reading_date = $2`
  if (excludedId !== undefined) {
    countSql += ' AND id <> $3'
    countParameters.push(excludedId)
  }

  const count = await pool.query(countSql, countParameters)
  if (count.rows[0].count >= 4) {
    return 'You can add only 4 readings per day.'
  }

  return null
}

async function createReading(req, res, next) {
  const reading = req.body || {}
  const validationError = validateReading(reading)
  if (validationError) {
    return sendValidationError(res, validationError)
  }

  try {
    const limitError = await checkDateLimits(
      req.user.id,
      reading.reading_date,
      reading.time_slot,
    )
    if (limitError) {
      return sendValidationError(res, limitError)
    }

    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, reading_date::text AS reading_date, time_slot,
                 glucose_value, created_at`,
      [req.user.id, reading.reading_date, reading.time_slot, Number(reading.glucose_value)],
    )
    return res.status(201).json(rows[0])
  } catch (error) {
    const uniqueErrorResponse = handleUniqueViolation(error, res, reading.time_slot)
    if (uniqueErrorResponse) {
      return uniqueErrorResponse
    }
    return next(error)
  }
}

async function updateReading(req, res, next) {
  const reading = req.body || {}
  const validationError = validateReading(reading)
  if (validationError) {
    return sendValidationError(res, validationError)
  }

  try {
    const existing = await pool.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id],
    )
    if (existing.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found.' })
    }

    const limitError = await checkDateLimits(
      req.user.id,
      reading.reading_date,
      reading.time_slot,
      req.params.id,
    )
    if (limitError) {
      return sendValidationError(res, limitError)
    }

    const { rows } = await pool.query(
      `UPDATE readings
       SET reading_date = $1, time_slot = $2, glucose_value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, reading_date::text AS reading_date, time_slot,
                 glucose_value, created_at`,
      [
        reading.reading_date,
        reading.time_slot,
        Number(reading.glucose_value),
        req.params.id,
        req.user.id,
      ],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Reading not found.' })
    }
    return res.json(rows[0])
  } catch (error) {
    const uniqueErrorResponse = handleUniqueViolation(error, res, reading.time_slot)
    if (uniqueErrorResponse) {
      return uniqueErrorResponse
    }
    return next(error)
  }
}

async function deleteReading(req, res, next) {
  try {
    const result = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id],
    )
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found.' })
    }
    return res.status(204).end()
  } catch (error) {
    return next(error)
  }
}

module.exports = { getReadings, createReading, updateReading, deleteReading }
