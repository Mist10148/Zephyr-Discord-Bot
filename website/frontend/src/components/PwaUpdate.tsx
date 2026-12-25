import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { Button } from './ui'

export function PwaUpdate() {
  const [update, setUpdate] = useState<(() => void) | null>(null)
  useEffect(() => { const refresh = registerSW({ onNeedRefresh() { setUpdate(() => () => refresh(true)) } }) }, [])
  return update ? <div className="banner" role="status"><span>A new version of Zephyr is ready.</span><Button small variant="secondary" onClick={update}>Reload</Button></div> : null
}
