import { useDeferredValue, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { ErrorNote } from '../components/ErrorNote'
import { Icon } from '../components/icons'
import { Transcript } from '../components/Transcript'
import { Button, EmptyState, Field, IconButton, ListGroup, ListRow, PageHeader, SearchField, SectionHead, SegmentedControl, Sheet, Skeleton } from '../components/ui'
import { restingUntil, useAIUsage } from '../lib/ai'
import { savedAmount, useHistory } from '../lib/ai-history'
import { api } from '../lib/api'
import { nameOf, useGuildId } from '../lib/guild'
import { useGuildMeta } from '../lib/player'
import { toast } from '../lib/toast'
import type { AIHistoryConversation, AIHistoryDetail, Persona } from '../types/api'

// Keep in step with zephyr/db/ai.py.
const MAX_NAME = 64, MAX_PROMPT = 4000, MAX_LABEL = 40, MAX_NOTE = 2000

export function GuildAI() {
  const guildId = useGuildId()
  return <main className="page">
    <PageHeader title="AI" subtitle="Give Zephyr a personality here, and see what it remembers." />
    <Ready guildId={guildId} />
    <Personalities guildId={guildId} />
    <Memory guildId={guildId} />
  </main>
}

/** Can it answer now? The numbers behind that are for the whole bot, and the API
 *  gives no limits, so they are plain counts and never a gauge. */
function Ready({ guildId }: { guildId: string }) {
  const usage = useAIUsage(guildId, true)
  const resting = restingUntil(usage.data)
  if (usage.isPending) return <Skeleton shape="text" label="Checking if the AI is ready" />
  if (!usage.data) return <ErrorNote error={usage.error} title="Can’t tell if the AI is ready" onRetry={() => usage.refetch()} />
  const { model, rpm, tpm, rpd, totals } = usage.data
  return <section className="surface ai-status" aria-label="Status">
    <Icon name={resting ? 'pause' : 'check'} size={32} />
    <div>
      <h2>{resting ? `Resting until ${resting}` : 'Ready to answer'}</h2>
      <p>{resting ? 'Too many questions came in at once. Zephyr answers again after that.' : 'People can use /prompt in any channel Zephyr can see.'}</p>
      <details className="more"><summary>How much the whole bot uses the AI</summary><p className="muted">These count every server Zephyr is in, not just this one.</p><dl className="facts">
        <div><dt>Requests in the last minute</dt><dd>{rpm.toLocaleString()}</dd></div>
        <div><dt>Tokens in the last minute</dt><dd>{tpm.toLocaleString()}</dd></div>
        <div><dt>Requests today</dt><dd>{rpd.toLocaleString()}</dd></div>
        <div><dt>Answers so far</dt><dd>{totals.successful_requests.toLocaleString()}</dd></div>
        <div><dt>Tokens so far</dt><dd>{totals.total_tokens.toLocaleString()}</dd></div>
        <div><dt>Model</dt><dd>{model}</dd></div>
      </dl></details>
    </div>
  </section>
}

/* ---- Personalities -------------------------------------------------------------- */

function Personalities({ guildId }: { guildId: string }) {
  const client = useQueryClient()
  const [editing, setEditing] = useState<Persona | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Persona | null>(null)
  const personas = useQuery({ queryKey: ['ai-personas', guildId], queryFn: () => api<{ personas: Persona[] }>(`/guilds/${guildId}/ai/personas`) })
  const refresh = () => client.invalidateQueries({ queryKey: ['ai-personas', guildId] })
  const choose = useMutation({ mutationFn: (persona: Persona) => api<Persona>(`/guilds/${guildId}/ai/personas/${persona.id}/default`, { method: 'POST' }), onSuccess: (_result, persona) => { toast(`Zephyr now answers as “${persona.name}”`, { tone: 'good' }); refresh() }, onError: error => toast(error.message, { tone: 'error' }) })
  const remove = useMutation({ mutationFn: (persona: Persona) => api<void>(`/guilds/${guildId}/ai/personas/${persona.id}`, { method: 'DELETE' }), onSuccess: (_result, persona) => { setDeleting(null); toast(`Deleted “${persona.name}”`); refresh() } })
  const list = personas.data?.personas

  return <section aria-labelledby="personalities">
    <SectionHead id="personalities" title="Personalities"><Button variant="secondary" small icon="plus" onClick={() => setEditing('new')}>Add a personality</Button></SectionHead>
    {personas.isPending && <Skeleton shape="text" />}
    {personas.error && !list && <ErrorNote error={personas.error} onRetry={() => personas.refetch()} />}
    {list?.length === 0 && <EmptyState icon="chat" title="Zephyr answers in its own voice">Add a personality to change how it talks in this server.</EmptyState>}
    {list && list.length > 0 && <ListGroup>{list.map(persona => <ListRow key={persona.id} label={persona.name} detail={<span className="clamp">{persona.system_prompt}</span>}>
      {persona.is_default ? <span className="tag">In use</span> : <Button variant="secondary" small aria-label={`Use ${persona.name}`} disabled={choose.isPending} onClick={() => choose.mutate(persona)}>Use this</Button>}
      <Button variant="text" small aria-label={`Edit ${persona.name}`} onClick={() => setEditing(persona)}>Edit</Button>
      <IconButton icon="trash" label={`Delete ${persona.name}`} onClick={() => { remove.reset(); setDeleting(persona) }} />
    </ListRow>)}</ListGroup>}
    <Sheet open={editing !== null} onOpenChange={() => setEditing(null)} title={editing === 'new' ? 'Add a personality' : 'Edit personality'}>{editing && <PersonaForm guildId={guildId} persona={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); refresh() }} />}</Sheet>
    <ConfirmSheet open={deleting !== null} onOpenChange={() => setDeleting(null)} title={`Delete “${deleting?.name ?? ''}”?`} description={deleting?.is_default ? 'Zephyr goes back to its own voice in this server. This can’t be undone.' : 'This can’t be undone.'} confirmLabel="Delete personality" pendingLabel="Deleting…" pending={remove.isPending} error={remove.error} onConfirm={() => { if (deleting) remove.mutate(deleting) }} />
  </section>
}

