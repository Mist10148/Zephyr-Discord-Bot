import { useState, type ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { when } from '../lib/time'
import { toast } from '../lib/toast'
import type { AIHistoryDetail, AIHistoryMessage, AIMessageRevision } from '../types/api'
import { ConfirmSheet } from './ConfirmSheet'
import { ErrorNote } from './ErrorNote'
import { Button, Field, Skeleton } from './ui'

/** One saved conversation: read it, correct a message, hide one, see what changed.
 *  `path` is the conversation's own address, a server channel's or a private chat's. */
export function Transcript({ path, reason, personLabel, children }: { path: string; reason: { edit: string; redact: string }; personLabel: string; children(detail: AIHistoryDetail, reload: () => void): ReactNode }) {
  const [editing, setEditing] = useState<number | null>(null)
  const [hiding, setHiding] = useState<number | null>(null)
  const detail = useQuery({ queryKey: ['ai-transcript', path], queryFn: () => api<AIHistoryDetail>(path) })
  const redact = useMutation({
    mutationFn: (id: number) => api<AIHistoryMessage>(`${path}/messages/${id}/redact`, { method: 'POST', body: { reason: reason.redact } }),
    onSuccess: () => { setHiding(null); toast('Message hidden'); detail.refetch() },
  })
  if (detail.isPending) return <Skeleton label="Loading the conversation" />
  if (!detail.data) return <ErrorNote error={detail.error} onRetry={() => detail.refetch()} />
  const reload = () => { void detail.refetch() }
  return <>
    {children(detail.data, reload)}
    <section aria-label="Messages"><h3>Messages</h3>
      {detail.data.messages.length === 0 && <p className="muted">No messages are kept word for word. Only the summary is left.</p>}
      <ol className="messages">{detail.data.messages.map(message => <li key={message.id} className={message.role === 'user' ? 'message person' : 'message'}>
        <p className="message-head"><b>{message.role === 'user' ? personLabel : 'Zephyr'}</b> <span className="muted">{[when(message.created_at), `${message.tokens} tokens`, message.edited_at && 'edited', message.redacted_at && 'hidden'].filter(Boolean).join(', ')}</span></p>
        {editing === message.id
          ? <MessageEditor path={path} message={message} reason={reason.edit} onDone={() => { setEditing(null); reload() }} onCancel={() => setEditing(null)} />
          : <><p className="message-text">{message.content}</p>
            <div className="message-actions"><Button variant="text" small onClick={() => setEditing(message.id)}>Edit</Button>{!message.redacted_at && <Button variant="text" small onClick={() => { redact.reset(); setHiding(message.id) }}>Hide</Button>}{(message.edited_at || message.redacted_at || message.version > 1) && <Revisions path={path} message={message} />}</div></>}
      </li>)}</ol>
    </section>
    <ConfirmSheet open={hiding !== null} onOpenChange={() => setHiding(null)} title="Hide this message?" description="Its text is replaced, and Zephyr no longer uses it. The original stays in the message’s edit history." confirmLabel="Hide message" pendingLabel="Hiding…" pending={redact.isPending} error={redact.error} onConfirm={() => { if (hiding !== null) redact.mutate(hiding) }} />
  </>
}

function MessageEditor({ path, message, reason, onDone, onCancel }: { path: string; message: AIHistoryMessage; reason: string; onDone(): void; onCancel(): void }) {
  const [draft, setDraft] = useState(message.content)
  const save = useMutation({ mutationFn: () => api<AIHistoryMessage>(`${path}/messages/${message.id}`, { method: 'PATCH', body: { content: draft, expected_version: message.version, reason } }), onSuccess: onDone })
  return <div className="stack">
    <Field label="Message text">{props => <textarea {...props} className="input" rows={5} value={draft} onChange={event => setDraft(event.target.value)} />}</Field>
    {save.error && <ErrorNote error={save.error} title="The message wasn’t saved" />}
    <div className="actions"><Button small disabled={!draft.trim() || draft === message.content || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save message'}</Button><Button small variant="secondary" onClick={onCancel}>Cancel</Button></div>
  </div>
}

function Revisions({ path, message }: { path: string; message: AIHistoryMessage }) {
  const [open, setOpen] = useState(false)
  const query = useQuery({ queryKey: ['ai-transcript', path, 'revisions', message.id, message.version], queryFn: () => api<{ revisions: AIMessageRevision[] }>(`${path}/messages/${message.id}/revisions`), enabled: open })
  return <>
    <Button variant="text" small aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide edit history' : 'Edit history'}</Button>
    {open && <div className="revisions">
      {query.isPending && <p className="muted">Loading…</p>}
      {query.error && <ErrorNote error={query.error} onRetry={() => query.refetch()} />}
      {query.data?.revisions.length === 0 && <p className="muted">This message was never changed.</p>}
      {query.data?.revisions.map(revision => <dl key={revision.id}><div><dt>Before</dt><dd>{revision.previous_content}</dd></div><div><dt>After</dt><dd>{revision.replacement_content}</dd></div><div><dt>When</dt><dd>{when(revision.created_at)}</dd></div></dl>)}
    </div>}
  </>
}
