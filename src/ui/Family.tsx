// Picking up a child or grandchild once a life is over, and the people who came before.
import { useMemo, useState } from 'react'
import { heirSetup, heirsFor, type Life } from '../engine'
import { familyLine } from '../engine/heir'
import { doing, firstName, roleName } from '../engine/systems/people'
import { birthSetup } from '../save/format'
import { money } from './format'
import { Row, Section, Sheet, Sure } from './parts'
import { begin, useGame } from './store'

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
        <div className="list">{heirs.map(h => <button key={h.person.id} onClick={() => { setOpen(false); play(h.person.id) }}><span>{h.person.name}<small>{line(h)}</small></span><b>{h.share > 0 ? money(h.share) : ''}</b></button>)}</div>
      </Sheet>}
      {ask}
    </div>
  )
}
export function FamilyLine({ life }: { life: Life }) {
  const line = familyLine(life)
  if (!line.length) return null
  return <Section title="Before you" aside={`Generation ${line.length + 1}`}>{[...line].reverse().map((a, i) => <Row key={i} label={a.name} note={`Lived to ${a.age}. ${a.title}`} value={a.score} />)}</Section>
}
