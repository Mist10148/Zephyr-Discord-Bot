import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLogout } from '../lib/auth'
import { haptic } from '../lib/haptics'
import { toast } from '../lib/toast'
import type { Me } from '../types/api'
import { UserAvatar } from './DiscordAvatar'

export function AccountMenu({ me }: { me: Me }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const logout = useLogout()
  const name = me.user.global_name ?? me.user.username

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', outside); document.addEventListener('focusin', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  const signOut = () => {
    haptic(15)
    logout.mutate(undefined, {
      onSuccess: () => navigate('/login', { replace: true }),
      onError: () => toast('You are still signed in. Zephyr could not be reached.', { tone: 'error' }),
    })
  }

  return <div className="account" ref={root}>
    <button ref={button} type="button" className="account-button" aria-expanded={open} aria-controls="account-menu" aria-label={`Your account, ${name}`} onClick={() => setOpen(!open)}><UserAvatar name={name} avatarUrl={me.user.avatar_url} /></button>
    {open && <div className="popover" id="account-menu">
      <p className="popover-head"><b>{name}</b><span className="muted">@{me.user.username}</span></p>
      <Link to="/g">Your servers</Link>
      <Link to="/account/ai-history">My AI history</Link>
      <button type="button" disabled={logout.isPending} onClick={signOut}>{logout.isPending ? 'Signing out…' : 'Sign out'}</button>
    </div>}
  </div>
}
