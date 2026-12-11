const pool = require('../config/db')
const { isValidDateString, todayAsDateString } = require('../utils/validation')

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`))
}

function dateRange(start, end) {
  return {
    start,
    end,
    label: start === end
      ? formatDate(start)
      : `${formatDate(start)} - ${formatDate(end)}`,
  }
}

function formatStats(row) {
  return {
    count: row.count,
    highest: row.highest === null ? null : Number(row.highest),
    lowest: row.lowest === null ? null : Number(row.lowest),
    average: row.average === null ? null : Number(row.average),
  }
}

async function getStats(userId, start, end) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MAX(glucose_value) AS highest,
            MIN(glucose_value) AS lowest,
            ROUND(AVG(glucose_value), 1) AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, start, end],
  )

  return formatStats(rows[0])
}

async function getDailyReadings(userId, selectedDate) {
  const { rows } = await pool.query(
    `SELECT id, user_id, reading_date::text AS reading_date, time_slot,
            glucose_value, created_at
     FROM readings
     WHERE user_id = $1
       AND reading_date = $2
     ORDER BY CASE time_slot
                WHEN 'Morning (fasting)' THEN 1
                WHEN 'After breakfast' THEN 2
                WHEN 'After lunch' THEN 3
                WHEN 'After dinner' THEN 4
              END,
              created_at ASC`,
    [userId, selectedDate],
  )

  return rows
}

async function getReports(req, res, next) {
  const requestedDate = req.query.date === undefined
    ? todayAsDateString()
    : req.query.date
  if (!isValidDateString(requestedDate)) {
    return res.status(400).json({ message: 'Please enter a valid date.' })
  }

  const [year, month] = requestedDate.split('-').map(Number)
  const monthStart = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`
  const previousMonthStartDate = new Date(Date.UTC(year, month - 2, 1))
  const previousMonthEndDate = new Date(Date.UTC(year, month - 1, 0))
  const previousMonthStart = previousMonthStartDate.toISOString().slice(0, 10)
  const previousMonthEnd = previousMonthEndDate.toISOString().slice(0, 10)

  const dailyRange = dateRange(requestedDate, requestedDate)
  const monthToDateRange = dateRange(monthStart, requestedDate)
  const previousMonthRange = dateRange(previousMonthStart, previousMonthEnd)

  try {
    const [dailyStats, dailyReadings, monthToDateStats, previousMonthStats] = await Promise.all([
      getStats(req.user.id, requestedDate, requestedDate),
      getDailyReadings(req.user.id, requestedDate),
      getStats(req.user.id, monthStart, requestedDate),
      getStats(req.user.id, previousMonthStart, previousMonthEnd),
    ])

    return res.json({
      selectedDate: requestedDate,
      daily: { ...dailyStats, dateRange: dailyRange, readings: dailyReadings },
      monthToDate: { ...monthToDateStats, dateRange: monthToDateRange },
      previousMonth: { ...previousMonthStats, dateRange: previousMonthRange },
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { getReports }
