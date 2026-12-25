import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { ErrorNote } from '../components/ErrorNote'
import { Button, EmptyState, Field, IconButton, ListGroup, ListRow, PageHeader, SegmentedControl, Sheet, Skeleton, Toggle } from '../components/ui'
import { api } from '../lib/api'
import { channelName, useGuildId } from '../lib/guild'
import { haptic } from '../lib/haptics'
import { useGuildMeta } from '../lib/player'
import type { Units } from '../lib/preferences'
import { useTheme } from '../lib/theme-context'
import { timeZones, when } from '../lib/time'
import { toast } from '../lib/toast'
import type { SubKind, SubPreview, WeatherSub, WeatherSubList } from '../types/api'

const KINDS: Record<SubKind, { label: string; help: string }> = {
  daily: { label: 'Daily forecast', help: 'Posted once a day, at a time you pick.' },
  severe: { label: 'Severe weather', help: 'Posted only when strong wind, rain, heat or a storm is coming.' },
  class_suspension: { label: 'Class suspension', help: 'Posted when heat or cold may suspend classes. It’s Zephyr’s estimate, not an official order.' },
}
const kindLabel = (sub: WeatherSub) => KINDS[sub.kind]?.label ?? sub.kind_label

/** "06:00" on the wall there, whatever clock the reader uses. */
function clock(time: string) { const [hour, minute] = time.split(':').map(Number); return new Date(2000, 0, 1, hour, minute).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) }

export function GuildWeatherAlerts() {
  const guildId = useGuildId()
  const client = useQueryClient()
  const meta = useGuildMeta(guildId)
  const key = ['weather-subs', guildId]
  const subs = useQuery({ queryKey: key, queryFn: () => api<WeatherSubList>(`/guilds/${guildId}/weather-subs`) })
  const [creating, setCreating] = useState(false)
  const [previewing, setPreviewing] = useState<WeatherSub | null>(null)
  const [deleting, setDeleting] = useState<WeatherSub | null>(null)

  const toggle = useMutation({
    mutationFn: ({ sub, enabled }: { sub: WeatherSub; enabled: boolean }) => api(`/guilds/${guildId}/weather-subs/${sub.id}`, { method: 'PATCH', body: { enabled } }),
    onMutate: async ({ sub, enabled }) => {
      await client.cancelQueries({ queryKey: key })
      const previous = client.getQueryData<WeatherSubList>(key)
      if (previous) client.setQueryData<WeatherSubList>(key, { ...previous, subscriptions: previous.subscriptions.map(item => item.id === sub.id ? { ...item, enabled } : item) })
      return { previous }
    },
    onSuccess: (_result, { sub, enabled }) => toast(`${kindLabel(sub)} for ${sub.location} ${enabled ? 'is on' : 'is paused. Its settings are kept'}`),
    onError: (error, _values, context) => { if (context?.previous) client.setQueryData(key, context.previous); toast(error.message, { tone: 'error' }) },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  })
  const remove = useMutation({
    mutationFn: (sub: WeatherSub) => api(`/guilds/${guildId}/weather-subs/${sub.id}`, { method: 'DELETE' }),
    onSuccess: () => { setDeleting(null); toast('Alert deleted'); client.invalidateQueries({ queryKey: key }) },
  })
  const list = subs.data?.subscriptions
  const add = <Button icon="plus" onClick={() => setCreating(true)}>Add an alert</Button>

  return <main className="page">
    <PageHeader title="Weather alerts" subtitle="Forecasts and warnings Zephyr posts to your channels.">{!!list?.length && add}</PageHeader>
    {subs.isPending && <Skeleton />}
    {subs.error && !list && <ErrorNote error={subs.error} onRetry={() => subs.refetch()} />}
    {list?.length === 0 && <EmptyState icon="bell" title="No alerts yet" action={add}>Get the forecast every morning, or hear only when storms, heavy rain or heat are coming.</EmptyState>}
    {list && list.length > 0 && <ListGroup>{list.map(sub => <ListRow key={sub.id} label={`${kindLabel(sub)} for ${sub.location}`} detail={<>
      {sub.schedule_local_time ? `Every day at ${clock(sub.schedule_local_time)}, ` : 'When needed, '}in {channelName(meta.data?.channels, sub.channel_id)}. {sub.tz.replace(/_/g, ' ')} time, {sub.units === 'metric' ? '°C' : '°F'}.{sub.last_run_at && ` Last posted: ${when(sub.last_run_at)}.`}</>}>
      <span className="alert-state">{sub.enabled ? 'On' : 'Paused'}</span>
      <Toggle label={`${kindLabel(sub)} for ${sub.location}`} checked={sub.enabled} onChange={enabled => { haptic(15); toggle.mutate({ sub, enabled }) }} />
      <Button variant="secondary" small aria-label={`Preview ${kindLabel(sub)} for ${sub.location}`} onClick={() => setPreviewing(sub)}>Preview</Button>
      <IconButton icon="trash" label={`Delete ${kindLabel(sub)} for ${sub.location}`} onClick={() => { remove.reset(); setDeleting(sub) }} />
    </ListRow>)}</ListGroup>}

    <Sheet open={creating} onOpenChange={setCreating} title="Add an alert">{subs.data && <CreateForm guildId={guildId} kinds={subs.data.kinds} onCancel={() => setCreating(false)} onDone={() => { setCreating(false); client.invalidateQueries({ queryKey: key }) }} />}</Sheet>
    <Sheet open={previewing !== null} onOpenChange={() => setPreviewing(null)} title="What Zephyr would post now">{previewing && <Preview guildId={guildId} sub={previewing} />}</Sheet>
    <ConfirmSheet open={deleting !== null} onOpenChange={() => setDeleting(null)} title="Delete this alert?" description={deleting ? `Zephyr stops posting the ${kindLabel(deleting).toLowerCase()} alert for ${deleting.location}. To stop it for a while, switch it off instead.` : ''} confirmLabel="Delete alert" pendingLabel="Deleting…" pending={remove.isPending} error={remove.error} onConfirm={() => { if (deleting) remove.mutate(deleting) }} />
  </main>
}

