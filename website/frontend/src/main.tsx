import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { queryClient } from './lib/query'
import { ThemeProvider } from './lib/theme'
// Order matters: tokens, then the shared parts, then the screens that use them.
import './styles/theme.css'
import './styles/legacy.css'
import './styles/ui.css'
import './styles/shell.css'
import './styles/public.css'
import './styles/weather.css'
import './styles/server.css'
import './styles/music.css'

createRoot(document.getElementById('root')!).render(<StrictMode><ThemeProvider><QueryClientProvider client={queryClient}><BrowserRouter><App /></BrowserRouter></QueryClientProvider></ThemeProvider></StrictMode>)
