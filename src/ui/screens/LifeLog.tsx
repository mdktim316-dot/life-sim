import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Life, LogEntry } from '../../engine'
import { canSitCpa, cpaDone, examsComplete } from '../../engine/careers/accounting'
import { matchTerms } from '../../engine/systems/money'
import { canStudyMcat, testAhead, testInfo } from '../../engine/systems/school'
import { icons } from '../icons'
import { money, short } from '../format'
import { gradeName } from '../../engine/systems/child'
import { onPath } from '../../engine/paths'
import { promotionStanding } from '../../engine/standing'
import { firstPerson, headline } from '../../engine/voice'
import { open, useGame, type PageId } from '../store'

/** Things worth a tap before the year goes by. Two at most, most urgent first. They sit at the end of the log, so they never cover it. */
function nudges(life: Life): { text: string; page: PageId; arg?: string }[] {
  const out: { text: string; page: PageId; arg?: string }[] = []
  const { career, edu, money: m } = life
  const fresh = (k: string) => !(k in life.memory.flags)
  if (!career.job && !edu.current && !edu.k12 && !career.retired && life.age >= 18) out.push({ text: career.openings.length ? `You have no job. See ${career.openings.length} openings` : 'You have no job', page: career.openings.length ? 'jobs' : 'work' })
  const late = m.loans.find(l => l.kind === 'home' && l.missed > 0)
  const lateHome = late && life.homes.find(h => h.loanId === late.id)
  if (lateHome) out.push({ text: `You could lose the ${lateHome.name.replace(/^The /, '')}. Look at your options`, page: 'house', arg: lateHome.id })
  if (promotionStanding(life)?.standing.status === 'ready') out.push({ text: 'You can ask for a promotion', page: 'work' })
  if (life.age === 17 && edu.k12 && !edu.offers.length) out.push({ text: 'College applications are open', page: 'colleges', arg: 'university' })
  if (life.age === 16 && edu.k12 && edu.sat === null) out.push({ text: 'You can take the SAT', page: 'school' })
  if (life.age === 11 && edu.k12 && edu.study === 'coast' && fresh('study_seen')) out.push({ text: 'Decide how hard you work in school', page: 'school' })
  if (edu.premed && edu.mcat === null && canStudyMcat(life) && !edu.studyMcat) out.push({ text: 'You can study for the MCAT this year', page: 'school' })
  const test = testAhead(life)?.test
  if (test && !edu.tests[test] && edu.studyTest !== test) out.push({ text: `You can study for the ${testInfo(test).name} this year`, page: 'school' })
  if (onPath(life, 'accounting') && career.job && canSitCpa(life) && !cpaDone(life) && !examsComplete(life) && (career.cpa.study === 'none' || !career.cpa.sections.length)) out.push({ text: 'Plan your CPA exams', page: 'work' })
  const broken = life.homes.find(h => h.issue && m.cash >= h.issueCost)
  if (broken) out.push({ text: `The ${broken.name.replace(/^The /, '')} needs a repair`, page: 'house', arg: broken.id })
  const match = matchTerms(life)
  if (career.job && match.rate > 0 && m.save.k401 < match.upTo - 0.001) out.push({ text: 'You are leaving part of your 401(k) match behind', page: 'invest' })
  if (m.card > 2500 && m.cash > m.card) out.push({ text: 'You could pay off your credit card', page: 'loans' })
  return out.slice(0, 2)
}
/** One line under each year: what came in and which way you moved. */
function Recap({ life, age, quiet }: { life: Life; age: number; quiet: boolean }) {
  const i = life.snapshots.findIndex(s => s.age === age)
  if (i < 1) return quiet ? <li className="recap">{age < 5 ? 'A quiet year at home.' : 'A quiet year.'}</li> : null
  // Nobody tracks a ten year old's net worth
  if (age < 18) return quiet ? <li className="recap">{age < 5 ? 'A quiet year at home.' : `${gradeName(age)}. A quiet year.`}</li> : null
  const [now, prev] = [life.snapshots[i], life.snapshots[i - 1]]
  const change = now.netWorth - prev.netWorth
  const size = Math.abs(change)
  return <li className="recap">{quiet && 'A quiet year. '}{now.income > 0 && <>I earned {short(now.income)}. </>}My net worth went <b className={change < 0 ? 'bad' : 'good'}>{change < 0 ? 'down' : 'up'} {size < 1e5 ? money(size) : short(size)}</b>{now.phase === 'recession' ? ' in a recession' : ''}.</li>
}
/** One line in your own words. If there is more to the story, a tap opens it. */
function Entry({ e }: { e: LogEntry }) {
  const [all, setAll] = useState(false)
  const [line, rest] = headline(firstPerson(e.text), e.title ? 88 : 104)
  const more = !!(rest || e.pick || (e.fx && e.title))
  const body = <>{e.title && <b>{firstPerson(e.title).replace(/\.$/, '')}. </b>}{line}</>
  if (!more) return <li className={e.kind}><p>{body}</p></li>
  return (
    <li className={`${e.kind} opens`}>
      <button aria-expanded={all} onClick={() => setAll(!all)}><p>{body}{all && rest ? ` ${rest}` : ''}</p>
        {all && e.pick && <span className="chose">My choice: {firstPerson(e.pick)}</span>}
        {all && e.fx && <span className="effects">{e.fx.map(f => <i key={f}>{f}</i>)}</span>}
      </button>
    </li>
  )
}
/** Every year of your life, oldest first. It jumps to the new year when you age up, and to the newest line when you do something. */
export function LifeLog({ life }: { life: Life }) {
  const { fresh } = useGame()
  const now = useRef<HTMLElement>(null)
  const count = useRef(life.log.length)
  const years = useMemo(() => {
    const out: { age: number; list: LogEntry[] }[] = []
    for (const e of life.log) {
      if (out.at(-1)?.age !== e.age) out.push({ age: e.age, list: [] })
      out.at(-1)!.list.push(e)
    }
    if (out.at(-1)?.age !== life.age) out.push({ age: life.age, list: [] })
    // Biggest news first. What you did on your own after that stays in order
    for (const y of out) if (y.list.some(e => e.rank)) y.list = [...y.list.filter(e => e.rank).sort((a, b) => a.rank! - b.rank!), ...y.list.filter(e => !e.rank)]
    return out
  }, [life.log.length, life.age])
  useLayoutEffect(() => {
    // The whole new year if it fits, or its heading and the biggest news if it doesn't
    const box = now.current?.parentElement
    if (box) now.current!.scrollIntoView({ block: now.current!.offsetHeight > box.clientHeight ? 'start' : 'end' })
    count.current = life.log.length
  }, [life.age, fresh, life.id])
  useLayoutEffect(() => {
    if (life.log.length > count.current) now.current?.scrollIntoView({ block: 'end' })
    count.current = life.log.length
  }, [life.log.length])
  const stress = life.stats.stress
  return (
    <main className="log" aria-live="polite">
      {years.map((y, i) => (
        <section key={y.age} ref={i === years.length - 1 ? now : undefined} className={i === years.length - 1 ? 'now' : ''}>
          <h2>Age {y.age}</h2>
          <ul>{y.list.map((e, j) => <Entry key={j} e={e} />)}<Recap life={life} age={y.age} quiet={!y.list.length} /></ul>
          {i === years.length - 1 && <>
            {stress > 74 && <p className="warnline">Stress is at {Math.round(stress)}. Years like this cost you your health.</p>}
            {nudges(life).map(n => <button key={n.text} className="nudge" onClick={() => open(n.page, n.arg)}><span>{n.text}</span>{icons.next}</button>)}
          </>}
        </section>
      ))}
    </main>
  )
}
