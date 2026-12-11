CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR NOT NULL,
  email VARCHAR UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  time_slot VARCHAR NOT NULL CHECK (
    time_slot IN (
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner'
    )
  ),
  glucose_value INTEGER NOT NULL CHECK (
    glucose_value >= 40 AND glucose_value <= 600
  ),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (user_id, reading_date, time_slot)
);
