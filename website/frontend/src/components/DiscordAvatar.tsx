function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?' }

// Icon URLs come from the API, so Discord's paths and default-avatar rules live in
// one place on the server. referrerPolicy keeps the dashboard URL, which holds a
// guild id, away from Discord's CDN. Decorative: the name is always beside it.
function Avatar({ name, url, className }: { name: string; url: string | null; className: string }) {
  return <span className={className} aria-hidden>{url ? <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" /> : initials(name)}</span>
}
export function GuildIcon({ name, iconUrl, large = false }: { name: string; iconUrl: string | null; large?: boolean }) {
  return <Avatar name={name} url={iconUrl} className={large ? 'avatar large' : 'avatar'} />
}
export function UserAvatar({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  return <Avatar name={name} url={avatarUrl} className="avatar round" />
}