function PersonaForm({ guildId, persona, onCancel, onDone }: { guildId: string; persona: Persona | null; onCancel(): void; onDone(): void }) {
  const [name, setName] = useState(persona?.name ?? '')
  const [prompt, setPrompt] = useState(persona?.system_prompt ?? '')
  const save = useMutation({
    mutationFn: () => persona
      ? api<Persona>(`/guilds/${guildId}/ai/personas/${persona.id}`, { method: 'PATCH', body: { name, system_prompt: prompt, is_default: persona.is_default } })
      : api<Persona>(`/guilds/${guildId}/ai/personas`, { method: 'POST', body: { name, system_prompt: prompt } }),
    onSuccess: () => { toast('Personality saved', { tone: 'good' }); onDone() },
  })
  const submit = (event: FormEvent) => { event.preventDefault(); if (name.trim() && prompt.trim()) save.mutate() }
  return <form className="stack" onSubmit={submit}>
    <Field label="Name">{props => <input {...props} className="input" value={name} maxLength={MAX_NAME} placeholder="Weather nerd" onChange={event => setName(event.target.value)} />}</Field>
    <Field label="How should Zephyr answer?" hint="Write it as instructions, the way you’d brief a person.">{props => <textarea {...props} className="input" rows={6} value={prompt} maxLength={MAX_PROMPT} placeholder="Answer in two sentences. Always mention the heat index." onChange={event => setPrompt(event.target.value)} />}</Field>
    {save.error && <ErrorNote error={save.error} title="The personality wasn’t saved" />}
    <div className="sheet-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={!name.trim() || !prompt.trim() || save.isPending}>{save.isPending ? 'Saving…' : 'Save personality'}</Button></div>
  </form>
}

/* ---- Memory ---------------------------------------------------------------------- */

const VIEWS = { active: 'Current', archived: 'Archived', all: 'All' }

