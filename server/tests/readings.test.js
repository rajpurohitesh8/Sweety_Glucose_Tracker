process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret'

const request = require('supertest')
const app = require('../src/app')
const pool = require('../src/config/db')

function localDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dateOffset(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return localDateString(date)
}

describe('readings and reports API', () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const userA = {
    name: 'Test User A',
    email: `test-a-${suffix}@sweety.test`,
    password: 'TestPass123',
  }
  const userB = {
    name: 'Test User B',
    email: `test-b-${suffix}@sweety.test`,
    password: 'TestPass123',
  }
  let tokenA

  beforeAll(async () => {
    const response = await request(app).post('/api/auth/register').send(userA)
    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe(userA.email)
    tokenA = response.body.token
  })

  afterAll(async () => {
    await pool.query('DELETE FROM users WHERE email = ANY($1)', [[userA.email, userB.email]])
    await pool.end()
  })

  test('logs in a registered user', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: userA.email, password: userA.password })

    expect(response.status).toBe(200)
    expect(response.body.user.email).toBe(userA.email)
    expect(typeof response.body.token).toBe('string')
  })

  test('adds a valid reading', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        reading_date: '2024-02-01',
        time_slot: 'Morning (fasting)',
        glucose_value: 108,
      })

    expect(response.status).toBe(201)
    expect(response.body.glucose_value).toBe(108)
  })

  test.each([
    ['below the minimum', { glucose_value: 39, reading_date: '2024-03-01', time_slot: 'Morning (fasting)' }],
    ['above the maximum', { glucose_value: 601, reading_date: '2024-03-02', time_slot: 'Morning (fasting)' }],
    ['a decimal value', { glucose_value: 100.5, reading_date: '2024-03-03', time_slot: 'Morning (fasting)' }],
    ['a future date', { glucose_value: 100, reading_date: dateOffset(1), time_slot: 'Morning (fasting)' }],
  ])('rejects a reading with %s', async (_description, reading) => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(reading)

    expect(response.status).toBe(400)
  })

  test('rejects a duplicate slot on the same day', async () => {
    const reading = {
      reading_date: '2024-04-01',
      time_slot: 'After breakfast',
      glucose_value: 122,
    }
    const first = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(reading)
    const duplicate = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(reading)

    expect(first.status).toBe(201)
    expect(duplicate.status).toBe(400)
  })

  test("prevents one user from editing or deleting another user's reading", async () => {
    const registration = await request(app).post('/api/auth/register').send(userB)
    expect(registration.status).toBe(201)
    const otherReading = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${registration.body.token}`)
      .send({
        reading_date: '2024-05-01',
        time_slot: 'After lunch',
        glucose_value: 145,
      })
    expect(otherReading.status).toBe(201)

    const payload = {
      reading_date: '2024-05-01',
      time_slot: 'After lunch',
      glucose_value: 150,
    }
    const update = await request(app)
      .put(`/api/readings/${otherReading.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send(payload)
    const deletion = await request(app)
      .delete(`/api/readings/${otherReading.body.id}`)
      .set('Authorization', `Bearer ${tokenA}`)

    expect(update.status).toBe(404)
    expect(deletion.status).toBe(404)
  })

  test('returns daily, month-to-date, and previous-month aggregates', async () => {
    const fixtures = [
      ['2025-10-15', 'After lunch', 150],
      ['2025-10-15', 'Morning (fasting)', 111],
      ['2025-10-01', 'After breakfast', 100],
      ['2025-09-10', 'After dinner', 130],
      ['2025-09-10', 'Morning (fasting)', 91],
    ]
    for (const [reading_date, time_slot, glucose_value] of fixtures) {
      const created = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ reading_date, time_slot, glucose_value })
      expect(created.status).toBe(201)
    }

    const response = await request(app)
      .get('/api/reports?date=2025-10-15')
      .set('Authorization', `Bearer ${tokenA}`)

    expect(response.status).toBe(200)
    expect(response.body.daily).toMatchObject({
      count: 2,
      highest: 150,
      lowest: 111,
      average: 130.5,
      dateRange: { start: '2025-10-15', end: '2025-10-15', label: 'Oct 15, 2025' },
    })
    expect(response.body.daily.readings.map((reading) => reading.time_slot)).toEqual([
      'Morning (fasting)',
      'After lunch',
    ])
    expect(response.body.monthToDate).toMatchObject({
      count: 3,
      highest: 150,
      lowest: 100,
      average: 120.3,
      dateRange: { start: '2025-10-01', end: '2025-10-15', label: 'Oct 1, 2025 - Oct 15, 2025' },
    })
    expect(response.body.previousMonth).toMatchObject({
      count: 2,
      highest: 130,
      lowest: 91,
      average: 110.5,
      dateRange: { start: '2025-09-01', end: '2025-09-30', label: 'Sep 1, 2025 - Sep 30, 2025' },
    })
  })

  test('defaults the report date to today and rejects invalid dates', async () => {
    const todayResponse = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${tokenA}`)
    expect(todayResponse.status).toBe(200)
    expect(todayResponse.body.selectedDate).toBe(dateOffset(0))

    const invalidResponse = await request(app)
      .get('/api/reports?date=2025-02-30')
      .set('Authorization', `Bearer ${tokenA}`)
    expect(invalidResponse.status).toBe(400)

    const januaryResponse = await request(app)
      .get('/api/reports?date=2026-01-15')
      .set('Authorization', `Bearer ${tokenA}`)
    expect(januaryResponse.status).toBe(200)
    expect(januaryResponse.body.previousMonth).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      dateRange: {
        start: '2025-12-01',
        end: '2025-12-31',
        label: 'Dec 1, 2025 - Dec 31, 2025',
      },
    })
  })
})
