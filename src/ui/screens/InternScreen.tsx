import { useState } from 'react'
import type { Life } from '../../engine'
import { INTERNSHIPS, careerById, cityById, majorById } from '../../engine/data'
import { chanceAt, internBoard, internPick, spotStanding, type Fit, type InternSpot } from '../../engine/systems/intern'
import { Needs, Page, Pick, Row, Section, Sheet, Status } from '../parts'
import { inline } from '../format'
import { act } from '../store'
import { internWays, sortBy, whySame, type InternSort } from '../sorts'

const hourly = (n: number) => (n ? `$${n.toFixed(2)}` : 'Unpaid')
// Kept when you leave, so coming back shows the same list
const kept: { by: InternSort; before?: InternSort } = { by: 'fit' }
const TAGS: Record<Fit, string> = { best: 'Your major', near: 'Close to your major', open: 'Any major' }
/** Every internship on the board this year. Pick one, and it is settled when the summer comes. */
export function InternScreen({ life }: { life: Life }) {
  const [by, setBy] = useState<InternSort>(kept.by)
  const [look, setLook] = useState<InternSpot | null>(null)
  const { edu } = life
  const major = edu.current?.major ? majorById(edu.current.major).name : null
  const board = internBoard(life)
  const mine = internPick(life)
  const soon = (edu.current?.credits ?? 0) >= 30
  // One you chose last year stays yours to aim for, even if the board moved on
  if (mine && !Object.values(board).flat().some(s => s.id === mine.id)) board[mine.fit].unshift(mine)
  const helps = (s: InternSpot) => s.t.helps.filter(id => id !== 'field').map(id => careerById(id).name)
  const ways = internWays(life)
  const all = Object.values(board).flat()
  const sort = (to: InternSort) => { if (to !== by) kept.before = by; kept.by = to; setBy(to) }
  const same = whySame(all, ways[by], kept.before && ways[kept.before])
  const odds = (s: InternSpot) => { const o = chanceAt(life, s.t).odds; return o > 0 ? `${Math.round(o * 100)}% chance` : 'No chance yet' }
  const line = (s: InternSpot, tag: boolean) => (
    <button key={s.id} aria-current={mine?.id === s.id || undefined} onClick={() => setLook(s)}>
      <span>{s.t.title}<small>{s.company}, {cityById(s.city).name}</small><small><Status s={spotStanding(life, s.t)} word={mine?.id === s.id ? `Your pick. ${odds(s)}` : odds(s)} />{tag && <em className="fittag">{TAGS[s.fit]}</em>}</small></span>
      <b>{hourly(s.pay)}{s.pay > 0 && <small>an hour</small>}</b>
    </button>
  )
  return (
    <Page title="Internships" top={by}>
      <p className="note">{soon ? 'One internship each summer. Pick the one you want and it is settled when you age up.' : 'They start the summer after your second year. You can pick one now.'} {major ? `Your major is ${inline(major)}.` : ''}</p>
      <div className="sortby"><Pick label="Sort by" value={by} options={(Object.keys(ways) as InternSort[]).map(id => ({ id, label: ways[id].label }))} onPick={sort} /></div>
      {by === 'chance' && !same && <p className="note">Your real odds, then how far you are past what they ask.</p>}
      {same && <p className="note" role="status">{same}</p>}
      {by !== 'fit' ? <div className="list interns">{sortBy(all, ways[by]).map(s => line(s, true))}</div> : (['best', 'near', 'open'] as Fit[]).map(fit => (
        <Section key={fit} title={INTERNSHIPS.groups[fit]} aside={board[fit].length ? String(board[fit].length) : undefined}>
          {!board[fit].length && <p className="note">{INTERNSHIPS.empty[fit]}</p>}
          <div className="list interns">{sortBy(board[fit], ways.fit).map(s => line(s, false))}</div>
        </Section>
      ))}
      {look && (
        <Sheet title={look.t.title} onClose={() => setLook(null)} foot={<button className="go" disabled={mine?.id === look.id} onClick={() => { act({ t: 'internTarget', value: look.id }); setLook(null) }}>{mine?.id === look.id ? 'This is your pick' : 'Go for this one'}</button>}>
          <Row label={look.company} note={cityById(look.city).name} value={look.pay ? `${hourly(look.pay)} an hour` : 'Unpaid'} />
          <Row label="Hours" note={`${look.t.weeks} weeks`} value={`${look.t.hours} a week`} />
          {helps(look).length > 0 && <Row label="Helps you get" note={helps(look).join(', ')} value="" />}
          <h3>What they ask for</h3>
          <Needs s={spotStanding(life, look.t)} />
        </Sheet>
      )}
    </Page>
  )
}
