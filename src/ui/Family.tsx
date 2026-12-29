// Picking up a child or grandchild once a life is over, and the people who came before.
import { successorOf } from '../engine/firms'
import { HEIRS } from '../engine/data'
import { heirsOf } from '../engine/systems/score'
import { firmValue, invested, netWorth, totalDebt } from '../engine/util'
import { PLATES } from '../engine/plates'
import { platesOf } from './Plates'
import type { PastLife } from '../save/format'
import { useMemo, useState } from 'react'
import { heirSetup, heirsFor, type Life } from '../engine'
import { familyLine } from '../engine/heir'
import { doing, firstName, roleName, traitOf } from '../engine/systems/people'
import { birthSetup } from '../save/format'
import { money, short } from './format'
import { Row, Section, Sheet, Sure } from './parts'
import { act, begin, useGame } from './store'

/** Starts a life, after asking if that would end one you are in the middle of. */
function useStart(life: Life) {
  const { life: now } = useGame()
  const [next, setNext] = useState<(() => void) | null>(null)
  const busy = now && !now.dead && now.id !== life.id
  const ask = next && busy ? <Sure title="Start over?" yes="Start a new life" text={`${now.first} ${now.last} is ${now.age} and still going. Starting a new life replaces this one.`} onYes={next} onClose={() => setNext(null)} /> : null
  return { start: (go: () => void) => (busy ? setNext(() => go) : go()), ask }
}
/** The same start again: the same newborn, or the same grown kid on the same day. */
export function Again({ life }: { life: Life }) {
  const { start, ask } = useStart(life)
  const heirs = useMemo(() => heirsFor(life).length, [life])
  return <><button className={heirs ? 'ghost' : 'go'} onClick={() => start(() => begin(birthSetup(life.setup)))}>{life.setup.challenge ? 'Try it again' : life.setup.from ? `Start again as ${life.setup.first}` : 'New life, same setup'}</button>{ask}</>
}
/** Every child and grandchild whose life could be the next one. */
export function CarryOn({ life }: { life: Life }) {
  const [open, setOpen] = useState(false)
  const { start, ask } = useStart(life)
  const heirs = useMemo(() => heirsFor(life), [life])
  if (!heirs.length) return null
  const one = heirs.length === 1 ? heirs[0] : null
  const play = (id: string) => start(() => begin(heirSetup(life, id)))
  const line = (h: (typeof heirs)[number]) => `${roleName(h.person)}, ${h.person.age}. ${doing(h.person)}`
  return (
    <div className="actions carry">
      <button className="go" onClick={() => (one ? play(one.person.id) : setOpen(true))}>
        {one ? `Keep going as ${firstName(one.person)}` : 'Keep the family going'}<small>{one ? line(one) : `Pick up as ${heirs.slice(0, 2).map(h => firstName(h.person)).join(heirs.length > 2 ? ', ' : ' or ')}${heirs.length > 2 ? ` or ${heirs.length - 2 === 1 ? firstName(heirs[2].person) : `${heirs.length - 2} others`}` : ''}`}</small>
      </button>
      {open && <Sheet title="Whose life is next?" onClose={() => setOpen(false)}>
        <p className="note">They start where they are now, with the job, schooling and family they have, and whatever you left them.</p>
        <div className="list">{heirs.map(h => <button key={h.person.id} onClick={() => { setOpen(false); play(h.person.id) }}><span>{h.person.name}<small>{line(h)}{h.share && h.person.age < 18 ? ' · Trust until 18' : ''}</small></span><b>{h.share > 0 ? money(h.share) : ''}</b></button>)}</div>
      </Sheet>}
      {ask}
    </div>
  )
}