function Memory({ guildId }: { guildId: string }) {
  const client = useQueryClient()
  const meta = useGuildMeta(guildId)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [view, setView] = useState('active')
  const [reading, setReading] = useState<AIHistoryConversation | null>(null)
  const [deleting, setDeleting] = useState<AIHistoryConversation | null>(null)
  const base = `/guilds/${guildId}/ai/history`
  const filters = useDeferredValue(`${search.trim()}\n${category.trim()}`).split('\n')
  const history = useHistory(['ai-history', guildId], base, { q: filters[0], category: filters[1], archived: view === 'all' ? '' : String(view === 'archived') })
  const refresh = () => client.invalidateQueries({ queryKey: ['ai-history', guildId] })
  const name = (item: AIHistoryConversation | null) => { const found = item && nameOf(meta.data?.channels, item.channel_id, ''); return found ? `#${found}` : 'Channel with no name available' }
  const archive = useMutation({ mutationFn: (item: AIHistoryConversation) => api(`${base}/${item.channel_id}`, { method: 'PATCH', body: { is_archived: !item.is_archived } }), onSuccess: (_result, item) => { toast(`${item.is_archived ? 'Restored' : 'Archived'} ${name(item)}`); refresh() }, onError: error => toast(error.message, { tone: 'error' }) })
  const remove = useMutation({ mutationFn: (item: AIHistoryConversation) => api<void>(`/guilds/${guildId}/ai/memory/${item.channel_id}`, { method: 'DELETE' }), onSuccess: () => { setDeleting(null); toast('Memory deleted'); refresh() } })
  const entries = history.data?.pages.flatMap(page => page.entries) ?? []
  const filtered = !!(search.trim() || category.trim() || view !== 'active')

  return <section className="stack" aria-labelledby="memory">
    <div><SectionHead id="memory" title="Memory" /><p className="muted">Zephyr keeps only the messages sent to it and its own replies, per channel. Older ones are shortened into a summary.</p></div>
    <div className="finder">
      <SearchField label="Search messages" value={search} onChange={setSearch} />
      <input className="input finder-sort" aria-label="Category" placeholder="Any category" value={category} onChange={event => setCategory(event.target.value)} />
      <SegmentedControl label="Show" values={Object.keys(VIEWS)} labels={VIEWS} value={view} onChange={setView} />
    </div>
    {history.isPending && <Skeleton />}
    {history.error && !history.data && <ErrorNote error={history.error} onRetry={() => history.refetch()} />}
    {history.data && entries.length === 0 && (filtered ? <EmptyState icon="search" title="No conversations match" action={<Button variant="secondary" small onClick={() => { setSearch(''); setCategory(''); setView('active') }}>Clear filters</Button>} /> : <EmptyState icon="chat" title="Nothing remembered yet">Memory starts when someone talks to Zephyr in a channel.</EmptyState>)}
    {entries.length > 0 && <ListGroup>{entries.map(item => <ListRow key={item.channel_id} label={name(item)} detail={`${savedAmount(item)}${item.category ? `. ${item.category}` : ''}`}>
      {item.is_archived && <span className="tag">Archived</span>}
      <Button variant="secondary" small aria-label={`Open ${name(item)}`} onClick={() => setReading(item)}>Open</Button>
      <Button variant="text" small aria-label={`${item.is_archived ? 'Restore' : 'Archive'} ${name(item)}`} disabled={archive.isPending} onClick={() => archive.mutate(item)}>{item.is_archived ? 'Restore' : 'Archive'}</Button>
      <IconButton icon="trash" label={`Delete the memory of ${name(item)}`} onClick={() => { remove.reset(); setDeleting(item) }} />
    </ListRow>)}</ListGroup>}
    {history.hasNextPage && <Button variant="secondary" disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>{history.isFetchingNextPage ? 'Loading…' : 'Show older'}</Button>}
    <Sheet wide open={reading !== null} onOpenChange={() => setReading(null)} title={name(reading)}>{reading && <Transcript path={`${base}/${reading.channel_id}`} personLabel="Member" reason={{ edit: 'Dashboard edit', redact: 'Dashboard redaction' }}>{(detail, reload) => <Notes path={`${base}/${reading.channel_id}`} detail={detail} reload={reload} />}</Transcript>}</Sheet>
    <ConfirmSheet open={deleting !== null} onOpenChange={() => setDeleting(null)} title={`Delete the memory of ${name(deleting)}?`} description="Zephyr forgets everything said to it there. This can’t be undone." confirmLabel="Delete memory" pendingLabel="Deleting…" pending={remove.isPending} error={remove.error} onConfirm={() => { if (deleting) remove.mutate(deleting) }} />
  </section>
}

function Notes({ path, detail, reload }: { path: string; detail: AIHistoryDetail; reload(): void }) {
  const [label, setLabel] = useState('')
  const [note, setNote] = useState('')
  const failed = (error: Error) => { toast(error.message, { tone: 'error' }) }
  const addLabel = useMutation({ mutationFn: () => api(`${path}/labels`, { method: 'POST', body: { label } }), onSuccess: () => { setLabel(''); reload() }, onError: failed })
  const addNote = useMutation({ mutationFn: () => api(`${path}/annotations`, { method: 'POST', body: { note } }), onSuccess: () => { setNote(''); reload() }, onError: failed })
  const removeNote = useMutation({ mutationFn: (id: number) => api(`${path}/annotations/${id}`, { method: 'DELETE' }), onSuccess: reload, onError: failed })
  return <>
    {detail.rolling_summary && <section aria-label="Summary"><h3>Summary</h3><p className="message-text">{detail.rolling_summary}</p></section>}
    <details className="more"><summary>Labels and private notes{detail.labels.length + detail.annotations.length > 0 && ` (${detail.labels.length + detail.annotations.length})`}</summary><div className="stack">
      {detail.labels.length > 0 && <div className="actions">{detail.labels.map(item => <span className="tag" key={item.id}>{item.label}</span>)}</div>}
      <form className="with-button" onSubmit={event => { event.preventDefault(); if (label.trim()) addLabel.mutate() }}><Field label="New label">{props => <input {...props} className="input" maxLength={MAX_LABEL} value={label} onChange={event => setLabel(event.target.value)} />}</Field><Button type="submit" variant="secondary" disabled={!label.trim() || addLabel.isPending}>Add label</Button></form>
      {detail.annotations.length > 0 && <ListGroup label="Private notes">{detail.annotations.map(item => <ListRow key={item.id} label={item.note}><IconButton icon="close" label="Remove this note" onClick={() => removeNote.mutate(item.id)} /></ListRow>)}</ListGroup>}
      <form className="stack" onSubmit={event => { event.preventDefault(); if (note.trim()) addNote.mutate() }}><Field label="New note" hint="Only people who manage this server can see notes.">{props => <textarea {...props} className="input" rows={2} maxLength={MAX_NOTE} value={note} onChange={event => setNote(event.target.value)} />}</Field><Button type="submit" variant="secondary" small className="fit" disabled={!note.trim() || addNote.isPending}>Add note</Button></form>
    </div></details>
  </>
}
