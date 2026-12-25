import { useState, type ReactNode } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type UniqueIdentifier } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { stableIds } from '../lib/reorder'
import { Icon } from './icons'
import { ListGroup, ListRow, Sheet } from './ui'

type Song = { url: string | null; title: string }

/** A list of songs in an order that matters. Three ways to change it: drag the
 *  handle, press Space on it and use the arrows, or click it and pick from a list. */
export function Reorderable<T extends Song>({ items, onMove, detail, actions, label }: { items: T[]; onMove(from: number, to: number): void; detail(item: T): ReactNode; actions(item: T, index: number): ReactNode; label: string }) {
  // A short drag distance leaves a plain click free to open the list of moves.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const [moving, setMoving] = useState<number | null>(null)
  const ids = stableIds(items)
  const title = (id: UniqueIdentifier) => items[ids.indexOf(String(id))]?.title ?? 'song'
  const spot = (id: UniqueIdentifier) => `position ${ids.indexOf(String(id)) + 1} of ${items.length}`
  const last = items.length - 1
  const at = moving ?? 0
  const moves = [
    { label: 'Move to the top', to: 0 }, { label: 'Move up one', to: at - 1 },
    { label: 'Move down one', to: at + 1 }, { label: 'Move to the bottom', to: last },
  ].filter((move, i, all) => move.to >= 0 && move.to <= last && move.to !== at && all.findIndex(other => other.to === move.to) === i)

  return <>
    <DndContext sensors={sensors} collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => { if (over && active.id !== over.id) onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id))) }}
      accessibility={{
        screenReaderInstructions: { draggable: 'Press Space to pick the song up, the arrow keys to move it, Space again to drop it, or Escape to cancel.' },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${title(active.id)}, ${spot(active.id)}.`,
          onDragOver: ({ active, over }) => over ? `${title(active.id)} is over ${spot(over.id)}.` : undefined,
          onDragEnd: ({ active, over }) => over ? `Dropped ${title(active.id)} at ${spot(over.id)}.` : `Dropped ${title(active.id)}.`,
          onDragCancel: ({ active }) => `Cancelled. ${title(active.id)} is back where it was.`,
        },
      }}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className="list songs" aria-label={label}>{items.map((item, index) => <Row key={ids[index]} id={ids[index]} title={item.title} detail={detail(item)} onPick={items.length > 1 ? () => setMoving(index) : undefined}>{actions(item, index)}</Row>)}</ol>
      </SortableContext>
    </DndContext>
    <Sheet open={moving !== null} onOpenChange={() => setMoving(null)} title={`Move “${items[at]?.title ?? ''}”`}>
      <ListGroup>{moves.map(move => <ListRow key={move.label} label={move.label} onClick={() => { setMoving(null); onMove(at, move.to) }} />)}</ListGroup>
    </Sheet>
  </>
}

function Row({ id, title, detail, onPick, children }: { id: string; title: string; detail: ReactNode; onPick?: () => void; children: ReactNode }) {
  const item = useSortable({ id, disabled: !onPick })
  return <li ref={item.setNodeRef} className={`row song${item.isDragging ? ' dragging' : ''}`} style={{ transform: CSS.Translate.toString(item.transform), transition: item.transition }}>
    <button type="button" className="handle" disabled={!onPick} {...item.attributes} {...item.listeners} aria-label={`Move ${title}`} onClick={onPick}><Icon name="grip" /></button>
    <span className="row-text"><span className="row-label">{title}</span><span className="row-detail">{detail}</span></span>
    <span className="row-end">{children}</span>
  </li>
}
