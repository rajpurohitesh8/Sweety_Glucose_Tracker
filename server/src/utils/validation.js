const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
]

function todayAsDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function validateReading(reading) {
  if (
    reading.glucose_value === undefined
    || reading.glucose_value === null
    || reading.glucose_value === ''
  ) {
    return 'Please enter a glucose value.'
  }

  const glucoseValue = typeof reading.glucose_value === 'number'
    ? reading.glucose_value
    : Number(reading.glucose_value)
  if (!Number.isInteger(glucoseValue) || glucoseValue < 40 || glucoseValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.'
  }

  if (!isValidDateString(reading.reading_date)) {
    return 'Please enter a valid date.'
  }
  if (reading.reading_date > todayAsDateString()) {
    return 'Date cannot be in the future.'
  }
  if (!TIME_SLOTS.includes(reading.time_slot)) {
    return 'Please select a valid time slot.'
  }

  return null
}

module.exports = {
  TIME_SLOTS,
  todayAsDateString,
  isValidDateString,
  validateReading,
}
