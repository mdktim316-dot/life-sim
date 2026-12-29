import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Life, LogEntry, Stats } from '../../engine'
import { canSitCpa, cpaDone, examsComplete } from '../../engine/careers/accounting'
import { matchTerms } from '../../engine/systems/money'
import { canStudyMcat } from '../../engine/systems/school'
import { icons } from '../icons'
import { Bar } from '../parts'
import { money, short } from '../format'
import { act, showTab, useGame, type Tab } from '../store'

/** Things worth a tap before the year goes by. Two at most, most urgent first. */
function nudges(life: Life): { text: string; tab: Tab }[] {
  const out: { text: string; tab: Tab }[] = []
  const { career, edu, money: m } = life
  if (!career.job && !edu.current && !career.retired) out.push({ text: career.openings.length ? `You have no job. See ${career.openings.length} openings` : 'You have no job', tab: 'career' })
  if (edu.current && edu.current.year === 1 && edu.current.gpaYears === 0) out.push({ text: 'Decide how you will spend this school year', tab: 'career' })
  if (edu.premed && edu.mcat === null && canStudyMcat(life) && !edu.studyMcat) out.push({ text: 'You can study for the MCAT this year', tab: 'career' })
  if (canSitCpa(life) && !cpaDone(life) && !examsComplete(life) && career.job && ['public_tax', 'public_audit', 'industry_accounting'].includes(career.job.careerId) && (career.cpa.study === 'none' || !career.cpa.sections.length)) out.push({ text: 'Plan your CPA exams', tab: 'career' })
  const match = matchTerms(life)
  if (career.job && match.rate > 0 && m.save.k401 < match.upTo - 0.001) out.push({ text: 'You are leaving part of your 401(k) match behind', tab: 'money' })
  if (m.card > 2500 && m.cash > m.card) out.push({ text: 'You could pay off your credit card', tab: 'money' })
  if (!m.goals.length && life.turn >= 1 && life.turn <= 12 && !edu.current) out.push({ text: 'Set yourself a goal. They count at the end', tab: 'money' })
  return out.slice(0, 2)
}
const STATS: { key: keyof Stats; label: string; icon: keyof typeof icons }[] = [
  { key: 'health', label: 'Health', icon: 'health' }, { key: 'happiness', label: 'Happiness', icon: 'happiness' }, { key: 'smarts', label: 'Smarts', icon: 'smarts' }, { key: 'looks', label: 'Looks', icon: 'looks' },
]
/** One line under each year: what came in and which way you moved. */
function Recap({ life, age }: { life: Life; age: number }) {
  const i = life.snapshots.findIndex(s => s.age === age)
  if (i < 1) return null
  const [now, prev] = [life.snapshots[i], life.snapshots[i - 1]]
  const change = now.netWorth - prev.netWorth
  const size = Math.abs(change)
  return <li className="recap">{now.income > 0 && <>Earned {short(now.income)}. </>}Net worth <b className={change < 0 ? 'bad' : 'good'}>{change < 0 ? 'down' : 'up'} {size < 1e5 ? money(size) : short(size)}</b>{now.phase === 'recession' ? ' in a recession' : ''}.</li>
}
const Entry = ({ e }: { e: LogEntry }) => (
  <li className={e.kind}>
    {e.title && <b>{e.title}</b>}
    {e.pick && <span className="chose">You chose: {e.pick}</span>}
    <p>{e.text}</p>
  </li>
)
export function LifeScreen({ life }: { life: Life }) {
  const { fresh } = useGame()
  const end = useRef<HTMLElement>(null)
  const years = useMemo(() => {
    const out: { age: number; list: LogEntry[] }[] = []
    for (const e of life.log) {
      if (out.at(-1)?.age !== e.age) out.push({ age: e.age, list: [] })
      out.at(-1)!.list.push(e)
    }
    if (out.at(-1)?.age !== life.age) out.push({ age: life.age, list: [] })
    return out
  }, [life.log.length, life.age])
  useLayoutEffect(() => { end.current?.scrollIntoView({ block: 'start' }) }, [life.age, fresh])
  const stress = life.stats.stress
  return (
    <>
      <main className="log" aria-live="polite">
        {years.map((y, i) => (
          <section key={y.age} ref={i === years.length - 1 ? end : undefined} className={i === years.length - 1 ? 'now' : ''}>
            <h2><span>{y.age}</span></h2>
            <ul>{y.list.length ? y.list.map((e, j) => <Entry key={j} e={e} />) : <li className="info"><p>A quiet year. Nothing you would tell a story about.</p></li>}<Recap life={life} age={y.age} /></ul>
          </section>
        ))}
      </main>
      <div className="dock">
        {nudges(life).map(n => <button key={n.text} className="nudge" onClick={() => showTab(n.tab)}><span>{n.text}</span>{icons.next}</button>)}
        <div className="stats">
          {STATS.map(s => <button key={s.key} onClick={() => showTab('you')} aria-label={`${s.label} ${Math.round(life.stats[s.key])} of 100`}>{icons[s.icon]}<span><small>{s.label}</small><Bar value={life.stats[s.key]} tone={life.stats[s.key] < 30 ? 'low' : ''} /></span></button>)}
        </div>
        {stress > 74 && <p className="warnline">Stress is at {Math.round(stress)}. Years like this cost you your health.</p>}
        <button className="ageup" onClick={() => act({ t: 'age' })}>Age up <span>to {life.age + 1}</span></button>
      </div>
    </>
  )
}
