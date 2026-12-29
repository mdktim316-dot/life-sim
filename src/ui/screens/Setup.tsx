import { useState } from 'react'
import { expectedGpa, randomSetup, statsLeft, type Pronoun, type Setup, type Wealth } from '../../engine'
import { MAJORS, SCHOOL_TYPES, balance, cityById, majorById } from '../../engine/data'
import { cityOptions } from '../../engine/systems/career'
import { icons } from '../icons'
import { Pick, Row, Section, Slide, Toggle } from '../parts'
import { PRONOUN, money, plural } from '../format'
import { begin, go, newSeed, toast } from '../store'

const start = balance({ difficulty: 'normal' }).start
const STAT = { smarts: ['Smarts', 'Grades, exams and hard jobs'], discipline: ['Discipline', 'Studying, saving and reviews'], looks: ['Looks', 'First impressions'], health: ['Health', 'How long you last'] } as const

export function SetupScreen({ mode }: { mode: Setup['mode'] }) {
  const [s, setS] = useState<Setup>(() => randomSetup(mode, newSeed()))
  const put = (patch: Partial<Setup>) => setS({ ...s, ...patch })
  const left = statsLeft(s)
  const major = majorById(s.major ?? 'economics')
  const apply = s.apply ?? []
  const wantsCollege = mode === 'grad' || s.path === 'college'
  const ready = s.first.trim() && s.last.trim() && left >= 0
  return (
    <div className="screen">
      <header className="top"><button className="icon" aria-label="Back" onClick={() => go('title')}>{icons.back}</button><h1>{mode === 'grad' ? 'New grad, age 22' : 'Your life at 18'}</h1><button className="surprise" onClick={() => setS(randomSetup(mode, newSeed()))}>{icons.dice} Surprise me</button></header>
      <main className="page">
        <Section title="Who you are">
          <div className="two">
            <label className="field"><span>First name</span><input id="first" value={s.first} maxLength={18} autoComplete="off" onChange={e => put({ first: e.target.value })} /></label>
            <label className="field"><span>Last name</span><input id="last" value={s.last} maxLength={22} autoComplete="off" onChange={e => put({ last: e.target.value })} /></label>
          </div>
          <Pick label="Pronouns" value={s.pronoun} onPick={pronoun => put({ pronoun })} options={(Object.keys(PRONOUN) as Pronoun[]).map(id => ({ id, label: PRONOUN[id] }))} />
          <label className="field"><span>City</span><select id="city" value={s.city} onChange={e => put({ city: e.target.value })}>{cityOptions().map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}</select></label>
          <p className="note">{{ low: 'Cheap to live in. Pay runs a little lower.', average: 'Average costs and pay.', high: 'Expensive. Pay runs higher, and rent more so.' }[cityById(s.city).level]}</p>
        </Section>
        <Section title="Your family">
          <Pick label="Family money" value={s.wealth} onPick={(wealth: Wealth) => put({ wealth })} options={[
            { id: 'low', label: 'Low', detail: 'Money was always tight. More financial aid, no safety net.' },
            { id: 'modest', label: 'Modest', detail: 'They got by. Some aid, a little help.' },
            { id: 'middle', label: 'Middle', detail: 'One repair bill at a time. Some help with school.' },
            { id: 'comfortable', label: 'Upper', detail: 'They can cover most of college, and you get little aid.' },
            { id: 'wealthy', label: 'Rich', detail: 'School is paid for and doors open early. Not a normal life.' },
          ]} />
        </Section>
        <Section title="What you are like" aside={left === 0 ? 'All points used' : left > 0 ? `${plural(left, 'point')} left` : `${-left} over`}>
          {(Object.keys(STAT) as (keyof typeof STAT)[]).map(k => (
            <Slide live key={k} label={STAT[k][0]} note={STAT[k][1]} value={s.stats[k]} min={start.statMin} max={start.statMax} step={1} show={String} onSet={v => put({ stats: { ...s.stats, [k]: Math.min(v, Math.max(s.stats[k], s.stats[k] + left)) } })} />
          ))}
        </Section>
        {mode === 'eighteen' && (
          <Section title="After high school">
            <Pick label="Path" value={s.path ?? 'college'} onPick={path => put({ path })} options={[
              { id: 'college', label: 'College', detail: 'Four years, some debt, and the widest set of doors. Or start at community college for less.' },
              { id: 'trade', label: 'Trade', detail: 'Apprentice electrician. Paid from day one, a license in four years, no tuition.' },
              { id: 'work', label: 'Work', detail: 'Straight into a job. You can go back to school at any age.' },
              { id: 'dropout', label: 'Drop out', detail: 'Leave without the diploma. The hardest start in the game. A GED can fix part of it.' },
            ]} />
            {s.path === 'college' && <>
              <h3>Where you apply, first choice first</h3>
              <div className="list">{SCHOOL_TYPES.map(t => {
                const i = apply.indexOf(t.id)
                return <button key={t.id} aria-pressed={i >= 0} onClick={() => put({ apply: i >= 0 ? apply.filter(a => a !== t.id) : [...apply, t.id] })}><span>{t.name}<small>{money(t.budget)} a year before aid</small></span><b>{i >= 0 ? `#${i + 1}` : ''}</b></button>
              })}</div>
              <p className="note">Community college always says yes, so you end up there if nobody else does.</p>
            </>}
          </Section>
        )}
        {wantsCollege && (
          <Section title={mode === 'grad' ? 'Your degree' : 'Your major'}>
            {mode === 'grad' && <Pick label="School" value={s.schoolType as 'in_state'} onPick={schoolType => put({ schoolType })} options={[
              { id: 'in_state', label: 'In-state', detail: 'A solid public school with a huge alumni base.' },
              { id: 'out_state', label: 'Out-of-state', detail: 'A bigger name, a few states away.' },
              { id: 'private', label: 'Private', detail: 'Smaller classes, a tighter network.' },
              { id: 'ivy', label: 'Ivy-level', detail: 'Opens a few elite doors. For most jobs, your major still matters more.' },
            ]} />}
            <label className="field"><span>Major</span><select id="major" value={s.major} onChange={e => put({ major: e.target.value })}>{MAJORS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <Row label="What it pays" note="Middle pay early on, then mid-career" value={`${money(major.early)} / ${money(major.mid)}`} />
            <Row label={mode === 'grad' ? 'Your likely GPA' : 'Likely GPA'} note="From your smarts, discipline and how hard the major is" value={expectedGpa(s).toFixed(2)} />
          </Section>
        )}
        {mode === 'grad' && (
          <Section title="What you have">
            <Slide live label="Savings" value={s.cash ?? 0} max={20000} step={500} show={money} onSet={cash => put({ cash })} />
            <Slide live label="Student loans" value={s.loans ?? 0} max={120000} step={1000} show={money} note="The typical graduate with debt owes around $30,000. Anything past the $31,000 federal limit is private." onSet={loans => put({ loans })} />
            <Toggle label="You own a car" note="A 2005 Honda Civic. It starts every morning." on={!!s.carId} onSet={v => put({ carId: v ? 'civic_2005' : null })} />
            <Toggle label="You took the pre-med classes" note="And the MCAT. Medical school is on the table right away." on={!!s.premed} onSet={premed => put({ premed })} />
          </Section>
        )}
      </main>
      <footer className="bottom"><button className="go" disabled={!ready} onClick={() => {
        if (mode === 'eighteen' && s.path === 'college' && !apply.length) return toast('Pick at least one school to apply to.')
        begin({ ...s, first: s.first.trim(), last: s.last.trim() })
      }}>{ready ? `Start ${s.first.trim()}'s life` : left < 0 ? 'Too many points spent' : 'Add a name first'}</button></footer>
    </div>
  )
}
