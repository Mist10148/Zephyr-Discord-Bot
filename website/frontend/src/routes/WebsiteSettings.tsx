import type { ReactNode } from 'react'
import { ListGroup, ListRow, PageHeader, SectionHead, SegmentedControl } from '../components/ui'
import type { Preferences } from '../lib/preferences'
import { useTheme } from '../lib/theme-context'
import { usePageTitle } from '../lib/title'
import { CATEGORY_LABELS, SORT_LABELS } from '../lib/server-list'

type Setting = { [Key in keyof Omit<Preferences, 'version'>]: { key: Key; label: string; detail?: string; options: Record<Preferences[Key], ReactNode> } }[keyof Omit<Preferences, 'version'>]

const swatch = (palette: string, name: string) => <><i className={`swatch ${palette}`} aria-hidden />{name}</>
const APPEARANCE: Setting[] = [
  { key: 'theme', label: 'Theme', detail: '“System” follows your device', options: { light: 'Light', system: 'System', dark: 'Dark' } },
  { key: 'palette', label: 'Colors', options: { warm: swatch('warm', 'Warm'), twilight: swatch('twilight', 'Twilight'), forest: swatch('forest', 'Forest') } },
  { key: 'density', label: 'Spacing', detail: '“Compact” fits more on the screen', options: { comfortable: 'Comfortable', compact: 'Compact' } },
  { key: 'textScale', label: 'Text size', options: { 90: 'Smaller', 100: 'Normal', 110: 'Larger' } },
  { key: 'motion', label: 'Motion', detail: '“System” follows your device', options: { system: 'System', reduced: 'Reduced' } },
]
const WEATHER: Setting[] = [{ key: 'units', label: 'Units', options: { metric: '°C, km/h, mm', imperial: '°F, mph, in' } }]
const SERVERS: Setting[] = [
  { key: 'dashboardView', label: 'Show servers as', options: { cards: 'Cards', list: 'List' } },
  { key: 'guildCategory', label: 'Show first', options: CATEGORY_LABELS },
  { key: 'guildSort', label: 'Order', options: SORT_LABELS },
]
const ORDER: Partial<Record<Setting['key'], string[]>> = { textScale: ['90', '100', '110'] }

function Group({ title, settings }: { title: string; settings: Setting[] }) {
  const { preferences, patchPreferences } = useTheme()
  return <section><SectionHead title={title} /><ListGroup>{settings.map(({ key, label, detail, options }) => <ListRow key={key} label={label} detail={detail}>
    <SegmentedControl label={label} values={ORDER[key] ?? Object.keys(options)} labels={options} value={preferences[key]} onChange={value => patchPreferences({ [key]: value })} />
  </ListRow>)}</ListGroup></section>
}

export function WebsiteSettings() {
  usePageTitle('Website settings')
  return <main className="page narrow web-settings">
    <PageHeader title="Website settings" subtitle="Changes apply right away and are kept in this browser only. Server settings are inside each server." />
    <Group title="Appearance" settings={APPEARANCE} />
    <Group title="Weather" settings={WEATHER} />
    <Group title="Server list" settings={SERVERS} />
  </main>
}
