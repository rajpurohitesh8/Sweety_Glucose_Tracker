const {
  isValidDateString,
  validateReading,
} = require('../src/utils/validation')

describe('reading validation', () => {
  test.each([
    ['leap day', '2024-02-29', true],
    ['impossible date', '2025-02-29', false],
    ['invalid month', '2025-13-01', false],
    ['wrong format', '01-02-2025', false],
    ['non-string value', null, false],
  ])('validates %s', (_description, value, expected) => {
    expect(isValidDateString(value)).toBe(expected)
  })

  test.each([40, 600])('accepts glucose value %i at the allowed boundary', (value) => {
    expect(validateReading({
      reading_date: '2024-02-29',
      time_slot: 'Morning (fasting)',
      glucose_value: value,
    })).toBeNull()
  })

  test.each([
    ['missing value', { glucose_value: '' }],
    ['fractional value', { glucose_value: 100.5 }],
    ['out-of-range value', { glucose_value: 601 }],
    ['invalid date', { reading_date: '2025-02-30' }],
    ['invalid time slot', { time_slot: 'Bedtime' }],
  ])('rejects a reading with %s', (_description, overrides) => {
    const reading = {
      reading_date: '2024-02-29',
      time_slot: 'Morning (fasting)',
      glucose_value: 100,
      ...overrides,
    }

    expect(validateReading(reading)).toEqual(expect.any(String))
  })
})
