import type { Life } from '../../engine'
import { FIELDS, LADDERS, SPECIALTIES, TRACKS, careerById } from '../../engine/data'
import { branches, browsable, careerName, fieldOf, ladder, type Rung } from '../../engine/ladder'
import { onPath } from '../../engine/paths'
import { canSitCpa } from '../../engine/careers/accounting'
import { CpaPanel } from './WorkScreen'
import { EmployerLadders } from './AeroScreen'
import { bestLevel } from '../../engine/standing'
import { Details, MenuRow, Needs, Page, Row, Section, Status, statusWord } from '../parts'
import { short } from '../format'
import { icons, iconOf } from '../icons'
import { trackWords } from '../../engine/systems/tracks'
import { act, open } from '../store'

const range = (p: [number, number]) => (Math.round(p[0] / 1000) === Math.round(p[1] / 1000) ? short(p[0]) : `${short(p[0])} to ${short(p[1])}`)

/** Every career in the game by field. Open to anyone at any age. */
export function LaddersScreen({ life }: { life: Life }) {
  const all = browsable(life)
  return (
    <Page title="Career Ladders">
      {FIELDS.map(f => {
        const list = all.filter(c => LADDERS[c.id].field === f.id)
        return list.length > 0 && (
          <section key={f.id} className="fieldgroup">
            <h2>{f.name}</h2>
            <nav className="menulist">
              {list.map(def => {
                const here = life.career.job?.careerId === def.id
                const rungs = ladder(life, def.id)
                const top = rungs[rungs.length - 1]
                return <MenuRow key={def.id} icon={iconOf(LADDERS[def.id].icon)} title={careerName(life, def.id)} note={`Up to ${top.title.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}, ${top.open ? 'with no ceiling' : short(top.pay![1])}`} tag={here ? 'You' : undefined} onClick={() => open('ladder', def.id)} />
              })}
            </nav>
          </section>
        )
      })}
    </Page>
  )
}

const WORD: Record<Rung['state'], string> = { done: 'Done', here: 'You are here', next: 'Next', open: 'You could start here', ahead: '' }
/** One career, bottom rung first: what each step is called, what it pays, how long it takes and what it asks for. */
export function LadderScreen({ life, id }: { life: Life; id: string }) {
  const def = careerById(id)
  const rungs = ladder(life, id)
  const ways = branches(life, id)
  const best = bestLevel(life, def)
  const job = life.career.job
  const here = job?.careerId === id
  const openings = life.career.openings.filter(o => o.careerId === id && o.status === 'open')
  const direct = LADDERS[id].direct && !here
  const shop = def.selfEmployed && !here
  const tracks = TRACKS.filter(t => t.careers.includes(id))
  const outside = rungs.filter(r => r.outside.length && r.level! > 0)
  return (
    <Page title={careerName(life, id)} aside={fieldOf(id).name} foot={shop ? <button className="go wide" onClick={() => open('business', id)}>What it takes to open one</button> : direct && best.standing.status === 'ready' && !life.edu.k12 && life.age >= 17 ? <button className="go wide" onClick={() => act({ t: 'startCareer', careerId: id })}>{id === 'electrician' ? 'Start as an apprentice' : 'Sign up'}</button> : !here && openings.length > 0 && best.standing.status !== 'no' ? <button className="go wide" onClick={() => open('jobs')}>See this year's openings</button> : undefined}>
      <p className="note pad">{def.blurb}</p>
      <ol className="rungs">
        {rungs.map(r => (
          <li key={r.key} className={r.state}>
            <i>{r.state === 'done' ? icons.check : null}</i>
            <div>
              <header><b>{r.title}</b>{r.pay && <span>{r.open ? `${short(r.pay[0])} and up` : range(r.pay)}</span>}</header>
              <small>{r.years}{WORD[r.state] && <em>{WORD[r.state]}</em>}</small>
              {r.state === 'next' && r.standing ? <Needs s={r.standing} /> : r.rules.length > 0 && r.state !== 'done' && r.state !== 'here' && <p>{r.rules.join('. ')}.</p>}
            </div>
          </li>
        ))}
      </ol>
      {LADDERS[id].field === 'accounting' && !onPath(life, 'accounting') && canSitCpa(life) && <CpaPanel life={life} />}
      {(id === 'aerospace' || id === 'aerospace_mgmt') && <EmployerLadders life={life} path={id} />}
      {!here && best.standing.status !== 'ready' && <Section title="To get your foot in the door" aside={<Status s={best.standing} />}><Needs s={best.standing} /></Section>}
      {id === 'medicine' && <Section title="Specialties">{SPECIALTIES.map(s => <Row key={s.id} label={s.name} note={`${s.years} years of residency`} value={short(s.pay)} />)}</Section>}
      {tracks.length > 0 && <Details label={id === 'medicine' ? 'Where doctors go after residency' : 'What you can specialize in'}>{tracks.map(t => <div key={t.id} className="wayin"><b>{t.name}</b><small>{t.blurb} {trackWords(t)}.{t.exits.length > 0 && ` Leads to ${[...new Set(t.exits.map(x => careerById(x.to).name.toLowerCase()))].join(', ')}.`}</small></div>)}</Details>}
      {ways.length > 0 && <Section title="Where people branch off"><nav className="menulist flat">{ways.map((w, i) => <MenuRow key={i} icon={iconOf(LADDERS[w.careerId].icon)} title={w.to} note={<>From {w.from.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}. {w.why}. <Status s={w.standing} /></>} onClick={() => open('ladder', w.careerId)} />)}</nav></Section>}
      {outside.length > 0 && <Details label="Coming in from outside">{outside.map(r => <div key={r.key} className="wayin"><b>{r.title}</b>{r.outside.map((s, i) => <small key={i}>{s.needs.map(n => (n.need === 'Yes' ? n.label : `${n.label}: ${n.need}`)).join(', ')}. <Status s={s} word={statusWord(s)} /></small>)}</div>)}</Details>}
    </Page>
  )
}
