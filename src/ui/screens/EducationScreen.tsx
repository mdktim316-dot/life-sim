import { useState } from 'react'
import type { Life } from '../../engine'
import { EDUCATION, careerById, type EducationKind } from '../../engine/data'
import { costQuote, offersOpen, schoolBlock, schoolsFor, yearsLeft } from '../../engine/systems/school'
import { entryStanding } from '../../engine/standing'
import type { Standing } from '../../engine/req'
import { MenuRow, Needs, Page, Row, Sheet, Status } from '../parts'
import { EDU, short } from '../format'
import { iconOf } from '../icons'
import { onPath } from '../../engine/paths'
import { act, open } from '../store'

interface Look { years: string; cost: string; standing: Standing | null; block: string | null; got: boolean }
/** Years, cost and where you stand, using the school in the group that asks for the least. */
export function lookAt(life: Life, k: EducationKind): Look {
  if (k.start) {
    const s = entryStanding(life, careerById(k.start), 0)
    return { years: '4 years', cost: 'Paid while you learn', standing: s, block: life.career.job?.careerId === k.start ? 'You are doing this now' : null, got: life.career.licenses.includes('journeyman') }
  }
  const list = schoolsFor(life, k.programs)
  if (!list.length) return { years: '', cost: '', standing: null, block: null, got: false }
  const rank = { ready: 2, close: 1, no: 0 }
  const best = [...list].sort((a, b) => rank[b.standing.status] - rank[a.standing.status] || a.standing.needs.filter(n => !n.ok).length - b.standing.needs.filter(n => !n.ok).length || a.school.gpa - b.school.gpa)[0]
  const costs = list.map(x => costQuote(life, x.school.programId, x.school.name).you)
  const years = yearsLeft(life, best.school.programId)
  const got = life.edu.degrees.some(d => k.programs.includes(d.schoolType))
  return { years: `${years} year${years === 1 ? '' : 's'}`, cost: Math.min(...costs) < 100 ? 'Free for you' : `from ${short(Math.min(...costs))} a year`, standing: best.standing, block: schoolBlock(life, best.school), got }
}

/** Every kind of school there is, what it costs you and what it opens. */
export function EducationScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<EducationKind | null>(null)
  const seats = offersOpen(life)
  const look = pick && lookAt(life, pick)
  const here = (k: EducationKind) => !!life.edu.current && k.programs.includes(life.edu.current.programId)
  return (
    <Page title="Education" aside={life.edu.k12 ? undefined : EDU[life.edu.level]}>
      <nav className="menulist">
        {EDUCATION.map(k => {
          if (k.later) return <MenuRow key={k.id} dim icon={iconOf(k.icon)} title={k.name} note={k.detail} tag="Later" onClick={() => setPick(k)} />
          const l = lookAt(life, k)
          const yes = seats.some(o => k.programs.includes(o.programId))
          const ok = here(k) || l.got || yes || (l.standing?.status !== 'no' && !l.block)
          return <MenuRow key={k.id} dim={!ok} icon={iconOf(k.icon)} title={k.name} note={`${l.years}, ${l.cost}`} tag={here(k) ? 'You are here' : yes ? 'Accepted' : l.got ? 'Done' : undefined} onClick={() => setPick(k)} />
        })}
      </nav>
      {pick && look && (
        <Sheet title={pick.name} onClose={() => setPick(null)} foot={pick.later ? undefined : pick.start
          ? <button className="go" disabled={look.standing!.status !== 'ready' || !!look.block || !!life.edu.k12} onClick={() => { if (act({ t: 'startCareer', careerId: pick.start! })) setPick(null) }}>{look.block ?? (life.edu.k12 ? 'After high school' : 'Start an apprenticeship')}</button>
          : pick.id === 'medical' && !onPath(life, 'medicine') && life.age >= 14
            ? <><button className="ghost" onClick={() => open('colleges', pick.id)}>See the schools</button><button className="go" onClick={() => { if (act({ t: 'premed', value: true })) open('school') }}>I want to be a doctor</button></>
            : <button className="go" onClick={() => open('colleges', pick.id)}>See the schools</button>}>
          <p className="note">{pick.detail}{pick.id === 'medical' && !onPath(life, 'medicine') ? ` ${life.age < 14 ? 'You can choose this path from 14.' : life.edu.current || life.edu.k12 ? 'Choosing it adds the science classes and the MCAT to My School.' : 'The science classes cost $6,000 if you already finished college.'}` : ''}</p>
          {pick.later ? <p>Coming later.</p> : <>
            <Row label="Length" value={look.years} />
            <Row label="Cost to you" value={look.cost.replace(/^from/, 'From')} />
            {look.standing && !look.got && !here(pick) && <><h3>{look.standing.status === 'ready' ? 'You can get in' : 'What you still need'} <Status s={look.standing} /></h3><Needs s={look.standing.status === 'ready' ? look.standing : { ...look.standing, needs: look.standing.needs.filter(n => !n.ok) }} /></>}
            <h3>Jobs it opens</h3>
            <nav className="menulist flat">{pick.careers.map(id => <MenuRow key={id} title={careerById(id).name} note={`Starts as ${careerById(id).levels[0].title.toLowerCase()}`} onClick={() => open('ladder', id)} />)}</nav>
          </>}
        </Sheet>
      )}
    </Page>
  )
}
