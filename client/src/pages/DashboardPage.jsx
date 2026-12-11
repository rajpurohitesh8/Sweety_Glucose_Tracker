import { useCallback, useEffect, useState } from 'react'
import Alert from '../components/Alert.jsx'
import { Brand } from '../components/AuthLayout.jsx'
import ReportCard from '../components/ReportCard.jsx'
import { apiRequest } from '../api.js'
import { useAuth } from '../context/auth-context.js'

const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
]

function todayAsDateString() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function formatSelectedDate(value) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`))
}

function ReadingForm({
  readingDate,
  setReadingDate,
  timeSlot,
  setTimeSlot,
  glucoseValue,
  setGlucoseValue,
  editingId,
  error,
  isSaving,
  onSubmit,
  onCancel,
}) {
  return (
    <section className="panel readings-panel" aria-labelledby="form-heading">
      <div className="section-heading">
        <div>
          <h2 id="form-heading">{editingId ? 'Edit reading' : 'Add a reading'}</h2>
          <p className="section-subtitle">
            {editingId ? 'Update your glucose reading details.' : 'Keep your daily log up to date.'}
          </p>
        </div>
      </div>
      <Alert>{error}</Alert>
      <form className="reading-form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            type="date"
            value={readingDate}
            onChange={(event) => setReadingDate(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="time-slot">Time slot</label>
          <select
            id="time-slot"
            value={timeSlot}
            onChange={(event) => setTimeSlot(event.target.value)}
            required
          >
            {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="glucose-value">Glucose value</label>
          <div className="value-input-wrap">
            <input
              id="glucose-value"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 105"
              value={glucoseValue}
              onChange={(event) => setGlucoseValue(event.target.value)}
              required
            />
            <span className="value-unit">mg/dl</span>
          </div>
        </div>
        <div className="form-actions">
          <button className="button button-primary" type="submit" disabled={isSaving}>
            {isSaving ? 'Saving…' : editingId ? 'Save changes' : 'Add reading'}
          </button>
          {editingId && (
            <button className="button button-secondary" type="button" onClick={onCancel} disabled={isSaving}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  )
}

function ReadingList({ readings, isLoading, hasLoadError, selectedDate, onEdit, onDelete, deletingId }) {
  return (
    <section className="list-section" aria-labelledby="readings-heading">
      <div className="section-heading">
        <div>
          <h2 id="readings-heading">Daily readings</h2>
          <p className="section-subtitle">{formatSelectedDate(selectedDate)}</p>
        </div>
        {!isLoading && <span className="list-count" aria-label={`${readings.length} readings`}>{readings.length}</span>}
      </div>
      <div className="panel list-panel">
        {isLoading ? (
          <div className="loading-state" role="status">Loading your readings…</div>
        ) : hasLoadError ? (
          <div className="loading-state" role="status">Unable to load your readings.</div>
        ) : readings.length === 0 ? (
          <div className="table-empty">
            <span className="table-empty-symbol" aria-hidden="true">✦</span>
            <strong>No readings for this day yet</strong>
            <span>Add a reading above to start your daily log.</span>
          </div>
        ) : (
          <table className="reading-table">
            <thead>
              <tr>
                <th scope="col">Time slot</th>
                <th scope="col">Glucose</th>
                <th scope="col">Date</th>
                <th scope="col" className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {readings.map((reading) => {
                const value = Number(reading.glucose_value)
                const level = value < 70 ? 'low' : value <= 180 ? 'normal' : 'high'
                return (
                  <tr key={reading.id}>
                    <td>
                      <span className="slot-badge">
                        <span className="slot-dot" aria-hidden="true" />
                        {reading.time_slot}
                      </span>
                    </td>
                    <td>
                      <span className={`glucose-value glucose-${level}`}>
                        <span className="glucose-dot" aria-hidden="true" />
                        {value}<small>mg/dl</small>
                      </span>
                    </td>
                    <td>{formatSelectedDate(reading.reading_date).replace(/^[^,]+, /, '')}</td>
                    <td>
                      <div className="row-actions">
                        <button className="button button-secondary button-small" type="button" onClick={() => onEdit(reading)}>
                          Edit
                        </button>
                        <button
                          className="button button-danger button-small"
                          type="button"
                          onClick={() => onDelete(reading)}
                          disabled={deletingId === reading.id}
                        >
                          {deletingId === reading.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}

export default function DashboardPage() {
  const { token, user, logout } = useAuth()
  const [selectedDate, setSelectedDate] = useState(todayAsDateString)
  const [readingDate, setReadingDate] = useState(todayAsDateString)
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0])
  const [glucoseValue, setGlucoseValue] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [pageError, setPageError] = useState('')
  const [reportData, setReportData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [refreshVersion, setRefreshVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(`/reports?date=${encodeURIComponent(selectedDate)}`, {
      token,
      signal: controller.signal,
    })
      .then(setReportData)
      .catch((error) => {
        if (error.name !== 'AbortError') setPageError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [selectedDate, refreshVersion, token])

  function clearEditor(date = selectedDate) {
    setEditingId(null)
    setReadingDate(date)
    setTimeSlot(TIME_SLOTS[0])
    setGlucoseValue('')
    setFormError('')
  }

  function handleSelectedDateChange(value) {
    if (value !== selectedDate) {
      setIsLoading(true)
      setReportData(null)
      setPageError('')
    }
    setSelectedDate(value)
    if (!editingId) setReadingDate(value)
  }

  function handleEdit(reading) {
    setEditingId(reading.id)
    setReadingDate(reading.reading_date)
    setTimeSlot(reading.time_slot)
    setGlucoseValue(String(reading.glucose_value))
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = useCallback(async (reading) => {
    if (!window.confirm(`Delete the ${reading.time_slot} reading of ${reading.glucose_value} mg/dl?`)) return
    setPageError('')
    setDeletingId(reading.id)
    try {
      await apiRequest(`/readings/${encodeURIComponent(reading.id)}`, { token, method: 'DELETE' })
      if (editingId === reading.id) clearEditor()
      setIsLoading(true)
      setReportData(null)
      setRefreshVersion((version) => version + 1)
    } catch (error) {
      setPageError(error.message)
    } finally {
      setDeletingId(null)
    }
  }, [editingId, token])

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setPageError('')
    setIsSaving(true)
    const body = {
      reading_date: readingDate,
      time_slot: timeSlot,
      glucose_value: glucoseValue,
    }
    try {
      const saved = await apiRequest(
        editingId ? `/readings/${encodeURIComponent(editingId)}` : '/readings',
        { token, method: editingId ? 'PUT' : 'POST', body },
      )
      setSelectedDate(saved.reading_date)
      clearEditor(saved.reading_date)
      setIsLoading(true)
      setReportData(null)
      setRefreshVersion((version) => version + 1)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const readings = reportData?.daily?.readings || []

  return (
    <div className="app-shell min-h-screen">
      <header className="site-header">
        <div className="page-width flex items-center justify-between">
          <Brand />
          <div className="header-user">
            <span className="user-greeting">Hello, <strong>{user?.name}</strong></span>
            <button className="button button-secondary" type="button" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>

      <main className="page-width dashboard-main">
        <div className="welcome-row">
          <div>
            <p className="eyebrow">Your health at a glance</p>
            <h1>Good to see you, {user?.name?.split(' ')[0]}.</h1>
            <p className="welcome-copy">A little consistency goes a long way. How are you doing today?</p>
          </div>
          <div className="date-control">
            <label htmlFor="selected-date">Selected date</label>
            <input
              id="selected-date"
              type="date"
              max={todayAsDateString()}
              value={selectedDate}
              onChange={(event) => handleSelectedDateChange(event.target.value)}
            />
          </div>
        </div>

        <Alert>{pageError}</Alert>

        <ReadingForm
          readingDate={readingDate}
          setReadingDate={setReadingDate}
          timeSlot={timeSlot}
          setTimeSlot={setTimeSlot}
          glucoseValue={glucoseValue}
          setGlucoseValue={setGlucoseValue}
          editingId={editingId}
          error={formError}
          isSaving={isSaving}
          onSubmit={handleSubmit}
          onCancel={() => clearEditor()}
        />

        <section className="reports-section" aria-labelledby="reports-heading">
          <div className="section-heading reports-heading">
            <div>
              <h2 id="reports-heading">Your reports</h2>
              <p className="section-subtitle">A simple look at your glucose patterns.</p>
            </div>
          </div>
          {isLoading && !reportData ? (
            <div className="panel loading-state" role="status">Loading your reports…</div>
          ) : reportData && (
            <div className="report-grid">
              <ReportCard title="Daily report" report={reportData.daily} symbol="◷" isDaily />
              <ReportCard title="Month-to-date report" report={reportData.monthToDate} symbol="▦" />
              <ReportCard title="Previous month report" report={reportData.previousMonth} symbol="↗" />
            </div>
          )}
        </section>

        <ReadingList
          readings={readings}
          isLoading={isLoading}
          hasLoadError={Boolean(pageError && !reportData)}
          selectedDate={selectedDate}
          onEdit={handleEdit}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      </main>
    </div>
  )
}
