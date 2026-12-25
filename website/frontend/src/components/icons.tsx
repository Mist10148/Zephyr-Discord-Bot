// One drawn set: 24px grid, 1.8 stroke, round ends, in currentColor. Icons are
// decorative everywhere they appear; the control around one carries the name.
const PATHS = {
  home: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  servers: <><rect x="4" y="5" width="16" height="6" rx="1.8" /><rect x="4" y="13" width="16" height="6" rx="1.8" /><path d="M7.5 8h.01M7.5 16h.01" /></>,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  note: <><path d="M9 17.5V6l10-2v11.5" /><circle cx="6.8" cy="17.5" r="2.3" /><circle cx="16.8" cy="15.5" r="2.3" /></>,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />,
  chat: <path d="M4.5 6h15v10.5H12L7.5 20v-3.5h-3z" />,
  log: <path d="M6 4h12v16H6zM9 8.5h6M9 12h6M9 15.5h3.5" />,
  grid: <path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z" />,
  command: <path d="M4.5 5h15v14h-15zM8 9.5l2.5 2.5L8 14.5M12.5 15H16" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></>,
  moon: <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" />,
  'sun-cloud': <><circle cx="8.5" cy="8" r="3" /><path d="M8.5 2.5v1M3 8h1M4.6 4.1l.7.7M12.4 4.1l-.7.7" /><path d="M8.5 19.5h8.6a3.4 3.4 0 0 0 .4-6.8 4.9 4.9 0 0 0-9.4 1 3 3 0 0 0 .4 5.8z" /></>,
  cloud: <path d="M7 18.5h10a4 4 0 0 0 .6-7.95A5.8 5.8 0 0 0 6.5 9.8 4.4 4.4 0 0 0 7 18.5z" />,
  fog: <path d="M7 12.5h10a3.5 3.5 0 0 0 .5-6.9A5.3 5.3 0 0 0 7.1 4.9a3.8 3.8 0 0 0-.1 7.6zM4 16h16M7 19.5h10" />,
  rain: <><path d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.3A5.5 5.5 0 0 0 7 6.4a4 4 0 0 0 0 8.1z" /><path d="m9 17.5-1 3M13 17.5l-1 3M17 17.5l-1 3" /></>,
  snow: <><path d="M7 14.5h10a3.7 3.7 0 0 0 .5-7.3A5.5 5.5 0 0 0 7 6.4a4 4 0 0 0 0 8.1z" /><path d="M8.5 18h.01M12 20.5h.01M15.5 18h.01" strokeWidth="2.6" /></>,
  storm: <><path d="M7 14h10a3.7 3.7 0 0 0 .5-7.3A5.5 5.5 0 0 0 7 5.9 4 4 0 0 0 7 14z" /><path d="m12.5 12-2.5 4.5h4L11.5 21" /></>,
  search: <><circle cx="11" cy="11" r="6" /><path d="m15.5 15.5 4.5 4.5" /></>,
  pin: <><path d="M12 20.5s6-5.4 6-10.2a6 6 0 0 0-12 0c0 4.8 6 10.2 6 10.2z" /><circle cx="12" cy="10.3" r="2.1" /></>,
  star: <path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5L7.2 19l.9-5.3-3.9-3.8 5.4-.8z" />,
  'star-on': <path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5L7.2 19l.9-5.3-3.9-3.8 5.4-.8z" fill="currentColor" />,
  close: <path d="m7 7 10 10M17 7 7 17" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  minus: <path d="M5.5 12h13" />,
  check: <path d="m5.5 12.5 4.2 4.2 8.8-9.2" />,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  back: <path d="m14.5 6-6 6 6 6" />,
  down: <path d="m6 9.5 6 6 6-6" />,
  more: <path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth="3" />,
  warn: <path d="M12 4.5 21 19.5H3zM12 10v4.5M12 17h.01" />,
  info: <><circle cx="12" cy="12" r="8" /><path d="M12 11.5V16M12 8.2h.01" /></>,
  offline: <path d="M4 4l16 16M5 10.5a10 10 0 0 1 3.5-2.2M12 7.5a10 10 0 0 1 7 3M8 14a5.5 5.5 0 0 1 4-1.7M12 18h.01" />,
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: <path d="M9 6.5v11M15 6.5v11" strokeWidth="3.2" />,
  skip: <><path d="M7 6.5v11l8-5.5z" fill="currentColor" /><path d="M17.5 6.5v11" /></>,
  shuffle: <path d="M4 7.5h3.5l9 9H20M4 16.5h3.5l2.2-2.2M14.2 9.7l2.3-2.2H20M17.8 5l2.5 2.5-2.5 2.5M17.8 14l2.5 2.5-2.5 2.5" />,
  stop: <rect x="7.5" y="7.5" width="9" height="9" rx="1.5" fill="currentColor" />,
  volume: <path d="M5 10v4h3l4.5 3.5v-11L8 10zM16 9.5a4 4 0 0 1 0 5M18.3 7a7.5 7.5 0 0 1 0 10" />,
  grip: <path d="M9 7h.01M15 7h.01M9 12h.01M15 12h.01M9 17h.01M15 17h.01" strokeWidth="2.6" />,
  'play-next': <path d="M5 7h9M5 12h6M5 17h6M17 11v7M14 14l3-3 3 3" />,
  external: <path d="M13 5h6v6M19 5l-9 9M10 6H5.5v12.5H18V14" />,
  download: <path d="M12 4.5v10M8 11l4 4 4-4M5 19.5h14" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></>,
  trash: <path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.5 10.5v5.5M13.5 10.5v5.5" />,
}
export type IconName = keyof typeof PATHS

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return <svg className={className ? `icon ${className}` : 'icon'} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">{PATHS[name]}</svg>
}

/** The woven Z. The bars run under the diagonal, over-and-under like the stripe on
 *  the page's slab. scripts/generate_icons.py draws the same shape for the app icon. */
export function Mark({ size = 36 }: { size?: number }) {
  return <svg className="mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden focusable="false">
    <circle className="mark-disc" cx="20" cy="20" r="20" /><path className="mark-bar" d="M10 10h20v6H10zM10 24h20v6H10z" /><path className="mark-slash" d="M22.5 10H30L17.5 30H10z" />
  </svg>
}