function Preview({ guildId, sub }: { guildId: string; sub: WeatherSub }) {
  const preview = useQuery({ queryKey: ['weather-sub-preview', sub.id], queryFn: () => api<SubPreview>(`/guilds/${guildId}/weather-subs/${sub.id}/preview`) })
  if (preview.isPending) return <Skeleton shape="text" label="Making the preview" />
  if (!preview.data) return <ErrorNote error={preview.error} onRetry={() => preview.refetch()} />
  const { alert, duplicate } = preview.data
  if (!alert) return <p>Nothing. There’s no weather worth a warning in {sub.location} right now, so Zephyr stays quiet.</p>
  return <>
    <article className="post"><h3>{alert.title}</h3><p>{alert.summary}</p>{alert.fields.length > 0 && <dl className="facts">{alert.fields.map(field => <div key={field.name}><dt>{field.name}</dt><dd>{field.value}</dd></div>)}</dl>}</article>
    {/* The preview has something to say and the channel will still see nothing. */}
    {duplicate && <p className="muted">Zephyr already posted this. It posts again when the forecast changes.</p>}
  </>
}

function CreateForm({ guildId, kinds, onCancel, onDone }: { guildId: string; kinds: SubKind[]; onCancel(): void; onDone(): void }) {
  const meta = useGuildMeta(guildId)
  const { preferences } = useTheme()
  const [kind, setKind] = useState<SubKind>('daily')
  const [location, setLocation] = useState('')
  const [channelId, setChannelId] = useState('')
  const [at, setAt] = useState('06:00')
  const [tz, setTz] = useState('')
  const [units, setUnits] = useState<Units>(preferences.units)
  const create = useMutation({
    mutationFn: () => api<WeatherSub>(`/guilds/${guildId}/weather-subs`, {
      method: 'POST',
      // A daily forecast needs a time and the others must not carry one; the API
      // refuses both mistakes, so the form does not make them.
      body: { kind, location, channel_id: channelId, ...(kind === 'daily' ? { schedule_local_time: at } : {}), ...(tz ? { tz } : {}), units },
    }),
    onSuccess: () => { toast('Alert added', { tone: 'good' }); onDone() },
  })
  const ready = !!location.trim() && !!channelId.trim() && (kind !== 'daily' || !!at)
  const submit = (event: FormEvent) => { event.preventDefault(); if (ready) { haptic(15); create.mutate() } }

  return <form className="stack" onSubmit={submit}>
    <fieldset className="choices"><legend>What to post</legend>{kinds.map(item => <label key={item} className="choice"><input type="radio" name="kind" checked={kind === item} onChange={() => setKind(item)} /><span><b>{KINDS[item].label}</b><span className="muted">{KINDS[item].help}</span></span></label>)}</fieldset>
    <Field label="City">{props => <input {...props} className="input" value={location} placeholder="Iloilo City" onChange={event => setLocation(event.target.value)} />}</Field>
    {/* Channels Zephyr cannot post in are left out rather than shown and rejected
        later: an alert pointed at one fails silently forever. */}
    {meta.data
      ? <Field label="Channel">{props => <select {...props} className="input" value={channelId} onChange={event => setChannelId(event.target.value)}><option value="">Choose a channel</option>{meta.data.channels.filter(channel => channel.can_send).map(channel => <option key={channel.id} value={channel.id}>#{channel.name}</option>)}</select>}</Field>
      : <Field label="Channel ID" hint={meta.isLoading ? 'Loading the list of channels…' : 'Zephyr isn’t answering, so channels can’t be listed. You can paste a channel ID instead.'}>{props => <input {...props} className="input" inputMode="numeric" value={channelId} onChange={event => setChannelId(event.target.value)} />}</Field>}
    {kind === 'daily' && <Field label="Time">{props => <input {...props} type="time" required className="input short" value={at} onChange={event => setAt(event.target.value)} />}</Field>}
    <details className="more"><summary>Time zone and units</summary><div className="stack">
      <Field label="Time zone" hint="Leave empty to use the city’s own.">{props => <><input {...props} className="input" list="alert-zones" autoComplete="off" value={tz} placeholder="Asia/Manila" onChange={event => setTz(event.target.value)} /><datalist id="alert-zones">{timeZones().map(zone => <option key={zone} value={zone} />)}</datalist></>}</Field>
      <div className="field"><span className="field-name">Units</span><SegmentedControl label="Units" values={['metric', 'imperial']} labels={{ metric: '°C, km/h, mm', imperial: '°F, mph, in' }} value={units} onChange={value => setUnits(value as Units)} /></div>
    </div></details>
    {create.error && <ErrorNote error={create.error} title="The alert wasn’t added" />}
    <div className="sheet-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={!ready || create.isPending}>{create.isPending ? 'Adding…' : 'Add alert'}</Button></div>
  </form>
}
