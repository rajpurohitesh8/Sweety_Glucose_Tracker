export default function Alert({ children, className = '' }) {
  if (!children) return null
  return (
    <div className={`error-alert ${className}`} role="alert">
      <span className="error-icon" aria-hidden="true">!</span>
      <span>{children}</span>
    </div>
  )
}