export function Will({ life }: { life: Life }) {
  const [open, setOpen] = useState(false)
  const [percent, setPercent] = useState(life.spousePercent)
  const shares = heirsOf({ ...life, spousePercent: percent })
  return <>
    <button className="ghost gapup" onClick={() => setOpen(true)}>My will</button>
    {open && <Sheet title="My will" onClose={() => setOpen(false)} foot={
      <button className="go" onClick={() => { setOpen(false); act({ t: 'will', percent }) }}>Sign my will</button>
    }>
      <Section title="Share for my spouse">
        <div className="chips">{HEIRS.will.map(n => <button key={n} aria-pressed={percent === n} className={percent === n ? 'on' : ''} onClick={() => setPercent(n)}>{n}%</button>)}</div>
        <p className="note">My children split the other {100 - percent}%. If one dies first, their children take their share. Under 18, money waits in trust.</p>
        <p className="note">Without children, my spouse gets it all. Without a spouse, it all goes to my children. With neither, parents and siblings inherit.</p>
      </Section>
      <Section title="If I died today" aside={short(Math.max(0, netWorth(life)))}>
        <Estate life={life} />
        {shares.map(({ person, share, firm }) => <Row key={person.id} label={person.name} note={firm ? `${roleName(person)}. Gets ${life.career.job!.employer}, worth ${money(firm)}` : roleName(person)} value={money(share)} />)}
        {!shares.length && <p className="note">No surviving family would inherit today.</p>}
      </Section>
    </Sheet>}
  </>
}

export function Estate({ life }: { life: Life }) {
  const business = firmValue(life)
  return <>
    {business > 0 && <Row label="Business" note={successorOf(life) ? `Goes to ${firstName(successorOf(life)!)}, who works in it` : 'Sold unless one of my children wants it'} value={money(business)} />}
    {invested(life) > 0 && <Row label="Investments" note="Included in the estate" value={money(invested(life))} />}
    {totalDebt(life) > 0 && <Row label="Debts" note="Paid first. Family never owes the difference." value={money(totalDebt(life))} />}
  </>
}

export const familyName = (life: Life) => familyLine(life)[0]?.name ?? `${life.first} ${life.last}`

// Early family saves only recorded a name, age, and score for each ancestor.
function rootId(life: Life, past: PastLife[]) {
  const root = familyLine(life)[0]
  if (!root) return life.id
  return root.id ?? past.find(p => p.name === root.name && p.age === root.age && p.score === root.score)?.id ?? JSON.stringify(root)
}

export function FamilyLine({ life }: { life: Life }) {
  const { past } = useGame()
  const line = familyLine(life)
  const root = rootId(life, past)
  const family = past.filter(p => rootId(p.life, past) === root)
  const richest = family.reduce<PastLife | undefined>((a, b) => !a || a.netWorth < b.netWorth ? b : a, undefined)
  const oldest = family.reduce<PastLife | undefined>((a, b) => !a || a.age < b.age ? b : a, undefined)
  const from = life.setup.from
  const current = { id: life.id, name: `${life.first} ${life.last}`, age: life.age, score: life.dead?.score, title: life.dead?.topTitle ?? life.career.job?.title ?? (life.edu.k12 || life.edu.current ? 'Student' : 'No current job'), net: life.dead?.finalNet ?? netWorth(life), plate: '' }
  return <Section title="Family tree" aside={`Generation ${line.length + 1}`}>
    {from && <Row label={traitOf(from.me).name} note={traitOf(from.me).line} value="Personality" />}
    {from && life.age < 18 && <Row label="Raising me" value={life.people.filter(p => p.alive && (p.role === 'mother' || p.role === 'father')).map(firstName).join(' & ') || 'My aunt'} />}
    {[...line, current].map((a, i) => {
      const saved = family.find(p => a.id ? p.id === a.id : p.name === a.name && p.age === a.age && p.score === a.score)
      const plate = a.plate || (saved && PLATES.find(p => platesOf(saved).includes(p.id))?.plate)
      const worth = a.net ?? saved?.netWorth
      const status = a === current && !life.dead ? `Age ${a.age}` : `Died at ${a.age}`
      return <Row key={i} label={`${i + 1}. ${a.name}`} note={`${status} · ${a.title}${plate ? ' · Plate ' + plate : ''}`} value={worth == null ? 'Unknown' : short(worth)} />
    })}
    {richest && oldest && <>
      <Row label="Richest" note={richest.name} value={short(richest.netWorth)} />
      <Row label="Longest-lived" note={oldest.name} value={oldest.age} />
    </>}
  </Section>
}
