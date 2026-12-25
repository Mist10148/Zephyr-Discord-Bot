import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ErrorNote } from '../components/ErrorNote'
import { Button, Field, ListGroup, ListRow, Notice, PageHeader, SectionHead, Skeleton, Slider } from '../components/ui'
import { api, ApiError } from '../lib/api'
import { languageName, useGuildId } from '../lib/guild'
import { haptic } from '../lib/haptics'
import { useGuildMeta } from '../lib/player'
import { timeZones } from '../lib/time'
import { toast } from '../lib/toast'
import type { GuildSettings as Settings } from '../types/api'

type Draft = Pick<Settings, 'prefix' | 'locale' | 'timezone' | 'default_volume' | 'dj_role_id' | 'music_channel_ids'>

// The range the API accepts, the same as the player's.
const MAX_VOLUME = 200
// What each field needs, said beside the field the API refused.
const RULES: Record<string, string> = {
  prefix: 'Use 1 to 5 characters.', locale: 'Use a language code, like en or fil.', timezone: 'Pick a time zone from the list, like Asia/Manila.',
}

function draftOf({ prefix, locale, timezone, default_volume, dj_role_id, music_channel_ids }: Settings): Draft { return { prefix, locale, timezone, default_volume, dj_role_id, music_channel_ids } }

// Only what changed is sent. A PATCH of every field would rewrite values the user
// never touched, and would make two people editing different settings overwrite
// each other for no reason.
function changed(draft: Draft, original: Draft): Partial<Draft> {
  return Object.fromEntries(Object.entries(draft).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(original[key as keyof Draft])))
}

export function GuildSettings() {
  const guildId = useGuildId()
  const settings = useQuery({ queryKey: ['guild-settings', guildId], queryFn: () => api<Settings>(`/guilds/${guildId}/settings`) })
  return <main className="page narrow">
    <PageHeader title="Settings" subtitle="How Zephyr behaves in this server." />
    {settings.isPending && <Skeleton shape="form" />}
    {settings.error && !settings.data && <ErrorNote error={settings.error} title="The settings didn’t load" onRetry={() => settings.refetch()} />}
    {settings.data && <Form guildId={guildId} settings={settings.data} />}
  </main>
}

function Form({ guildId, settings }: { guildId: string; settings: Settings }) {
  const client = useQueryClient()
  // The bot has to be reachable to name a channel or a role. When it is not, the
  // role degrades to a plain id field rather than the page failing.
  const meta = useGuildMeta(guildId)
  const original = draftOf(settings)
  const [draft, setDraft] = useState(original)
  useEffect(() => setDraft(draftOf(settings)), [settings])

  const save = useMutation({
    mutationFn: (patch: Partial<Draft>) => api<Settings>(`/guilds/${guildId}/settings`, { method: 'PATCH', body: patch }),
    onSuccess: data => {
      client.setQueryData(['guild-settings', guildId], data)
      client.invalidateQueries({ queryKey: ['guild', guildId] })
      toast('Settings saved', { tone: 'good' })
    },
  })
  const patch = changed(draft, original)
  const count = Object.keys(patch).length
  useEffect(() => {
    if (!count) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [count])

  const refused = save.error instanceof ApiError && save.error.code === 'invalid_value' ? (save.error.detail as { field?: string } | null)?.field : undefined
  const errorFor = (field: keyof Draft) => refused === field ? RULES[field] : undefined
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => { if (refused === key) save.reset(); setDraft({ ...draft, [key]: value }) }
  const channels = draft.music_channel_ids

  return <form className="settings-form" onSubmit={event => { event.preventDefault(); if (count) { haptic(15); save.mutate(patch) } }}>
    {settings.defaults_applied && <Notice tone="info">Nobody has changed these yet, so they are Zephyr’s defaults.</Notice>}
    <section><SectionHead title="Music" /><div className="form-grid">
      <div className="field"><label>Starting volume <output className="tnum">{draft.default_volume}%</output></label><Slider label="Starting volume" value={draft.default_volume} max={MAX_VOLUME} format={value => `${value}%`} onChange={value => set('default_volume', value)} /></div>
      {meta.data
        ? <Field label="Who can control music" hint="People with this role, plus people who manage the server.">{props => <select {...props} className="input" value={draft.dj_role_id ?? ''} onChange={event => set('dj_role_id', event.target.value || null)}><option value="">Anyone in the voice channel</option>{meta.data.roles.map(role => <option key={role.id} value={role.id}>@{role.name}</option>)}</select>}</Field>
        : <Field label="Role that can control music" hint={meta.isLoading ? 'Loading the list of roles…' : 'Zephyr isn’t answering, so roles can’t be listed. You can paste a role ID, or leave this empty for anyone in the voice channel.'}>{props => <input {...props} className="input" inputMode="numeric" value={draft.dj_role_id ?? ''} onChange={event => set('dj_role_id', event.target.value || null)} />}</Field>}
    </div></section>
    <section><SectionHead title="Music channels" count={channels.length ? `${channels.length} chosen` : 'Any channel'} />
      <p className="muted">Choose where music commands work. With none chosen, they work everywhere.</p>
      {meta.data
        ? <ListGroup className="channels">{meta.data.channels.map(channel => <ListRow key={channel.id} label={`#${channel.name}`} detail={channel.can_send ? undefined : 'Zephyr can’t post here'} checked={channels.includes(channel.id)} onClick={() => set('music_channel_ids', channels.includes(channel.id) ? channels.filter(id => id !== channel.id) : [...channels, channel.id])} />)}</ListGroup>
        : <p>{meta.isLoading ? 'Loading channels…' : 'Zephyr isn’t answering, so channels can’t be listed. What you chose before still applies.'}</p>}
    </section>
    <section><SectionHead title="Saved for later" />
      {/* True of zephyr/client.py today: the bot only has slash commands, and reads
          none of these three. Move them up when it does. */}
      <p className="muted">Zephyr stores these, but the bot doesn’t use them yet. Its commands always start with /.</p>
      <div className="form-grid">
      <Field label="Prefix" hint="1 to 5 characters" error={errorFor('prefix')}>{props => <input {...props} className="input short" maxLength={5} autoComplete="off" value={draft.prefix} onChange={event => set('prefix', event.target.value)} />}</Field>
      <Field label="Language code" hint={draft.locale.length > 1 && languageName(draft.locale) !== draft.locale ? languageName(draft.locale) : 'Like en or fil'} error={errorFor('locale')}>{props => <input {...props} className="input short" maxLength={10} autoComplete="off" value={draft.locale} onChange={event => set('locale', event.target.value)} />}</Field>
      <Field label="Time zone" hint="Start typing a city, like Manila." error={errorFor('timezone')}>{props => <><input {...props} className="input" list="time-zones" autoComplete="off" value={draft.timezone} onChange={event => set('timezone', event.target.value)} /><datalist id="time-zones">{timeZones().map(zone => <option key={zone} value={zone} />)}</datalist></>}</Field>
    </div></section>
    {save.error && !(refused && RULES[refused]) && <ErrorNote error={save.error} title="Your changes weren’t saved" />}
    {/* Fixed in reach: on a form this long the buttons would otherwise be a hunt. */}
    {count > 0 && <div className="save-bar"><p role="status">{count === 1 ? '1 change' : `${count} changes`} not saved</p><Button variant="secondary" disabled={save.isPending} onClick={() => { setDraft(original); save.reset() }}>Discard</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save changes'}</Button></div>}
  </form>
}
