export function PasswordVisibilityToggle({
  visible,
  onToggle,
  label = 'password',
  disabled,
}: {
  visible: boolean
  onToggle: () => void
  label?: string
  disabled?: boolean
}) {
  const action = visible ? 'Hide' : 'Show'

  return (
    <button
      type="button"
      className="auth-password-toggle"
      onClick={onToggle}
      disabled={disabled}
      aria-label={`${action} ${label}`}
      aria-pressed={visible}
      title={`${action} ${label}`}
    >
      {visible ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m3 3 18 18" />
          <path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17.7 17.7 0 0 1-3.1 3.6" />
          <path d="M6.5 7.4A17.3 17.3 0 0 0 2.5 12s3.5 6 9.5 6c1.7 0 3.2-.5 4.5-1.2" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.75" />
        </svg>
      )}
    </button>
  )
}
