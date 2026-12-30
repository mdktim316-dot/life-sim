import { useState } from 'react'
import type { Life } from '../../engine'
import { INTERNSHIPS, careerById, cityById, majorById } from '../../engine/data'
import { internBoard, internPick, sortSpots, spotStanding, type Fit, type InternSpot } from '../../engine/systems/intern'
import { Needs, Page, Pick, Row, Section, Sheet, Status } from '../parts'
import { inline } from '../format'
import { act } from '../store'

const hourly = (n: number) => (n ? `$${n.toFixed(2)}` : 'Unpaid')
/** Every internship on the board this year. Pick one, and it is settled when the summer comes. */
export function InternScreen({ life }: { life: Life }) {
  const [by, setBy] = useState<'fit' | 'pay'>('fit')
  const [look, setLook] = useState<InternSpot | null>(null)
  const { edu } = life
  const major = edu.current?.major ? majorById(edu.current.major).name : null
  const board = internBoard(life)
  const mine = internPick(life)
  const soon = (edu.current?.credits ?? 0) >= 30
  // One you chose last year stays yours to aim for, even if the board moved on
  if (mine && !Object.values(board).flat().some(s => s.id === mine.id)) board[mine.fit].unshift(mine)
  const helps = (s: InternSpot) => s.t.helps.filter(id => id !== 'field').map(id => careerById(id).name)
  return (
    <Page title="Internships">
      <p className="note">{soon ? 'One internship each summer. Pick the one you want and it is settled when you age up.' : 'They start the summer after your second year. You can pick one now.'} {major ? `Your major is ${inline(major)}.` : ''}</p>
      <div className="sortby"><Pick label="Sort by" value={by} options={[{ id: 'fit', label: 'Best chance' }, { id: 'pay', label: 'Best pay' }]} onPick={setBy} /></div>
      {(['best', 'near', 'open'] as Fit[]).map(fit => (
        <Section key={fit} title={INTERNSHIPS.groups[fit]} aside={board[fit].length ? String(board[fit].length) : undefined}>
          {!board[fit].length && <p className="note">{INTERNSHIPS.empty[fit]}</p>}
          <div className="list interns">
            {sortSpots(life, board[fit], by).map(s => (
              <button key={s.id} aria-current={mine?.id === s.id || undefined} onClick={() => setLook(s)}>
                <span>{s.t.title}<small>{s.company}, {cityById(s.city).name}</small><small><Status s={spotStanding(life, s.t)} word={mine?.id === s.id ? 'Your pick' : undefined} /></small></span>
                <b>{hourly(s.pay)}{s.pay > 0 && <small>an hour</small>}</b>
              </button>
            ))}
          </div>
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
