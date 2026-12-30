import { useState } from 'react'
import type { Life } from '../engine'
import { AERO, EVENTS, findEvent } from '../engine/data'
import { Sheet } from './parts'
import { DraftCard } from './DraftCard'
import { TipCard } from './TipCard'
import { choiceTip } from './tips'
import { act, useGame } from './store'

/** Decisions the year put in front of you. They have to be answered before anything else. */
export function PendingSheet({ life }: { life: Life }) {
  const card = life.pending[0]
  if (card.kind === 'draft') return <DraftCard key={card.id} life={life} card={card} />
  return <Decision life={life} />
}
function Decision({ life }: { life: Life }) {
  const card = life.pending[0]
  const [name, setName] = useState('')
  const tip = choiceTip(useGame().tips)
  const story = findEvent(card.eventId)?.story
  const words = (findEvent(card.eventId)?.terms ?? []).map(w => AERO.terms.find(t => t.word === w)!).filter(Boolean)
  // Some paths skip a part, so this counts the ones you have read
  const part = story && Math.max(1, Object.keys(life.memory.seen).filter(id => EVENTS.find(e => e.id === id)?.story?.name === story.name).length)
  return (
    <Sheet key={card.id} title={card.title}>
      {story && <p className="chapter">{story.name}, part {part}</p>}
      {card.why && <p className="because">Because {card.why.replace(/\.$/, '')}.</p>}
      {card.said && <p className={`heard ${card.said.ok ? 'yes' : 'no'}`}>{card.said.text}</p>}
      {card.step && <p className="chapter">{card.step}</p>}
      {card.text.split('\n').map((t, i) => <p key={i} className={i ? 'story met' : 'story'}>{t}</p>)}
      {words.length > 0 && <dl className="glossary oncard">{words.map(t => <div key={t.word}><dt>{t.word.replace(/^[a-z]/, c => c.toUpperCase())}</dt><dd>{t.plain}</dd></div>)}</dl>}
      {tip && <TipCard tip={tip} inside />}
      <div className="options">
        {card.options.map(o => (
          <button key={o.id} className={o.id === 'skip' ? 'skip' : undefined} disabled={!!o.disabled} onClick={() => act({ t: 'choose', option: o.id })}>
            <b>{o.label}</b>{(o.disabled || o.detail) && <small>{o.disabled ?? o.detail}</small>}
          </button>
        ))}
      </div>
      {card.kind === 'baby' && (
        <form className="withgo gap" onSubmit={e => { e.preventDefault(); if (name.trim()) act({ t: 'choose', option: name.trim() }) }}>
          <input value={name} maxLength={18} placeholder="Or type a name" aria-label="Or type a name" onChange={e => setName(e.target.value)} autoComplete="off" />
          <button className="go" disabled={!name.trim()}>Use it</button>
        </form>
      )}
      {life.pending.length > 1 && <p className="note">{life.pending.length - 1} more after this.</p>}
    </Sheet>
  )
}
