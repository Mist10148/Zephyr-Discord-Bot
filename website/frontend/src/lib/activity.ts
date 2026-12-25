import type { GuildMeta } from '../types/api'
import { moduleName } from './guild'

// Actions are recorded as machine words (`player.skip`); this is the one place
// they are turned into sentences.
const LABELS: Record<string, string> = {
  'settings.update': 'Changed server settings',
  'ai.persona.create': 'Added an AI personality', 'ai.persona.update': 'Edited an AI personality', 'ai.persona.delete': 'Deleted an AI personality', 'ai.persona.default': 'Changed which AI personality is used',
  'ai.memory.purge': 'Deleted a channel’s AI memory',
  'ai.history.category': 'Changed a conversation’s category', 'ai.history.archive': 'Archived a conversation', 'ai.history.unarchive': 'Restored a conversation',
  'ai.history.message.edit': 'Edited a saved AI message', 'ai.history.message.redact': 'Hid a saved AI message',
  'ai.history.label.add': 'Labeled a conversation', 'ai.history.label.remove': 'Removed a conversation label',
  'ai.history.annotation.add': 'Added a private note', 'ai.history.annotation.remove': 'Removed a private note',
  'weather_sub.create': 'Added a weather alert', 'weather_sub.update': 'Changed a weather alert', 'weather_sub.delete': 'Deleted a weather alert',
  'player.play': 'Added a song', 'player.pause': 'Paused the music', 'player.resume': 'Resumed the music', 'player.skip': 'Skipped a song', 'player.stop': 'Stopped the music', 'player.shuffle': 'Shuffled the queue', 'player.clear': 'Cleared the queue',
  'player.remove': 'Removed a song', 'player.move': 'Moved a song', 'player.seek': 'Jumped to another part of a song', 'player.volume': 'Changed the volume', 'player.loop': 'Changed repeat', 'player.autoplay': 'Changed “Keep playing”', 'player.effects': 'Changed sound effects',
}
const FIELDS: Record<string, string> = {
  dj_role_id: 'Who controls music', music_channel_ids: 'Music channels', channel_id: 'Channel', default_volume: 'Starting volume', timezone: 'Time zone', tz: 'Time zone', locale: 'Language', enabled_cogs: 'Switched on', query: 'Searched for',
  schedule_local_time: 'Time', enabled: 'On', kind: 'Type', bass_boost: 'Bass boost', slownrev: 'Slowed + reverb', sixteen_d: '16D audio',
}
export function sentence(key: string) { return key.replace(/[._]/g, ' ').replace(/^./, letter => letter.toUpperCase()) }
export function actionLabel(action: string) { return LABELS[action] ?? sentence(action) }
export function sourceLabel(source: string) { return source === 'web' ? 'Website' : source === 'discord' ? 'Discord' : sentence(source) }

function valueText(value: unknown, meta: GuildMeta | undefined): string {
  if (value === null || value === '') return 'None'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.length ? value.map(item => valueText(item, meta)).join(', ') : 'None'
  if (typeof value === 'object') return Object.entries(value).map(([key, item]) => `${FIELDS[key] ?? sentence(key)}: ${valueText(item, meta)}`).join(', ')
  const text = String(value)
  const channel = meta?.channels.find(item => item.id === text), role = meta?.roles.find(item => item.id === text)
  return channel ? `#${channel.name}` : role ? `@${role.name}` : text
}

/** What was recorded, as label and value. Row numbers from the database mean
 *  nothing to a reader, so `id`, `persona_id` and the like are left out. */
export function payloadFacts(payload: unknown, meta?: GuildMeta): [string, string][] {
  if (payload == null) return []
  if (typeof payload !== 'object' || Array.isArray(payload)) return [['Details', valueText(payload, meta)]]
  return Object.entries(payload)
    .filter(([key, value]) => !(typeof value === 'number' && /(^|_)id$/.test(key)) && key !== 'version')
    .map(([key, value]) => [FIELDS[key] ?? sentence(key), key === 'enabled_cogs' && Array.isArray(value) ? value.map(item => moduleName(String(item))).join(', ') : valueText(value, meta)])
}
