import { create } from 'zustand'

export type ToastTone = 'neutral' | 'good' | 'error'
export type ToastAction = { label: string; onClick(): void }
/** `onExpire` runs when a toast leaves for any reason except its action being
 *  used. The music queue sends a removal then, so the row can be brought back
 *  for exactly as long as Undo is on screen. */
export type ToastOptions = { tone?: ToastTone; action?: ToastAction; onExpire?: () => void }
export type Toast = ToastOptions & { id: number; message: string; tone: ToastTone }

// A plain message is read in a glance; one that offers Undo needs time to reach.
export const TOAST_MS = 5000
export const TOAST_ACTION_MS = 9000
const MAX_VISIBLE = 3

type Timer = { handle: number; startedAt: number; left: number }
const timers = new Map<number, Timer>()
let nextId = 1

// A store rather than context: a toast outlives the page that raised it, and the
// queue has to be able to close one from an unmount effect.
export const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }))

function start(id: number, left: number) {
  timers.set(id, { handle: window.setTimeout(() => dismissToast(id), left), startedAt: Date.now(), left })
}

function drop(id: number) {
  const timer = timers.get(id)
  if (timer) window.clearTimeout(timer.handle)
  timers.delete(id)
  const gone = useToasts.getState().toasts.find(item => item.id === id)
  if (gone) useToasts.setState(state => ({ toasts: state.toasts.filter(item => item.id !== id) }))
  return gone
}

export function toast(message: string, options: ToastOptions = {}) {
  const id = nextId++
  const current = useToasts.getState().toasts
  if (current.length >= MAX_VISIBLE) dismissToast(current[0].id)
  useToasts.setState(state => ({ toasts: [...state.toasts, { tone: 'neutral', ...options, id, message }] }))
  // An error stays until it is closed: one that vanishes unread is worse than none.
  if (options.tone !== 'error') start(id, options.action ? TOAST_ACTION_MS : TOAST_MS)
  return id
}

/** Close a toast now, running `onExpire`. */
export function dismissToast(id: number) { drop(id)?.onExpire?.() }

/** Use a toast's action. `onExpire` does not run. */
export function runToastAction(id: number) { drop(id)?.action?.onClick() }

/** Hovering or focusing a toast stops its clock, so nobody has to race it. */
export function pauseToast(id: number) {
  const timer = timers.get(id)
  // Already stopped: hovering and then focusing must not take the time off twice.
  if (!timer?.handle) return
  window.clearTimeout(timer.handle)
  timers.set(id, { ...timer, handle: 0, left: Math.max(1000, timer.left - (Date.now() - timer.startedAt)) })
}
export function resumeToast(id: number) {
  const timer = timers.get(id)
  if (!timer) return
  window.clearTimeout(timer.handle)
  start(id, timer.left)
}
