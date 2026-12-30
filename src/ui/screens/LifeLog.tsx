import { active } from '../../engine/systems/pro'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Life, LogEntry } from '../../engine'
import { canSitCpa, cpaDone, examsComplete } from '../../engine/careers/accounting'
import { freeCash } from '../../engine/systems/budget'
import { matchTerms } from '../../engine/systems/money'
import { canStudyMcat, testAhead, testInfo } from '../../engine/systems/school'
import { icons } from '../icons'
import { money, short } from '../format'
import { gradeName } from '../../engine/systems/child'
import { onPath } from '../../engine/paths'
import { kindOf, openStanding, safePace } from '../../engine/firms'
import { promotionStanding } from '../../engine/standing'
import { mustLeave } from '../../engine/systems/nest'
import { moveInCost, rentals } from '../../engine/systems/rentals'
import { firstPerson, headline } from '../../engine/voice'
import { still } from '../Pop'
import { challengeLine } from '../Plates'
import { useScreen } from '../screen'
import { open, show, told, useGame, type PageId } from '../store'

/** Things worth a tap before the year goes by. Two at most, most urgent first. They sit at the end of the log, so they never cover it. */
function nudges(life: Life): { text: string; page: PageId; arg?: string }[] {
  const out: { text: string; page: PageId; arg?: string }[] = []
  const { career, edu, money: m } = life
  const fresh = (k: string) => !(k in life.memory.flags)
  if (!career.job && !edu.current && !edu.k12 && !career.retired && life.age >= 18 && !active(life)) out.push({ text: career.openings.length ? `You have no job. See ${career.openings.length} openings` : 'You have no job', page: career.openings.length ? 'jobs' : 'work' })
  if (life.housing === 'homeless') out.unshift({ text: moveInCost(life, rentals(life)[0]) ? `You have nowhere to live. ${money(m.cash)} saved of ${money(moveInCost(life, rentals(life)[0]))} for a room` : 'You have nowhere to live. The housing program will pay to move you in', page: 'home' })
  if (life.housing === 'couch') out.unshift({ text: 'The couch is yours for a year. Find a place', page: 'rent' })
  const by = mustLeave(life)
  if (by) out.unshift({ text: `You have to be out of your parents' house by ${by}. Find a place`, page: 'rent' })
  const late = m.loans.find(l => l.kind === 'home' && l.missed > 0)
  const lateHome = late && life.homes.find(h => h.loanId === late.id)
  if (lateHome) out.push({ text: `You could lose the ${lateHome.name.replace(/^The /, '')}. Look at your options`, page: 'house', arg: lateHome.id })
  if (career.job?.firm && (career.job.firm.opened?.turn === life.turn ? career.job.firm.opened.n : 0) < safePace(career.job.firm) && (['cash', 'loan'] as const).some(pay => openStanding(life, 1, pay).status === 'ready')) out.push({ text: `You are ready to open another ${kindOf(career.job.careerId).place}`, page: 'firm' })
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
  if ((career.job || career.retired) && !edu.current && freeCash(life) < -500) out.push({ text: 'You spend more than you make', page: 'assets' })
  if (m.card > 2500 && m.cash > m.card) out.push({ text: 'You could pay off your credit card', page: 'loans' })
  return out.slice(0, 2)
}
/** One line under each year: what came in and which way you moved. */
function Recap({ life, age, quiet, on }: { life: Life; age: number; quiet: boolean; on?: string }) {
  const i = life.snapshots.findIndex(s => s.age === age)
  if (i < 1) return quiet ? <li className={`recap ${on ?? ''}`}>{age < 5 ? 'A quiet year at home.' : 'A quiet year.'}</li> : null
  // Nobody tracks a ten year old's net worth
  if (age < 18) return quiet ? <li className={`recap ${on ?? ''}`}>{age < 5 ? 'A quiet year at home.' : `${gradeName(age)}. A quiet year.`}</li> : null
  const [now, prev] = [life.snapshots[i], life.snapshots[i - 1]]
  const change = now.netWorth - prev.netWorth
  const size = Math.abs(change)
  return <li className={`recap ${on ?? ''}`}>{quiet && 'A quiet year. '}{now.income > 0 && <>I earned {short(now.income)}. </>}My net worth went <b className={change < 0 ? 'bad' : 'good'}>{change < 0 ? 'down' : 'up'} {size < 1e5 ? money(size) : short(size)}</b>{now.phase === 'recession' ? ' in a recession' : ''}.</li>
}
/** One line in your own words. If there is more to the story, a tap opens it. */
function Entry({ e, on = '' }: { e: LogEntry; on?: string }) {
  const [all, setAll] = useState(false)
  const [line, rest] = headline(firstPerson(e.text), e.title ? 88 : 104)
  const more = !!(rest || e.pick || (e.fx && e.title))
  const why = e.why && <small className="because">Because {firstPerson(e.why).replace(/\.$/, '')}</small>
  const body = <>{e.title && <b>{firstPerson(e.title).replace(/\.$/, '')}. </b>}{line}</>
  if (!more) return <li className={`${e.kind} ${on}`}><p>{body}</p>{why}</li>
  return (
    <li className={`${e.kind} opens ${on}`}>
      <button aria-expanded={all} onClick={() => setAll(!all)}><p>{body}{all && rest ? ` ${rest}` : ''}</p>
        {why}
        {all && e.pick && <span className="chose">My choice: {firstPerson(e.pick)}</span>}
        {all && e.fx && <span className="effects">{e.fx.map(f => <i key={f}>{f}</i>)}</span>}
      </button>
    </li>
  )
}
interface Line { e: LogEntry; i: number }
interface Year { age: number; list: Line[] }
/** Years that are over never change, so they are drawn once. */
const Past = memo(({ y, life }: { y: Year; life: Life }) => (
  <section><h2>Age {y.age}</h2><ul>{y.list.map(({ e, i }) => <Entry key={i} e={e} />)}<Recap life={life} age={y.age} quiet={!y.list.length} /></ul></section>
), (a, b) => a.y.age === b.y.age && a.y.list.length === b.y.list.length && a.life.id === b.life.id)

