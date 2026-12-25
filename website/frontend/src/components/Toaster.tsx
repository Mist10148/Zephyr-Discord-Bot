import { dismissToast, pauseToast, resumeToast, runToastAction, useToasts } from '../lib/toast'
import { Icon } from './icons'

// The live regions are always mounted. A screen reader only announces what is added
// to a region it already knows about. aria-live is spelled out because an open sheet
// hides everything behind it from screen readers except regions that carry it.
export function Toaster() {
  const toasts = useToasts(state => state.toasts)
  const list = (error: boolean) => toasts.filter(item => (item.tone === 'error') === error).map(item => <div
    key={item.id}
    className={`toast ${item.tone}`}
    onPointerEnter={() => pauseToast(item.id)}
    onPointerLeave={() => resumeToast(item.id)}
    onFocus={() => pauseToast(item.id)}
    onBlur={() => resumeToast(item.id)}
  >
    {item.tone !== 'neutral' && <Icon name={item.tone === 'error' ? 'warn' : 'check'} />}
    <span className="toast-text">{item.message}</span>
    {item.action && <button type="button" className="toast-action" onClick={() => runToastAction(item.id)}>{item.action.label}</button>}
    <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismissToast(item.id)}><Icon name="close" /></button>
  </div>)
  return <div className="toaster">
    <div role="status" aria-live="polite">{list(false)}</div>
    <div role="alert" aria-live="assertive">{list(true)}</div>
  </div>
}
