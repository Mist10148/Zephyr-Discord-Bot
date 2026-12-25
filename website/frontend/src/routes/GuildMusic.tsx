import { useEffect, useRef, useState, type FormEvent } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { ErrorNote } from '../components/ErrorNote'
import { Icon } from '../components/icons'
import { PlaylistPanel } from '../components/PlaylistPanel'
import { Reorderable } from '../components/Reorderable'
import { Button, EmptyState, Field, IconButton, ListGroup, ListRow, SectionHead, SegmentedControl, Skeleton, Slab, Slider, Toggle } from '../components/ui'
import { useGuildId } from '../lib/guild'
import { haptic } from '../lib/haptics'
import { formatDuration, useElapsed, usePlayer, usePlayerAction } from '../lib/player'
import { longDuration, songCount } from '../lib/reorder'
import { dismissToast, toast } from '../lib/toast'
import type { Effects, Player, PlayerTrack } from '../types/api'

const LOOP_LABELS = { off: 'Off', track: 'Song', queue: 'Queue' }
const EFFECTS: [keyof Omit<Effects, 'bass_boost' | 'pitch'>, string][] = [['nightcore', 'Nightcore'], ['vaporwave', 'Vaporwave'], ['slowed', 'Slowed'], ['reverb', 'Reverb'], ['slownrev', 'Slowed + reverb'], ['sixteen_d', '16D audio']]
// The bot accepts more, but past 200% is clipping, and 200 is what the server
// settings page allows for the default volume.
const MAX_VOLUME = 200

// Which track a queue edit means. The bot checks it against its own queue, so a
// row that moved since the last poll is not edited by position alone.
function expectOf(track: PlayerTrack) { return { url: track.url, title: track.title } }
function sameTrack(a: PlayerTrack | undefined, b: PlayerTrack) { return a?.title === b.title && a.url === b.url }

type Send = (action: string, args?: Record<string, unknown>) => Promise<boolean>

/** Send an action and say so when it fails. Resolves to whether it worked. */
function useSend(guildId: string): Send {
  const act = usePlayerAction(guildId)
  // mutateAsync, not mutate: per-call callbacks passed to mutate() only fire for
  // the most recent call, so a draft or an optimistic edit could outlive a
  // failed request whenever another button was pressed before it settled.
  return async (action, args) => {
    try { await act.mutateAsync({ action, args }); return true } catch (error) { toast(error instanceof Error ? error.message : 'That didn’t work. Try again.', { tone: 'error' }); return false }
  }
}

export function GuildMusic() {
  const guildId = useGuildId()
  const player = usePlayer(guildId)
  const send = useSend(guildId)
  if (!player.data) return <main className="page"><h1 className="sr-only">Music</h1>{player.isPending ? <Skeleton shape="slab" label="Loading the player" /> : <ErrorNote error={player.error} title="The player didn’t load" onRetry={() => player.refetch()} />}</main>
  const data = player.data
  return <main className="page">
    <h1 className="sr-only">Music</h1>
    <Stage data={data} fetchedAt={player.dataUpdatedAt} send={send} />
    <div className="music-body">
      <div className="stack-lg"><AddSong send={send} /><Queue data={data} send={send} /></div>
      <div className="stack-lg">{data.live && <Sound data={data} send={send} />}<PlaylistPanel guildId={guildId} /></div>
    </div>
  </main>
}

/* ---- What's playing ----------------------------------------------------------- */

