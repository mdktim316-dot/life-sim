import type { Life } from '../engine'
import { Sheet } from './parts'
import { act } from './store'

/** Decisions the year put in front of you. They have to be answered before anything else. */
export function PendingSheet({ life }: { life: Life }) {
  const card = life.pending[0]
  return (
    <Sheet key={card.id} title={card.title}>
      <p className="story">{card.text}</p>
      <div className="options">
        {card.options.map(o => (
          <button key={o.id} disabled={!!o.disabled} onClick={() => act({ t: 'choose', option: o.id })}>
            <b>{o.label}</b>{(o.disabled || o.detail) && <small>{o.disabled ?? o.detail}</small>}
          </button>
        ))}
      </div>
      {life.pending.length > 1 && <p className="note">{life.pending.length - 1} more after this.</p>}
    </Sheet>
  )
}
