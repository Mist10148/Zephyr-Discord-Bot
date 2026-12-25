import { Button, Sheet } from './ui'
import { ErrorNote } from './ErrorNote'

export function ConfirmSheet({ open, onOpenChange, title, description, confirmLabel, pendingLabel = 'Working…', pending = false, error, onConfirm }: {
  open: boolean; onOpenChange(value: boolean): void; title: string; description: string; confirmLabel: string; pendingLabel?: string; pending?: boolean; error?: unknown; onConfirm(): void
}) {
  return <Sheet open={open} onOpenChange={onOpenChange} title={title} description={description}>
    {error ? <ErrorNote error={error} /> : null}
    <div className="sheet-actions">
      <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
      <Button variant="danger" disabled={pending} onClick={onConfirm}>{pending ? pendingLabel : confirmLabel}</Button>
    </div>
  </Sheet>
}
