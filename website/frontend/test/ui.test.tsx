import { HourChart } from '../src/components/HourChart'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Field, ListGroup, ListRow, SegmentedControl, Sheet, Slider, Toggle } from '../src/components/ui'

// What a keyboard or screen-reader user operates, so the roles and states are
// behaviour, not decoration.

function ToggleHarness() { const [on, setOn] = useState(false); return <Toggle label="Keep playing" checked={on} onChange={setOn} /> }
function SegmentedHarness() { const [value, setValue] = useState('off'); return <SegmentedControl label="Repeat" values={['off', 'track', 'queue']} value={value} onChange={setValue} /> }

describe('Toggle', () => {
  it('is a named switch that flips on click', () => {
    render(<ToggleHarness />)
    const control = screen.getByRole('switch', { name: 'Keep playing' })
    expect(control).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(control)
    expect(control).toHaveAttribute('aria-checked', 'true')
  })
})

describe('SegmentedControl', () => {
  it('marks exactly the selected segment as pressed', () => {
    render(<SegmentedHarness />)
    expect(screen.getByRole('button', { name: 'off' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'queue' }))
    expect(screen.getByRole('button', { name: 'queue' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'off' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('Slider', () => {
  it('follows the thumb but commits only on release', () => {
    const change = vi.fn(), commit = vi.fn()
    render(<Slider label="Volume" value={50} onChange={change} onCommit={commit} format={value => `${value}%`} />)
    const slider = screen.getByRole('slider', { name: 'Volume' })
    expect(slider).toHaveAttribute('aria-valuetext', '50%')
    fireEvent.change(slider, { target: { value: '60' } })
    fireEvent.change(slider, { target: { value: '70' } })
    expect(commit).not.toHaveBeenCalled()
    fireEvent.pointerUp(slider)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(change).toHaveBeenLastCalledWith(70)
  })
})

describe('Field', () => {
  it('ties the label, hint and error to the control', () => {
    render(<Field label="Prefix" hint="1 to 5 characters" error="Too long">{props => <input {...props} />}</Field>)
    const input = screen.getByLabelText('Prefix')
    expect(input).toHaveAccessibleDescription('1 to 5 characters Too long')
    expect(input).toBeInvalid()
  })
})

describe('ListRow', () => {
  it('is a checkbox when it ticks in place and a link when it leads on', () => {
    render(<MemoryRouter><ListGroup><ListRow label="#music" checked onClick={() => undefined} /><ListRow label="Music" to="/g/1/music" /></ListGroup></MemoryRouter>)
    expect(screen.getByRole('checkbox', { name: '#music' })).toBeChecked()
    expect(screen.getByRole('link', { name: 'Music' })).toHaveAttribute('href', '/g/1/music')
  })
})

describe('Sheet', () => {
  it('is named by its title and closes from its own button', () => {
    const close = vi.fn()
    render(<Sheet open onOpenChange={close} title="Import from Spotify"><p>Body</p></Sheet>)
    expect(screen.getByRole('dialog', { name: 'Import from Spotify' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(close).toHaveBeenCalledWith(false)
  })
})

describe('hour chart', () => {
  it('reads the hour under the pointer, not counting the scale on the left', () => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ time_local: `2026-06-01T${String(i).padStart(2, '0')}:00`, temperature_2m: 30, apparent_temperature: 30 + i, precipitation_probability: i, weather_code: 1 }))
    const { container } = render(<HourChart hours={hours} units="metric" />)
    vi.spyOn(container.querySelector('.bars')!, 'getBoundingClientRect').mockReturnValue({ left: 44, width: 240 } as DOMRect)
    const plot = screen.getByRole('slider', { name: 'Hour of the forecast' })
    fireEvent(plot, new MouseEvent('pointerdown', { bubbles: true, clientX: 46 }))
    expect(plot).toHaveAttribute('aria-valuenow', '0')
    fireEvent(plot, new MouseEvent('pointerdown', { bubbles: true, clientX: 280 }))
    expect(plot).toHaveAttribute('aria-valuenow', '23')
  })
})

describe('sheet focus', () => {
  it('goes back to what opened it', async () => {
    function Page() {
      const [open, setOpen] = useState(false)
      return <><button onClick={() => setOpen(true)}>Open it</button><Sheet open={open} onOpenChange={setOpen} title="A sheet">Words</Sheet></>
    }
    render(<Page />)
    const opener = screen.getByRole('button', { name: 'Open it' })
    opener.focus(); fireEvent.click(opener)
    fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(opener).toHaveFocus())
  })
})