/** How long a line gets before the next one lands. A busy year goes a little quicker. */
const pace = (lines: number) => Math.min(430, Math.max(170, 2600 / Math.max(1, lines)))
/** Every year of your life, oldest first. A new year is told one line at a time and the page follows it down. Nothing you just did can land out of sight. */
export function LifeLog({ life, tip }: { life: Life; tip?: string }) {
  const { telling, from, beat, result, pop, news } = useGame()
  const box = useRef<HTMLElement>(null)
  const now = useRef<HTMLElement>(null)
  const years = useMemo(() => {
    const out: Year[] = []
    life.log.forEach((e, i) => {
      if (out.at(-1)?.age !== e.age) out.push({ age: e.age, list: [] })
      out.at(-1)!.list.push({ e, i })
    })
    if (out.at(-1)?.age !== life.age) out.push({ age: life.age, list: [] })
    // Biggest news first. What you did on your own after that stays in order
    for (const y of out) if (y.list.some(x => x.e.rank)) y.list = [...y.list.filter(x => x.e.rank).sort((a, b) => a.e.rank! - b.e.rank!), ...y.list.filter(x => !x.e.rank)]
    return out
  }, [life.log.length, life.age, life.id])
  const year = years[years.length - 1]

  // ---- Telling the year ----
  const [said, setSaid] = useState(0)
  const [at, setAt] = useState(beat)
  if (at !== beat) { setAt(beat); setSaid(0) }
  useEffect(() => {
    if (!telling || pop || news !== null) return
    if (still()) return told()
    const next = year.list[said]
    const timer = setTimeout(() => {
      if (!next) return told()
      setSaid(said + 1)
      if (next.e.big && next.i >= from) show(next.i)
    }, said === 0 ? 420 : next ? pace(year.list.length) : 320)
    return () => clearTimeout(timer)
  }, [telling, said, pop, news, year])
  // A pop-up is still open: what it did shows up here once you close it
  const list = telling ? year.list.slice(0, said) : result ? year.list.filter(x => x.i < from) : year.list
  const isNew = (i: number) => i >= from

  // ---- Following it down ----
  const slide = useRef(0)
  const follow = () => {
    const [b, n] = [box.current, now.current]
    if (!b || !n) return
    cancelAnimationFrame(slide.current)
    const goal = () => {
      const bottom = b.scrollHeight - b.clientHeight
      const last = [...n.querySelectorAll<HTMLElement>('li.new')].at(-1)
      // The heading never slides off the top while the year is being told. After you do something, its line is what matters
      return Math.max(0, last && !telling ? Math.min(bottom, Math.max(n.offsetTop, last.offsetTop + last.offsetHeight + 90 - b.clientHeight)) : Math.min(bottom, n.offsetTop))
    }
    if (still()) { b.scrollTop = goal(); return }
    let y = b.scrollTop
    let last = performance.now()
    const tick = (t: number) => {
      const to = goal()
      y += (to - y) * (1 - Math.exp(-(t - last) / 110))
      last = t
      b.scrollTop = y
      if (Math.abs(to - y) > 0.6) slide.current = requestAnimationFrame(tick)
      else b.scrollTop = to
    }
    slide.current = requestAnimationFrame(tick)
  }
  // Opening the game starts at the newest year without the ride down
  useLayoutEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [life.id])
  useEffect(() => { if (!result) follow() }, [beat, said, telling, life.log.length, !!result, tip])
  useEffect(() => () => cancelAnimationFrame(slide.current), [])
  // Turning the phone or resizing the window keeps the newest year in view
  const { height, wide, side } = useScreen()
  useEffect(() => { if (box.current && now.current) box.current.scrollTop = Math.min(box.current.scrollHeight, now.current.offsetTop) }, [height, wide, side])
  const stress = life.stats.stress
  const dare = useMemo(() => challengeLine(life), [life])
  return (
    <main className="log" aria-live="polite" ref={box} onTouchMove={() => cancelAnimationFrame(slide.current)} onWheel={() => cancelAnimationFrame(slide.current)}>
      {years.slice(0, -1).map(y => <Past key={y.age} y={y} life={life} />)}
      <section key={year.age} ref={now} className="now">
        <h2>Age {year.age}</h2>
        <ul>
          {list.map(({ e, i }) => <Entry key={i} e={e} on={isNew(i) ? 'new' : ''} />)}
          {!telling && <Recap life={life} age={year.age} quiet={!year.list.length} on={from < life.log.length ? 'late' : ''} />}
        </ul>
        {!telling && <>
          {stress > 74 && <p className="warnline">Stress is at {Math.round(stress)}. Years like this cost you your health.</p>}
          {dare && <button className="nudge dare" onClick={() => open('profile')}><span>{dare}</span>{icons.next}</button>}
          {nudges(life).map(n => <button key={n.text} className="nudge" onClick={() => open(n.page, n.arg)}><span>{n.text}</span>{icons.next}</button>)}
        </>}
      </section>
    </main>
  )
}
