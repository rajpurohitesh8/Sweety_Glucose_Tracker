process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret'

const jwt = require('jsonwebtoken')
const request = require('supertest')
const app = require('../src/app')

describe('API request handling', () => {
  test('exposes a health check and JSON not-found responses', async () => {
    const health = await request(app).get('/health')
    const missing = await request(app).get('/not-a-route')

    expect(health.status).toBe(200)
    expect(health.body).toEqual({ status: 'ok' })
    expect(missing.status).toBe(404)
    expect(missing.body).toEqual({ message: 'Route not found.' })
  })

  test('rejects malformed JSON and oversized request bodies', async () => {
    const malformed = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')
    const oversized = await request(app)
      .post('/api/auth/login')
      .send({ payload: 'x'.repeat(20 * 1024) })

    expect(malformed.status).toBe(400)
    expect(malformed.body).toEqual({ message: 'Request body must contain valid JSON.' })
    expect(oversized.status).toBe(413)
    expect(oversized.body).toEqual({ message: 'Request body is too large.' })
  })

  test('only returns CORS permission for configured browser origins', async () => {
    const allowed = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5173')
    const denied = await request(app)
      .get('/health')
      .set('Origin', 'https://untrusted.example')

    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(denied.headers['access-control-allow-origin']).toBeUndefined()
  })

  test('validates protected reading IDs before querying the database', async () => {
    const token = jwt.sign(
      { id: 1, email: 'test@sweety.test' },
      process.env.JWT_SECRET,
    )
    const response = await request(app)
      .put('/api/readings/not-an-id')
      .send({})
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ message: 'Please provide a valid reading ID.' })
  })

  test('rejects oversized password inputs before accessing the database', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@sweety.test',
        password: `${'a'.repeat(72)}é`,
      })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/72 bytes or fewer/)
  })
})
