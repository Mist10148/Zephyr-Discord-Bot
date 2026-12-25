import * as Dialog from '@radix-ui/react-dialog'
import { Link } from 'react-router-dom'
import { useId, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { useReturnFocus } from '../../lib/focus'
import { Icon, type IconName } from '../icons'

/* ---- Surfaces ---------------------------------------------------------------- */

/** A quiet panel for a group that needs its own ground. Never nested. */
export function Surface({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`surface ${className}`.trim()}>{children}</section>
}

/** The one solid, woven-edged block a screen may have. It holds the thing the page
 *  is about: the weather now, the song playing. */
export function Slab({ children, className = '', label }: { children: ReactNode; className?: string; label?: string }) {
  return <section className={`slab ${className}`.trim()} aria-label={label}><div className="weave" aria-hidden />{children}</section>
}

/** Something to know before going on. It stays put, unlike a toast. */
export function Notice({ tone = 'info', title, children, action, className = '' }: { tone?: 'info' | 'good' | 'warn' | 'error'; title?: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  const icon: IconName = tone === 'good' ? 'check' : tone === 'info' ? 'info' : 'warn'
  return <div className={`notice ${tone} ${className}`.trim()} role={tone === 'error' ? 'alert' : undefined}>
    <Icon name={icon} />
    <div className="notice-body">{title && <b>{title}</b>}{children && <div>{children}</div>}</div>
    {action && <div className="notice-action">{action}</div>}
  </div>
}

/** What a list shows when it has nothing in it: what belongs here, and how to start. */
export function EmptyState({ icon, title, children, action }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty">{icon && <Icon name={icon} size={32} />}<div><b>{title}</b>{children && <p>{children}</p>}</div>{action}</div>
}

/* ---- Headings ---------------------------------------------------------------- */

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return <header className="page-head"><div><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>{children && <div className="page-head-end">{children}</div>}</header>
}

export function SectionHead({ id, title, count, children }: { id?: string; title: ReactNode; count?: ReactNode; children?: ReactNode }) {
  return <div className="section-head"><h2 id={id}>{title}</h2>{count && <span className="count">{count}</span>}{children && <div className="section-head-end">{children}</div>}</div>
}

/* ---- Buttons ----------------------------------------------------------------- */

type Variant = 'primary' | 'secondary' | 'danger' | 'text'
type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { children: ReactNode; variant?: Variant; small?: boolean; icon?: IconName }

export function Button({ children, className = '', type = 'button', variant = 'primary', small = false, icon, ...rest }: ButtonProps) {
  return <button {...rest} type={type} className={buttonClass(variant, small, className)}>{icon && <Icon name={icon} size={20} />}{children}</button>
}

/** Looks like a button, goes to a page. A real link keeps middle-click and copy. */
export function ButtonLink({ to, children, variant = 'primary', small = false, icon, className = '', onClick }: { to: string; children: ReactNode; variant?: Variant; small?: boolean; icon?: IconName; className?: string; onClick?: () => void }) {
  return <Link to={to} onClick={onClick} className={buttonClass(variant, small, className)}>{icon && <Icon name={icon} size={20} />}{children}</Link>
}

function buttonClass(variant: Variant, small: boolean, extra: string) {
  return `button ${variant}${small ? ' small' : ''} ${extra}`.trim()
}

export function IconButton({ icon, label, variant = 'text', className = '', ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: IconName; label: string; variant?: 'text' | 'primary' | 'danger' }) {
  return <button {...rest} type="button" aria-label={label} title={label} className={`icon-button ${variant} ${className}`.trim()}><Icon name={icon} /></button>
}

/* ---- Sheets ------------------------------------------------------------------ */

// Toasts float above a sheet but are not part of it. Closing one is not a click
// outside the sheet, which would close that too and lose what was typed.
function keepForToast(event: { target: EventTarget | null; detail: { originalEvent: Event }; preventDefault(): void }) {
  const target = event.detail.originalEvent.target
  if (target instanceof Element && target.closest('.toaster')) event.preventDefault()
}

/** A dialog: rises from the bottom on a phone, sits in the middle on a desktop. */
export function Sheet({ open, onOpenChange, title, description, children, wide = false }: { open: boolean; onOpenChange(value: boolean): void; title: string; description?: ReactNode; children: ReactNode; wide?: boolean }) {
  const returnFocus = useReturnFocus()
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="scrim" />
      <Dialog.Content className={wide ? 'sheet wide' : 'sheet'} onInteractOutside={keepForToast} {...returnFocus} {...(description ? {} : { 'aria-describedby': undefined })}>
        <div className="sheet-head"><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild><IconButton icon="close" label="Close" /></Dialog.Close></div>
        {description && <Dialog.Description className="muted">{description}</Dialog.Description>}
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

/* ---- Form controls ----------------------------------------------------------- */

export type FieldProps = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }

/** Label above, help below, error under that. The child gets the ids to match. */
export function Field({ label, hint, error, children, className = '' }: { label: string; hint?: ReactNode; error?: string; children(props: FieldProps): ReactNode; className?: string }) {
  const id = useId()
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return <div className={`field ${className}`.trim()}>
    <label htmlFor={id}>{label}</label>
    {children({ id, ...(described ? { 'aria-describedby': described } : {}), ...(error ? { 'aria-invalid': true as const } : {}) })}
    {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    {error && <p className="field-error" id={`${id}-error`} role="alert"><Icon name="warn" size={20} />{error}</p>}
  </div>
}

export function SearchField({ label, value, onChange, placeholder, className = '' }: { label: string; value: string; onChange(value: string): void; placeholder?: string; className?: string }) {
  return <label className={`search-field ${className}`.trim()}>
    <Icon name="search" />
    <input type="search" aria-label={label} placeholder={placeholder ?? label} value={value} onChange={event => onChange(event.target.value)} autoComplete="off" spellCheck={false} />
  </label>
}

export function SegmentedControl({ values, value, onChange, labels, label }: { values: readonly string[]; value: string; onChange(value: string): void; labels?: Record<string, ReactNode>; label?: string }) {
  return <div className="segmented" role="group" aria-label={label}>
    {values.map(item => <button key={item} type="button" aria-pressed={item === value} onClick={() => onChange(item)}>{labels?.[item] ?? item}</button>)}
  </div>
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange(value: boolean): void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" className="toggle" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}><i aria-hidden /></button>
}

const COMMIT_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']

/** `onChange` follows the thumb; `onCommit` fires once, on release. */
export function Slider({ value, onChange, onCommit, label, min = 0, max = 100, step = 1, format = String, className = '', disabled }: { value: number; onChange(value: number): void; onCommit?: () => void; label: string; min?: number; max?: number; step?: number; format?: (value: number) => string; className?: string; disabled?: boolean }) {
  const filled = max > min ? (Math.min(max, Math.max(min, value)) - min) / (max - min) * 100 : 0
  return <input
    className={`slider ${className}`.trim()} type="range" aria-label={label} aria-valuetext={format(value)}
    value={value} min={min} max={max} step={step} disabled={disabled} style={{ '--filled': `${filled}%` } as CSSProperties}
    onChange={event => onChange(+event.target.value)} onPointerUp={onCommit} onPointerCancel={onCommit}
    onKeyUp={event => { if (COMMIT_KEYS.includes(event.key)) onCommit?.() }}
  />
}

/* ---- Lists ------------------------------------------------------------------- */

export function ListGroup({ children, className = '', label }: { children: ReactNode; className?: string; label?: string }) {
  return <ul className={`list ${className}`.trim()} aria-label={label}>{children}</ul>
}

/** A row that states something, goes somewhere (`to`), opens something (`onClick`),
 *  or ticks in place (`checked`). Only a row that leads on gets the chevron. */
export function ListRow({ label, detail, leading, to, onClick, checked, children, className = '' }: { label: ReactNode; detail?: ReactNode; leading?: ReactNode; to?: string; onClick?: () => void; checked?: boolean; children?: ReactNode; className?: string }) {
  const inner = <>
    {checked !== undefined && <span className="checkbox" aria-hidden><Icon name="check" size={18} /></span>}
    {leading}
    <span className="row-text"><span className="row-label">{label}</span>{detail && <span className="row-detail">{detail}</span>}</span>
    {children && <span className="row-end">{children}</span>}
    {(to ?? onClick) && checked === undefined && <Icon name="chevron" className="row-chevron" />}
  </>
  if (to) return <li className={className}><Link className="row" to={to}>{inner}</Link></li>
  if (onClick) return <li className={className}><button className="row" type="button" role={checked === undefined ? undefined : 'checkbox'} aria-checked={checked} onClick={onClick}>{inner}</button></li>
  return <li className={`row ${className}`.trim()}>{inner}</li>
}

/** A status in words, with a drawn sign so it never rests on colour alone. */
export function Status({ tone, children }: { tone: 'good' | 'off' | 'unknown'; children: ReactNode }) {
  return <span className={`status ${tone}`}><Icon name={tone === 'good' ? 'check' : tone === 'off' ? 'minus' : 'info'} size={20} />{children}</span>
}

/* ---- Loading ----------------------------------------------------------------- */

const SHAPES = {
  text: ['w60', 'w90', 'w40'],
  rows: ['row', 'row', 'row', 'row', 'row'],
  cards: ['card', 'card', 'card', 'card', 'card', 'card'],
  slab: ['slab', 'w60', 'row', 'row', 'row'],
  form: ['w40', 'control', 'w40', 'control', 'w40', 'control'],
} as const

/** Holds the shape of what is coming, so the page does not jump when it lands. */
export function Skeleton({ shape = 'rows', title = false, label = 'Loading' }: { shape?: keyof typeof SHAPES; title?: boolean; label?: string }) {
  return <div className={`skeleton of-${shape}`} role="status"><span className="sr-only">{label}</span>{title && <i className="heading" />}{SHAPES[shape].map((part, index) => <i key={index} className={part} />)}</div>
}
