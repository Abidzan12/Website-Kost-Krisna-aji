import { Check, CircleAlert, Info } from 'lucide-react'

const ICONS = {
  error: CircleAlert,
  success: Check,
  info: Info,
}

export function Alert({ type = 'error', children }) {
  const Icon = ICONS[type] || CircleAlert
  return (
    <div className={`alert ${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
