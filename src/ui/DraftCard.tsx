import { useEffect, useState } from 'react'
import type { Life } from '../engine'
import type { Pending } from '../engine/types'
import type { DraftNight } from '../engine/systems/pro'
import { LEAGUE, pickWords } from '../engine/systems/sport'
import { Row, Sheet } from './parts'
import { money } from './format'
import { act } from './store'

/** Draft night, in three parts: what they say about you, the wait, and the name on the screen. */
export function DraftCard({ life, card }: { life: Life; card: Pending }) {
  const night = card.data!.night as unknown as DraftNight
  const { wait, lines, league } = night
  // Picks go by with a line from the room every couple of them
  const feed = wait.flatMap((w, i) => [{ key: `p${w.pick}`, pick: w }, ...(i % 2 === 1 && lines[(i - 1) / 2] ? [{ key: `l${i}`, line: lines[(i - 1) / 2] }] : [])] as ({ key: string; pick?: (typeof wait)[number]; line?: string })[])
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const [at, setAt] = useState(-1)
  const done = at >= feed.length
  useEffect(() => {
    if (at < 0 || done) return
    const t = setTimeout(() => setAt(n => n + 1), still ? 0 : 950)
    return () => clearTimeout(t)
  }, [at, done, still])
  const sign = card.options.find(o => o.id === 'sign')
  if (at < 0) return (
    <Sheet title={card.title} foot={<button className="go" onClick={() => setAt(0)}>{wait.length ? 'Watch the draft' : 'Hear your name'}</button>}>
      <div className="hero small draft"><small>Teams have you</small><strong>{pickWords(league, night.proj)}</strong><span className="muted">{night.proj === null ? 'It only takes one team that likes you.' : 'It only takes one team to like you more, or a few to like you less.'}</span></div>
      <p className="story">Your family is at a folding table with your name on it, {life.first}, and the phone is face up in the middle.</p>
    </Sheet>
  )
  if (!done) return (
    <Sheet title="The wait" foot={<button className="ghost" onClick={() => setAt(feed.length)}>Skip ahead</button>}>
      <ol className="picks" aria-live="polite">
        {feed.slice(0, at + 1).map(f => f.pick ? <li key={f.key}><b>{f.pick.pick}</b><span>{f.pick.team}<small>{f.pick.pos}, {f.pick.school}</small></span></li> : <li key={f.key} className="room">{f.line}</li>)}
      </ol>
    </Sheet>
  )
  return (
    <Sheet strip={sign ? 'gold' : 'red'} title={sign ? 'That is your name' : 'Undrafted'} foot={sign && <button className="go" onClick={() => act({ t: 'choose', option: 'sign' })}>{sign.label}</button>}>
      {sign ? <>
        <div className="hero small draft named"><small>{LEAGUE[league]}, round {night.round}</small><strong>Pick {night.pick}</strong><span>{night.team}</span></div>
        <Row label="Rookie contract" value={`${night.years} years`} />
        <Row label="Total" value={money(night.total)} />
        <Row label="First year" note="Before taxes and your agent" value={money(night.first)} />
        <Row label="Guaranteed" note="Yours even if they let you go" value={money(night.safe)} />
      </> : <>
        <p className="story">{card.text}</p>
        <div className="options">{card.options.map(o => <button key={o.id} onClick={() => act({ t: 'choose', option: o.id })}><b>{o.label}</b>{o.detail && <small>{o.detail}</small>}</button>)}</div>
      </>}
    </Sheet>
  )
}
