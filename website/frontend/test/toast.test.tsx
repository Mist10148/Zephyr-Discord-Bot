import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Toaster } from '../src/components/Toaster'
import { Sheet } from '../src/components/ui'
import { TOAST_ACTION_MS, TOAST_MS, dismissToast, toast, useToasts } from '../src/lib/toast'

describe('toasts', () => {
  beforeEach(() => { vi.useFakeTimers(); useToasts.setState({ toasts: [] }) })
  afterEach(() => { act(() => useToasts.getState().toasts.forEach(item => dismissToast(item.id))); vi.useRealTimers() })

  it('closes a plain message by itself, and keeps an error until it is dismissed', () => {
    render(<Toaster />)
    act(() => { toast('Saved'); toast('It broke', { tone: 'error' }) })
    act(() => { vi.advanceTimersByTime(TOAST_MS + 1) })
    expect(screen.queryByText('Saved')).toBeNull()
    expect(screen.getByRole('alert')).toHaveTextContent('It broke')
  })

  it('runs the action instead of onExpire, and only once', () => {
    const undo = vi.fn(), expire = vi.fn()
    render(<Toaster />)
    act(() => { toast('Removed', { action: { label: 'Undo', onClick: undo }, onExpire: expire }) })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    act(() => { vi.advanceTimersByTime(TOAST_ACTION_MS * 2) })
    expect(undo).toHaveBeenCalledTimes(1)
    expect(expire).not.toHaveBeenCalled()
  })

  it('expires once the time to undo is over, and waits while it is hovered', () => {
    const expire = vi.fn()
    render(<Toaster />)
    act(() => { toast('Removed', { action: { label: 'Undo', onClick: () => undefined }, onExpire: expire }) })
    const item = screen.getByText('Removed').parentElement!
    fireEvent.pointerEnter(item)
    act(() => { vi.advanceTimersByTime(TOAST_ACTION_MS * 2) })
    expect(expire).not.toHaveBeenCalled()
    fireEvent.pointerLeave(item)
    act(() => { vi.advanceTimersByTime(TOAST_ACTION_MS + 1) })
    expect(expire).toHaveBeenCalledTimes(1)
  })

  it('takes the time off once when it is hovered and then focused', () => {
    render(<Toaster />)
    act(() => { toast('Removed', { action: { label: 'Undo', onClick: () => undefined } }) })
    const item = screen.getByText('Removed').parentElement!
    act(() => { vi.advanceTimersByTime(2000) })
    fireEvent.pointerEnter(item)
    act(() => { vi.advanceTimersByTime(6000) })
    fireEvent.focus(item)
    fireEvent.pointerLeave(item)
    act(() => { vi.advanceTimersByTime(TOAST_ACTION_MS - 2500) })
    expect(screen.getByText('Removed')).toBeInTheDocument()
  })

  it('leaves the sheet behind it open when it is closed', () => {
    vi.useRealTimers()
    const close = vi.fn()
    render(<><Sheet open onOpenChange={close} title="A sheet">Typed words</Sheet><Toaster /></>)
    act(() => { toast('It broke', { tone: 'error' }) })
    const button = screen.getByRole('button', { name: 'Dismiss', hidden: true })
    return new Promise<void>(done => setTimeout(done, 5)).then(() => {
      fireEvent.pointerDown(button); fireEvent.click(button)
      expect(close).not.toHaveBeenCalled()
      fireEvent.pointerDown(document.body); fireEvent.click(document.body)
      expect(close).toHaveBeenCalled()
    })
  })
})