function Stage({ data, fetchedAt, send }: { data: Player; fetchedAt: number; send: Send }) {
  const elapsed = useElapsed(data, fetchedAt)
  const [seek, setSeek] = useState<number | null>(null)
  const { track } = data
  const paused = !!data.paused
  const duration = data.duration_s ?? 0
  const at = seek ?? elapsed
  const run = (action: string, args?: Record<string, unknown>) => { haptic(action === 'stop' ? 15 : 8); return send(action, args) }

  return <Slab className="stage" label="Player">
    <p className="sr-only" role="status">{track ? `${paused ? 'Paused' : 'Playing'}: ${track.title}` : 'Nothing is playing'}</p>
    {track ? <>
      {track.thumbnail ? <img className="art" src={track.thumbnail} alt="" referrerPolicy="no-referrer" /> : <span className="art" aria-hidden><Icon name="note" size={48} /></span>}
      <div className="stage-title"><p>{paused ? 'Paused' : 'Playing'}{data.voice_channel_name && ` in ${data.voice_channel_name}`}</p><h2>{track.title}</h2><p>{track.uploader}</p></div>
      <div className="stage-seek">
        <Slider label="Position in the song" value={Math.round(at)} max={Math.max(1, Math.round(duration))} disabled={duration <= 0} format={value => `${formatDuration(value)} of ${formatDuration(duration)}`} onChange={setSeek}
          onCommit={() => { if (seek !== null) run('seek', { position: seek }).finally(() => setSeek(null)) }} />
        <p className="times"><span>{formatDuration(at)}</span><span>{duration > 0 ? formatDuration(duration) : 'Live'}</span></p>
      </div>
    </> : <div className="stage-title"><h2>Nothing is playing</h2><p>{data.live && data.voice_channel_name ? `Zephyr is waiting in ${data.voice_channel_name}. Add a song below.` : 'Join a voice channel in Discord, then add a song below. Zephyr joins you there.'}</p></div>}
    {data.live && <div className="stage-controls">
      {track && <><IconButton icon="shuffle" label="Shuffle the queue" onClick={async () => { if (await run('shuffle')) toast('Queue shuffled') }} />
        <IconButton icon={paused ? 'play' : 'pause'} variant="primary" className="play" label={paused ? 'Play' : 'Pause'} onClick={() => run(paused ? 'resume' : 'pause')} />
        <IconButton icon="skip" label="Skip to the next song" onClick={() => run('skip')} /></>}
      <IconButton icon="stop" label="Stop and clear the queue" onClick={() => run('stop')} />
    </div>}
  </Slab>
}

/* ---- Queue -------------------------------------------------------------------- */

function AddSong({ send }: { send: Send }) {
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const add = async (mode: 'queue' | 'next') => {
    if (!query.trim() || busy) return
    setBusy(true)
    if (await send('play', { query, mode })) { setQuery(''); toast(mode === 'next' ? 'Playing next' : 'Added to the queue', { tone: 'good' }) }
    setBusy(false)
  }
  const submit = (event: FormEvent) => { event.preventDefault(); void add('queue') }
  return <form className="add-song" onSubmit={submit}>
    <Field label="Add a song" hint="A song name, or a YouTube or Spotify link. You need to be in a voice channel.">{props => <input {...props} className="input" value={query} maxLength={500} autoComplete="off" placeholder="Search or paste a link" onChange={event => setQuery(event.target.value)} />}</Field>
    <div className="actions"><Button type="submit" disabled={!query.trim() || busy}>{busy ? 'Adding…' : 'Add to queue'}</Button><Button variant="secondary" disabled={!query.trim() || busy} onClick={() => add('next')}>Play next</Button></div>
  </form>
}

function Queue({ data, send }: { data: Player; send: Send }) {
  const serverQueue = data.queue
  const [queue, setQueue] = useState(serverQueue)
  const [clearing, setClearing] = useState(false)
  const pending = useRef<{ track: PlayerTrack; index: number; toastId: number } | null>(null)
  const latest = useRef(serverQueue)
  const section = useRef<HTMLElement>(null)

  // A removal waiting out its undo window stays hidden even when a poll brings
  // the bot's queue (which still has it) back in.
  useEffect(() => {
    latest.current = serverQueue
    const hidden = pending.current
    setQueue(serverQueue.filter((track, index) => !(hidden && index === hidden.index && sameTrack(track, hidden.track))))
  }, [serverQueue])

  const resync = () => setQueue(latest.current)
  const edit = async (action: string, args: Record<string, unknown>) => { if (!await send(action, args)) resync() }
  // Closing the toast is what sends the removal, so Undo works for exactly as long
  // as it is on screen. Indices below are positions in the visible queue: sending
  // a waiting removal first keeps the bot's queue the one being looked at.
  const flush = () => { if (pending.current) dismissToast(pending.current.toastId) }
  useEffect(() => flush, [])

  const move = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return
    flush()
    const track = queue[from]
    setQueue(arrayMove(queue, from, to))
    haptic(8)
    void edit('move', { from, to, expect: expectOf(track) })
  }
  const remove = (index: number) => {
    flush()
    const track = queue[index]
    haptic(8)
    setQueue(queue.filter((_, position) => position !== index))
    section.current?.focus()
    const toastId = toast(`Removed ${track.title}`, {
      action: { label: 'Undo', onClick: () => { pending.current = null; resync() } },
      onExpire: () => { pending.current = null; void edit('remove', { index, expect: expectOf(track) }) },
    })
    pending.current = { track, index, toastId }
  }

  const total = queue.reduce((sum, track) => sum + track.duration_s, 0)
  return <section ref={section} tabIndex={-1} aria-labelledby="queue">
    <SectionHead id="queue" title="Up next" count={queue.length ? `${songCount(queue.length)}, ${longDuration(total)}` : undefined}>{queue.length > 0 && <Button variant="text" small onClick={() => setClearing(true)}>Clear queue</Button>}</SectionHead>
    {queue.length === 0
      ? <EmptyState icon="note" title="The queue is empty">Songs you add show up here in the order they’ll play.</EmptyState>
      : <Reorderable items={queue} label="Up next" onMove={move} detail={track => `${track.uploader}, ${formatDuration(track.duration_s)}`}
        actions={(track, index) => <>{index > 0 && <IconButton icon="play-next" label={`Play ${track.title} next`} onClick={() => move(index, 0)} />}<IconButton icon="close" label={`Remove ${track.title}`} onClick={() => remove(index)} /></>} />}
    <ConfirmSheet open={clearing} onOpenChange={setClearing} title="Clear the queue?" description={`${songCount(queue.length)} will be removed. The song playing now keeps going.`} confirmLabel="Clear queue" onConfirm={() => { flush(); setClearing(false); haptic(15); void send('clear') }} />
  </section>
}

