import { usePageTitle } from '../lib/title'
import { useState } from 'react'
import { useTheme } from '../lib/theme-context'
import { toast } from '../lib/toast'
import { ConfirmSheet } from '../components/ConfirmSheet'
import { GuildIcon } from '../components/DiscordAvatar'
import { ErrorNote } from '../components/ErrorNote'
import { HourChart } from '../components/HourChart'
import { Icon, Mark, type IconName } from '../components/icons'
import { PlaceSearch } from '../components/PlaceSearch'
import { Reorderable } from '../components/Reorderable'
import { Sky } from '../components/Sky'
import { Button, ButtonLink, EmptyState, Field, IconButton, ListGroup, ListRow, Notice, PageHeader, SearchField, SectionHead, SegmentedControl, Sheet, Skeleton, Slab, Slider, Status, Surface, Toggle } from '../components/ui'

const ICONS: IconName[] = ['sun', 'moon', 'sun-cloud', 'cloud', 'fog', 'rain', 'snow', 'storm', 'home', 'servers', 'settings', 'note', 'bell', 'chat', 'log', 'grid', 'command', 'search', 'pin', 'star', 'star-on', 'close', 'plus', 'minus', 'check', 'chevron', 'back', 'down', 'more', 'warn', 'info', 'offline', 'play', 'pause', 'skip', 'shuffle', 'stop', 'volume', 'grip', 'play-next', 'external', 'download', 'copy', 'trash']
// Made-up numbers, only to draw the chart with.
const HOURS = [32, 34, 36, 39, 41, 40, 38, 36, 34, 33, 32, 31].map((feels, index) => ({ time_local: `2026-06-01T${String(index + 7).padStart(2, '0')}:00`, temperature_2m: feels - 4, apparent_temperature: feels, precipitation_probability: [5, 5, 10, 20, 35, 60, 85, 90, 70, 40, 20, 10][index], weather_code: index > 5 ? 63 : 2 }))
const SONGS = [{ url: 'a', title: 'Habagat Season' }, { url: 'b', title: 'Kite Season' }, { url: 'c', title: 'Tambay' }]
const SKIES: [string, number, string][] = [['Clear', 0, '12:00'], ['Night', 0, '22:00'], ['Part cloud', 2, '12:00'], ['Rain', 63, '12:00'], ['Storm', 95, '12:00']]
const PALETTES = { warm: 'Warm', twilight: 'Twilight', forest: 'Forest' }

