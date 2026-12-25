import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { arrayMove } from '@dnd-kit/sortable'
import { api } from '../lib/api'
import { haptic } from '../lib/haptics'
import { formatDuration, usePlaylist, usePlaylists } from '../lib/player'
import { longDuration, songCount } from '../lib/reorder'
import { toast } from '../lib/toast'
import type { PlaylistSummary, PlaylistTrack } from '../types/api'
import { ConfirmSheet } from './ConfirmSheet'
import { ErrorNote } from './ErrorNote'
import { Reorderable } from './Reorderable'
import { Button, EmptyState, Field, IconButton, ListGroup, ListRow, SectionHead, Sheet, Skeleton, Toggle } from './ui'

function PlaylistEditor({ playlistId, onClose }: { playlistId: number; onClose(): void }) {
  const client = useQueryClient()
  const playlist = usePlaylist(playlistId)
  const [tracks, setTracks] = useState<PlaylistTrack[] | null>(null)
  const [isPublic, setIsPublic] = useState(false)

  // Editing is local until saved, so a drag is not undone by a refetch mid-gesture.
  useEffect(() => { setTracks(playlist.data ? playlist.data.tracks : null); setIsPublic(!!playlist.data?.is_public) }, [playlist.data])

  const save = useMutation({
    mutationFn: (next: PlaylistTrack[]) => api(`/playlists/${playlistId}`, { method: 'PATCH', body: { tracks: next, is_public: isPublic } }),
    onSuccess: () => { client.invalidateQueries({ queryKey: ['playlist', playlistId] }); client.invalidateQueries({ queryKey: ['playlists'] }); toast('Playlist saved', { tone: 'good' }); onClose() },
  })

  // The error first: on a failed load tracks stays null, so checking it second
  // showed a skeleton forever with no way to retry.
  if (playlist.error) return <ErrorNote error={playlist.error} onRetry={() => playlist.refetch()} />
  if (playlist.isPending || tracks === null) return <Skeleton />

  const dirty = JSON.stringify(tracks) !== JSON.stringify(playlist.data.tracks) || isPublic !== playlist.data.is_public
  return <>
    <ListGroup><ListRow label="Share with this server" detail="People who manage this server can see it and add it to the queue"><Toggle label="Share with this server" checked={isPublic} onChange={setIsPublic} /></ListRow></ListGroup>
    {tracks.length === 0
      ? <p>No songs left. Saving now keeps the playlist, but empty.</p>
      : <Reorderable items={tracks} label="Songs in this playlist" onMove={(from, to) => { haptic(8); setTracks(arrayMove(tracks, from, to)) }}
        detail={track => track.url ? formatDuration(track.duration_s) : 'Found when it plays'}
        actions={(track, index) => <IconButton icon="close" label={`Remove ${track.title}`} onClick={() => setTracks(tracks.filter((_, position) => position !== index))} />} />}
    {save.error && <ErrorNote error={save.error} title="The playlist wasn’t saved" />}
    <div className="sheet-actions">
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(tracks)}>{save.isPending ? 'Saving…' : 'Save playlist'}</Button>
    </div>
  </>
}

function ImportForm({ guildId, onDone }: { guildId: string; onDone(): void }) {
  const client = useQueryClient()
  const [url, setUrl] = useState('')
  const importer = useMutation({
    mutationFn: () => api('/playlists/import/spotify', { method: 'POST', body: { url, guild_id: guildId } }),
    onSuccess: () => { client.invalidateQueries({ queryKey: ['playlists'] }); toast('Playlist imported', { tone: 'good' }); onDone() },
  })
  const submit = (event: FormEvent) => { event.preventDefault(); if (url.trim()) importer.mutate() }
  return <form className="stack" onSubmit={submit}>
    <Field label="Playlist link" hint="Song titles are copied. Zephyr finds each song the first time it plays.">{props => <input {...props} className="input" inputMode="url" value={url} placeholder="https://open.spotify.com/playlist/…" onChange={event => setUrl(event.target.value)} />}</Field>
    {importer.error && <ErrorNote error={importer.error} title="Nothing was imported" />}
    <div className="sheet-actions">
      <Button variant="secondary" onClick={onDone}>Cancel</Button>
      <Button type="submit" disabled={!url.trim() || importer.isPending}>{importer.isPending ? 'Importing…' : 'Import playlist'}</Button>
    </div>
  </form>
}

