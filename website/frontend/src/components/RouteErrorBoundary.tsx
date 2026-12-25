import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button, ButtonLink, PageHeader } from './ui'

/** `resetKey` is the address: moving to another page clears a crash on this one. */
export class RouteErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Zephyr route failed', error, info) }
  componentDidUpdate(previous: { resetKey: string }) { if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false }) }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="page narrow">
      <PageHeader title="This page stopped working" subtitle="Reloading usually fixes it. Nothing in your server was changed." />
      <div className="actions"><Button onClick={() => window.location.reload()}>Reload the page</Button><ButtonLink to="/" variant="secondary">Go to Home</ButtonLink></div>
    </main>
  }
}