// Every shared part on one page, in the palette and theme that are set. A part that
// is not here is one nobody will notice breaking, so add each new one.
export function KitchenSink() {
  usePageTitle('Shared parts')
  const { theme, preferences, patchPreferences } = useTheme()
  const [segment, setSegment] = useState('off')
  const [on, setOn] = useState(true)
  const [ticked, setTicked] = useState(true)
  const [volume, setVolume] = useState(65)
  const [search, setSearch] = useState('')
  const [songs, setSongs] = useState(SONGS)
  const [sheet, setSheet] = useState(false)
  const [confirming, setConfirming] = useState(false)

  return <main className="page">
    <PageHeader title="Shared parts" subtitle={`Every building block, in ${PALETTES[preferences.palette]} ${theme}.`}>
      <SegmentedControl label="Palette" values={Object.keys(PALETTES)} labels={PALETTES} value={preferences.palette} onChange={palette => patchPreferences({ palette: palette as keyof typeof PALETTES })} />
      <SegmentedControl label="Theme" values={['light', 'dark']} labels={{ light: 'Light', dark: 'Dark' }} value={theme} onChange={value => patchPreferences({ theme: value as 'light' | 'dark' })} />
    </PageHeader>

    <Slab label="Slab">
      <div className="stack">
        <h2>A slab holds what the page is about</h2>
        <p>One per screen, never on a long settings page.</p>
        <Status tone="good">Zephyr is online</Status>
        <Slider label="Song position" value={volume} onChange={setVolume} format={value => `${value}%`} />
        <div className="actions"><Button>Primary</Button><Button variant="secondary">Secondary</Button><IconButton icon="pause" label="Pause" variant="primary" /><IconButton icon="skip" label="Skip" /></div>
      </div>
    </Slab>

    <section><SectionHead title="Buttons" /><div className="actions">
      <Button>Save changes</Button><Button variant="secondary" icon="pin">Use my location</Button><Button variant="danger">Delete playlist</Button><Button variant="text">Show as table</Button>
      <Button small>Add</Button><Button small variant="secondary">Edit</Button><Button disabled>Saving…</Button>
      <ButtonLink to="/kitchen-sink" variant="secondary" icon="note">A link</ButtonLink>
      <IconButton icon="close" label="Remove" /><IconButton icon="trash" label="Delete" variant="danger" /><IconButton icon="play" label="Play" variant="primary" />
    </div></section>

    <section><SectionHead title="Fields" /><Surface className="stack">
      <SearchField label="Search for a city" value={search} onChange={setSearch} />
      <Field label="Prefix" hint="1 to 5 characters">{props => <input {...props} className="input" defaultValue="z!" />}</Field>
      <Field label="Time zone" error="Not a time zone Zephyr knows. Try Asia/Manila.">{props => <input {...props} className="input" defaultValue="Manila" />}</Field>
      <Field label="Channel">{props => <select {...props} className="input"><option>#weather-iloilo</option><option>#general</option></select>}</Field>
      <Field label="How should it speak?">{props => <textarea {...props} className="input" defaultValue="Answer in two sentences." />}</Field>
      <SegmentedControl label="Repeat" values={['off', 'track', 'queue']} labels={{ off: 'Off', track: 'Song', queue: 'Queue' }} value={segment} onChange={setSegment} />
      <Slider label="Volume" value={volume} onChange={setVolume} format={value => `${value}%`} />
    </Surface></section>

    <section><SectionHead title="Lists" count="5 rows"><Button variant="text" small>Clear</Button></SectionHead><ListGroup>
      <ListRow label="Keep playing" detail="Adds similar songs when the queue ends"><Toggle label="Keep playing" checked={on} onChange={setOn} /></ListRow>
      <ListRow label="#music-requests" detail="Ticks in place" checked={ticked} onClick={() => setTicked(!ticked)} />
      <ListRow label="Iloilo Study Hall" detail="Goes somewhere" leading={<GuildIcon name="Iloilo Study Hall" iconUrl={null} />} to="/kitchen-sink" />
      <ListRow label="Starting volume"><span className="muted tnum">60%</span></ListRow>
      <ListRow label="A very long name that somebody typed without any thought for how wide a phone is, on purpose" detail="It wraps" />
    </ListGroup></section>

    <section><SectionHead title="A list you can reorder" /><Reorderable items={songs} label="Songs" detail={() => 'Drag it, or use the handle for a list of moves'} actions={() => null} onMove={(from, to) => { const next = [...songs]; next.splice(to, 0, ...next.splice(from, 1)); setSongs(next) }} /></section>

    <section><SectionHead title="Weather" /><div className="stack-lg">
      <PlaceSearch onPick={place => toast(`Picked ${place.name}`)} />
      <Surface><HourChart hours={HOURS} units={preferences.units} /></Surface>
      <div className="skies">{SKIES.map(([name, code, time]) => <figure key={name}><div className="sky-sample"><Sky code={code} local={`2026-06-01T${time}`} /></div><figcaption>{name}</figcaption></figure>)}</div>
    </div></section>

    <section><SectionHead title="Status" /><div className="actions"><Status tone="good">In this server</Status><Status tone="off">Not in this server</Status><Status tone="unknown">Not known yet</Status><span className="tag">Default</span></div></section>

    <section><SectionHead title="Messages" /><div className="stack">
      <Notice>Paused alerts keep their settings.</Notice>
      <Notice tone="good">Saved.</Notice>
      <Notice tone="warn" title="Class suspension possible: heat index 39°C">Zephyr’s estimate, not an official order.</Notice>
      <ErrorNote error={null} onRetry={() => toast('Tried again')} />
      <EmptyState icon="note" title="Nothing is playing" action={<Button small>Add a song</Button>}>Join a voice channel in Discord, then add a song here.</EmptyState>
      <div className="actions">
        <Button variant="secondary" onClick={() => toast('Settings saved', { tone: 'good' })}>Toast</Button>
        <Button variant="secondary" onClick={() => toast('Removed Kite Season', { action: { label: 'Undo', onClick: () => toast('Kite Season is back') } })}>Toast with Undo</Button>
        <Button variant="secondary" onClick={() => toast('Zephyr did not answer', { tone: 'error' })}>Error toast</Button>
        <Button variant="secondary" onClick={() => setConfirming(true)}>Confirmation</Button>
        <Button variant="secondary" onClick={() => setSheet(true)}>Sheet</Button>
      </div>
    </div></section>

    <section><SectionHead title="Loading" /><div className="stack-lg"><Skeleton shape="text" /><Skeleton shape="rows" /><Skeleton shape="cards" /><Skeleton shape="form" /></div></section>

    <section><SectionHead title="Icons" /><div className="actions"><Mark />{ICONS.map(name => <span key={name} title={name}><Icon name={name} /></span>)}</div></section>

    <Sheet open={sheet} onOpenChange={setSheet} title="A sheet">It rises from the bottom on a phone, and sits in the middle on a computer.</Sheet>
    <ConfirmSheet open={confirming} onOpenChange={setConfirming} title="Delete Friday tambay?" description="The playlist and its 6 saved songs are removed. This can’t be undone." confirmLabel="Delete playlist" onConfirm={() => setConfirming(false)} />
  </main>
}
