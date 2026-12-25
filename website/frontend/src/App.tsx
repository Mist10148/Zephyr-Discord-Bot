import { lazy, Suspense, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { CommandPalette } from './components/CommandPalette'
import { GuildLayout } from './components/GuildLayout'
import { RequireAuth } from './components/RequireAuth'
import { RouteErrorBoundary } from './components/RouteErrorBoundary'
import { Toaster } from './components/Toaster'
import { Skeleton } from './components/ui'

const Home = lazy(() => import('./routes/Home').then(m => ({ default: m.Home })))
const Weather = lazy(() => import('./routes/Weather').then(m => ({ default: m.Weather })))
const KitchenSink = lazy(() => import('./routes/KitchenSink').then(m => ({ default: m.KitchenSink })))
const Login = lazy(() => import('./routes/Login').then(m => ({ default: m.Login })))
const Guilds = lazy(() => import('./routes/Guilds').then(m => ({ default: m.Guilds })))
const GuildOverview = lazy(() => import('./routes/GuildOverview').then(m => ({ default: m.GuildOverview })))
const GuildMusic = lazy(() => import('./routes/GuildMusic').then(m => ({ default: m.GuildMusic })))
const GuildWeatherAlerts = lazy(() => import('./routes/GuildWeatherAlerts').then(m => ({ default: m.GuildWeatherAlerts })))
const GuildAI = lazy(() => import('./routes/GuildAI').then(m => ({ default: m.GuildAI })))
const DmHistory = lazy(() => import('./routes/DmHistory').then(m => ({ default: m.DmHistory })))
const GuildSettings = lazy(() => import('./routes/GuildSettings').then(m => ({ default: m.GuildSettings })))
const GuildAudit = lazy(() => import('./routes/GuildAudit').then(m => ({ default: m.GuildAudit })))
const WebsiteSettings = lazy(() => import('./routes/WebsiteSettings').then(m => ({ default: m.WebsiteSettings })))
const Commands = lazy(() => import('./routes/Commands').then(m => ({ default: m.Commands })))
const NotFound = lazy(() => import('./routes/NotFound').then(m => ({ default: m.NotFound })))

export default function App() {
  const { pathname } = useLocation()
  const [paletteOpen, setPaletteOpen] = useState(false)
  return <>
    <AppShell onOpenPalette={() => setPaletteOpen(true)}>
      <RouteErrorBoundary resetKey={pathname}>
        <Suspense fallback={<main className="page"><Skeleton title /></main>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/weather" element={<Weather />} />
            <Route path="/commands" element={<Commands />} />
            <Route path="/settings" element={<WebsiteSettings />} />
            <Route path="/kitchen-sink" element={<KitchenSink />} />
            <Route path="/login" element={<Login />} />
            <Route path="/g" element={<RequireAuth><Guilds /></RequireAuth>} />
            <Route path="/account/ai-history" element={<RequireAuth><DmHistory /></RequireAuth>} />
            <Route path="/g/:guildId" element={<RequireAuth><GuildLayout /></RequireAuth>}>
              <Route index element={<GuildOverview />} />
              <Route path="music" element={<GuildMusic />} />
              <Route path="weather-alerts" element={<GuildWeatherAlerts />} />
              <Route path="ai" element={<GuildAI />} />
              <Route path="settings" element={<GuildSettings />} />
              <Route path="audit" element={<GuildAudit />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </AppShell>
    {pathname !== '/login' && <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />}
    <Toaster />
  </>
}
