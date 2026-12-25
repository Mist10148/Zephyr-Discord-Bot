import { useTheme } from '../lib/theme-context'
import { haptic } from '../lib/haptics'
import { IconButton } from './ui'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return <IconButton icon={dark ? 'sun' : 'moon'} label={dark ? 'Switch to light' : 'Switch to dark'} onClick={() => { haptic(); toggle() }} />
}
