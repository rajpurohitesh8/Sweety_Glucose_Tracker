function formatDayMonth(dateString) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${dateString}T00:00:00.000Z`))
}

function formatFullDate(dateString) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${dateString}T00:00:00.000Z`))
}

function getRangeLabel(report, isDaily) {
  const { start, end } = report.dateRange
  if (isDaily || start === end) return formatFullDate(start)
  const startDate = new Date(`${start}T00:00:00.000Z`)
  const endDate = new Date(`${end}T00:00:00.000Z`)
  if (startDate.getUTCMonth() === endDate.getUTCMonth()
    && startDate.getUTCFullYear() === endDate.getUTCFullYear()) {
    const year = endDate.getUTCFullYear()
    return `${formatDayMonth(start)} – ${formatDayMonth(end)} ${year}`
  }
  return `${formatFullDate(start)} – ${formatFullDate(end)}`
}

export default function ReportCard({ title, report, symbol, isDaily = false }) {
  if (!report) return null
  return (
    <article className="panel report-card">
      <div className="report-card-top">
        <div>
          <h3>{title}</h3>
          <p className="report-range">{getRangeLabel(report, isDaily)}</p>
        </div>
        <span className="report-symbol" aria-hidden="true">{symbol}</span>
      </div>
      {report.count === 0 ? (
        <div className="empty-report">
          <span aria-hidden="true">✦</span>
          <span>No readings recorded for this period</span>
        </div>
      ) : (
        <div className="stats-grid">
          <div>
            <span className="stat-label">Highest</span>
            <strong className="stat-value">{report.highest}<small>mg/dl</small></strong>
          </div>
          <div>
            <span className="stat-label">Lowest</span>
            <strong className="stat-value">{report.lowest}<small>mg/dl</small></strong>
          </div>
          <div>
            <span className="stat-label">Average</span>
            <strong className="stat-value">{Number(report.average).toFixed(1)}<small>mg/dl</small></strong>
          </div>
          <div>
            <span className="stat-label">Reading count</span>
            <strong className="stat-value">{report.count}</strong>
          </div>
        </div>
      )}
    </article>
  )
}