/* ---- Sound -------------------------------------------------------------------- */

/** Keeps a draft while the thumb moves and sends one request on release. Sending
 *  per step flooded the bridge and could exhaust the player's rate limit. */
function Dial({ label, value, format, onSend, ...range }: { label: string; value: number; format(value: number): string; onSend(value: number): Promise<unknown>; min?: number; max: number; step?: number }) {
  const [draft, setDraft] = useState<number | null>(null)
  const shown = draft ?? value
  return <li className="dial"><span className="row-label">{label}</span><output className="tnum">{format(shown)}</output><Slider {...range} label={label} value={shown} format={format} onChange={setDraft} onCommit={() => { if (draft !== null) onSend(draft).finally(() => setDraft(null)) }} /></li>
}

function Sound({ data, send }: { data: Player; send: Send }) {
  const effects = data.effects
  const on = EFFECTS.filter(([key]) => effects?.[key]).length + Number(!!effects?.bass_boost) + Number((effects?.pitch ?? 1) !== 1)
  return <section className="surface" aria-labelledby="sound">
    <h2 id="sound">Sound</h2>
    <ListGroup>
      <Dial label="Volume" value={Math.min(data.volume ?? 50, MAX_VOLUME)} max={MAX_VOLUME} format={value => `${value}%`} onSend={volume => send('volume', { volume })} />
      <ListRow label="Repeat"><SegmentedControl label="Repeat" values={['off', 'track', 'queue']} labels={LOOP_LABELS} value={data.loop ?? 'off'} onChange={mode => { haptic(8); void send('loop', { mode }) }} /></ListRow>
      <ListRow label="Keep playing" detail="Adds similar songs when the queue runs out"><Toggle label="Keep playing" checked={!!data.autoplay} onChange={enabled => { haptic(8); void send('autoplay', { enabled }) }} /></ListRow>
    </ListGroup>
    <details className="more"><summary>Sound effects{on > 0 && ` (${on} on)`}</summary>
      <ListGroup>
        <Dial label="Bass boost" value={effects?.bass_boost ?? 0} min={-20} max={20} format={value => `${value > 0 ? '+' : ''}${value} dB`} onSend={bass_boost => send('effects', { bass_boost })} />
        <Dial label="Pitch" value={effects?.pitch ?? 1} min={.5} max={2} step={.1} format={value => `${value.toFixed(1)}×`} onSend={pitch => send('effects', { pitch })} />
        {EFFECTS.map(([key, label]) => <ListRow key={key} label={label}><Toggle label={label} checked={!!effects?.[key]} onChange={value => { haptic(8); void send('effects', { [key]: value }) }} /></ListRow>)}
      </ListGroup>
      <Button variant="secondary" small disabled={on === 0} onClick={() => send('effects', { reset: true })}>Turn all effects off</Button>
    </details>
  </section>
}