export function PlaylistPanel({ guildId }: { guildId: string }) {
  const client = useQueryClient()
  const playlists = usePlaylists(guildId)
  const [editing, setEditing] = useState<PlaylistSummary | null>(null)
  const [importing, setImporting] = useState(false)
  const [deleting, setDeleting] = useState<PlaylistSummary | null>(null)

  const load = useMutation({
    mutationFn: (playlist: PlaylistSummary) => api(`/playlists/${playlist.id}/load`, { method: 'POST', body: { guild_id: guildId } }),
    onSuccess: (_result, playlist) => toast(`Added “${playlist.name}” to the queue`, { tone: 'good' }),
    onError: error => toast(error.message, { tone: 'error' }),
    onSettled: () => client.invalidateQueries({ queryKey: ['player', guildId] }),
  })
  const remove = useMutation({
    mutationFn: (playlist: PlaylistSummary) => api(`/playlists/${playlist.id}`, { method: 'DELETE' }),
    onSuccess: (_result, playlist) => { client.invalidateQueries({ queryKey: ['playlists'] }); toast(`Deleted “${playlist.name}”`); setDeleting(null) },
  })
  const list = playlists.data?.playlists

  return <section aria-labelledby="playlists">
    <SectionHead id="playlists" title="Playlists"><Button variant="secondary" small onClick={() => setImporting(true)}>Import from Spotify</Button></SectionHead>
    {playlists.isPending && <Skeleton shape="text" />}
    {playlists.error && !list && <ErrorNote error={playlists.error} onRetry={() => playlists.refetch()} />}
    {list?.length === 0 && <EmptyState icon="note" title="No playlists yet">Type /save in Discord to keep the current queue, or import one from Spotify.</EmptyState>}
    {list && list.length > 0 && <ListGroup>{list.map(playlist => <ListRow key={playlist.id} label={playlist.name} detail={`${songCount(playlist.track_count)}${playlist.duration_s ? `, ${longDuration(playlist.duration_s)}` : ''}${playlist.mine ? '' : '. Shared by someone else'}`}>
      <Button variant="secondary" small aria-label={`Add ${playlist.name} to the queue`} disabled={load.isPending} onClick={() => { haptic(8); load.mutate(playlist) }}>Add to queue</Button>
      {playlist.mine && <Button variant="text" small aria-label={`Edit ${playlist.name}`} onClick={() => setEditing(playlist)}>Edit</Button>}
      {playlist.mine && <IconButton icon="trash" label={`Delete ${playlist.name}`} onClick={() => { remove.reset(); setDeleting(playlist) }} />}
    </ListRow>)}</ListGroup>}

    <Sheet wide open={editing !== null} onOpenChange={() => setEditing(null)} title={editing?.name ?? ''}>{editing && <PlaylistEditor playlistId={editing.id} onClose={() => setEditing(null)} />}</Sheet>
    <Sheet open={importing} onOpenChange={setImporting} title="Import from Spotify"><ImportForm guildId={guildId} onDone={() => setImporting(false)} /></Sheet>
    <ConfirmSheet open={deleting !== null} onOpenChange={() => setDeleting(null)} title={`Delete “${deleting?.name ?? ''}”?`} description="The playlist and its list of songs are removed for good." confirmLabel="Delete playlist" pendingLabel="Deleting…" pending={remove.isPending} error={remove.error} onConfirm={() => { if (deleting) remove.mutate(deleting) }} />
  </section>
}
