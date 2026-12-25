import { useDeferredValue, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { ErrorNote } from '../components/ErrorNote'
import { Transcript } from '../components/Transcript'
import { Button, EmptyState, Field, IconButton, ListGroup, ListRow, PageHeader, SearchField, Sheet, Skeleton } from '../components/ui'
import { savedAmount, useHistory } from '../lib/ai-history'
import { api } from '../lib/api'
import { buildTranscriptMarkdown, downloadText } from '../lib/export'
import { when } from '../lib/time'
import { usePageTitle } from '../lib/title'
import { toast } from '../lib/toast'
import type { AIHistoryConversation } from '../types/api'

// Keep in step with MAX_SUMMARY_CHARS in zephyr/db/ai.py.
export const MAX_SUMMARY_CHARS = 3000

export function DmHistory() {
  usePageTitle('My AI history')
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [reading, setReading] = useState<AIHistoryConversation | null>(null)
  const [deleting, setDeleting] = useState<AIHistoryConversation | null>(null)
  const term = useDeferredValue(search.trim())
  const history = useHistory(['dm-history'], '/me/ai/history', { q: term })
  const remove = useMutation({
    mutationFn: (item: AIHistoryConversation) => api<void>(`/me/ai/history/${item.channel_id}`, { method: 'DELETE' }),
    onSuccess: () => { setDeleting(null); setReading(null); toast('Conversation deleted'); client.invalidateQueries({ queryKey: ['dm-history'] }) },
  })
  const entries = history.data?.pages.flatMap(page => page.entries) ?? []

  return <main className="page narrow">
    <PageHeader title="My AI history" subtitle="What Zephyr remembers from your private messages with it. Only you can see this, not the people who manage your servers." />
    {(entries.length > 0 || search) && <SearchField label="Search your messages" value={search} onChange={setSearch} />}
    {history.isPending && <Skeleton />}
    {history.error && !history.data && <ErrorNote error={history.error} onRetry={() => history.refetch()} />}
    {history.data && entries.length === 0 && (term ? <EmptyState icon="search" title={`Nothing matches “${term}”`} /> : <EmptyState icon="chat" title="Nothing saved yet">Send Zephyr a direct message in Discord and the conversation shows up here.</EmptyState>)}
    {entries.length > 0 && <ListGroup>{entries.map(item => <ListRow key={item.channel_id} label="Private chat with Zephyr" detail={`${item.updated_at ? `Last used: ${when(item.updated_at)}. ` : ''}${savedAmount(item)}`}>
      <Button variant="secondary" small onClick={() => setReading(item)}>Open</Button>
      <IconButton icon="trash" label="Delete this conversation" onClick={() => { remove.reset(); setDeleting(item) }} />
    </ListRow>)}</ListGroup>}
    {history.hasNextPage && <Button variant="secondary" disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>{history.isFetchingNextPage ? 'Loading…' : 'Show older'}</Button>}

    <Sheet wide open={reading !== null} onOpenChange={() => setReading(null)} title="Private chat with Zephyr">{reading && <Transcript path={`/me/ai/history/${reading.channel_id}`} personLabel="You" reason={{ edit: 'Personal dashboard edit', redact: 'Personal dashboard redaction' }}>{(detail, reload) => <>
      <div className="actions"><Button variant="secondary" small icon="download" onClick={() => downloadText(`dm-${detail.channel_id}-${new Date().toISOString().slice(0, 10)}.md`, buildTranscriptMarkdown(detail))}>Download a copy</Button><Button variant="secondary" small icon="trash" className="destructive" onClick={() => { remove.reset(); setDeleting(reading) }}>Delete conversation</Button></div>
      <Summary channelId={detail.channel_id} summary={detail.rolling_summary} onSaved={() => { reload(); client.invalidateQueries({ queryKey: ['dm-history'] }) }} />
    </>}</Transcript>}</Sheet>
    <ConfirmSheet open={deleting !== null} onOpenChange={() => setDeleting(null)} title="Delete this conversation?" description="Zephyr forgets it, and it can’t be brought back. Download a copy first if you want to keep it." confirmLabel="Delete conversation" pendingLabel="Deleting…" pending={remove.isPending} error={remove.error} onConfirm={() => { if (deleting) remove.mutate(deleting) }} />
  </main>
}

function Summary({ channelId, summary, onSaved }: { channelId: string; summary: string | null; onSaved(): void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: (text: string) => api(`/me/ai/history/${channelId}/summary`, { method: 'PUT', body: { summary: text } }),
    onSuccess: () => { setDraft(null); toast('Summary saved', { tone: 'good' }); onSaved() },
  })
  const length = draft?.trim().length ?? 0
  const left = MAX_SUMMARY_CHARS - length
  return <section aria-label="Summary"><h3>Summary</h3>
    <p className="muted">Zephyr shortens older messages into this and reads it before it answers you.</p>
    {draft === null
      ? <><p className="message-text">{summary || 'No summary yet.'}</p><Button variant="text" small onClick={() => setDraft(summary ?? '')}>Edit summary</Button></>
      : <div className="stack">
        <Field label="Summary text" hint={left >= 0 ? `${left.toLocaleString()} characters left.${length ? '' : ' Saving it empty clears the summary.'}` : undefined} error={left < 0 ? `${(-left).toLocaleString()} characters too long.` : undefined}>{props => <textarea {...props} className="input" rows={8} value={draft} onChange={event => setDraft(event.target.value)} />}</Field>
        {save.error && <ErrorNote error={save.error} title="The summary wasn’t saved" />}
        <div className="actions"><Button small disabled={left < 0 || save.isPending} onClick={() => save.mutate(draft)}>{save.isPending ? 'Saving…' : 'Save summary'}</Button><Button small variant="secondary" onClick={() => { setDraft(null); save.reset() }}>Cancel</Button></div>
      </div>}
  </section>
}
