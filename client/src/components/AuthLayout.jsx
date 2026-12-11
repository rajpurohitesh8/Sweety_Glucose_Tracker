import { Link } from 'react-router-dom'

export function Brand({ className = '' }) {
  return (
    <Link className={`brand ${className}`} to="/" aria-label="Sweety home">
      <span className="brand-mark" aria-hidden="true">s</span>
      <span>Sweety</span>
    </Link>
  )
}

export default function AuthLayout({ children }) {
  return (
    <main className="auth-page min-h-screen">
      <aside className="auth-aside">
        <Brand />
        <div className="auth-copy">
          <p className="eyebrow">A little more in tune</p>
          <h1>Your health,<br />one reading at a time.</h1>
          <p>Keep your glucose readings organized and understand your patterns with calm, clear reports.</p>
        </div>
        <span className="auth-footer">Your personal glucose companion</span>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <Brand className="auth-mobile-brand" />
          {children}
        </div>
      </section>
    </main>
  )
}
