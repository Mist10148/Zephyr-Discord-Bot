import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigationType } from 'react-router-dom'
import { useMe } from '../lib/auth'
import { AccountMenu } from './AccountMenu'
import { Icon, Mark, type IconName } from './icons'
import { PwaUpdate } from './PwaUpdate'
import { ThemeToggle } from './ThemeToggle'

const SECTIONS: { to: string; label: string; icon: IconName }[] = [
  { to: '/weather', label: 'Weather', icon: 'cloud' },
  { to: '/g', label: 'Servers', icon: 'servers' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform)

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update); window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  return online
}

// A page change in a single-page app is silent. Moving focus to the new content is
// what tells a screen reader, and puts the next Tab on the page instead of the menu.
function useArrival() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  const main = useRef<HTMLDivElement>(null)
  const previous = useRef(pathname)
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    main.current?.focus({ preventScroll: true })
    // Going back returns to where the browser remembers being.
    if (type !== 'POP') window.scrollTo(0, 0)
  }, [pathname, type])
  return main
}

/** What every page sits inside: menu, banners, footer and, on a phone, the tabs. */
export function AppShell({ children, onOpenPalette }: { children: ReactNode; onOpenPalette(): void }) {
  const { pathname } = useLocation()
  const me = useMe()
  const online = useOnline()
  const main = useArrival()
  const signingIn = pathname === '/login'
  return <>
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <header className="topbar"><div className="topbar-in">
      <Link to="/" className="brand" aria-label="Zephyr home"><Mark /><span>Zephyr</span></Link>
      <nav className="topbar-nav" aria-label="Main">{SECTIONS.map(section => <NavLink key={section.to} to={section.to} className="nav-link">{section.label}</NavLink>)}</nav>
      <div className="topbar-end">
        {/* The palette needs the server list, so it is not offered while signing in. */}
        {!signingIn && <button type="button" className="find" onClick={onOpenPalette} aria-label="Find a server or command" aria-keyshortcuts="Control+K Meta+K"><Icon name="search" size={20} /><span>Find a server or command</span><kbd aria-hidden>{IS_MAC ? '⌘ K' : 'Ctrl K'}</kbd></button>}
        <ThemeToggle />
        {me.data ? <AccountMenu me={me.data} /> : !signingIn && !me.isPending && <Link className="button secondary small" to={`/login?next=${encodeURIComponent(pathname === '/' ? '/g' : pathname)}`}>Sign in</Link>}
      </div>
    </div></header>
    {!online && <p className="banner" role="status"><Icon name="offline" size={20} />You’re offline. Pages you already opened still show what they last loaded.</p>}
    <PwaUpdate />
    <div id="main-content" ref={main} tabIndex={-1}>{children}</div>
    <footer className="footer">
      <span>Weather data from <a href="https://open-meteo.com/" rel="noreferrer">Open-Meteo</a></span>
      <Link to="/commands">All commands</Link>
      <Link to="/settings">Website settings</Link>
    </footer>
    {!signingIn && <nav className="tabbar" aria-label="Main">
      {[{ to: '/', label: 'Home', icon: 'home' as const }, ...SECTIONS].map(tab => <NavLink key={tab.to} to={tab.to} end={tab.to === '/'}><Icon name={tab.icon} /><span>{tab.label}</span></NavLink>)}
    </nav>}
  </>
}
