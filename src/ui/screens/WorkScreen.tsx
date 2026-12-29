import { useState } from 'react'
import type { Life, Opening } from '../../engine'
import { CAREERS, CPA, MALPRACTICE, RESIDENT_PAY, SPECIALTIES, balance, careerById, cityById, majorById, programName, specialtyById } from '../../engine/data'
import { effortOf, effortOptions, openingStanding, payBand, payTop, perfTarget, reviewWord } from '../../engine/systems/career'
import { bestLevel, promotionStanding, raiseStanding } from '../../engine/standing'
import { canSitCpa, choicePassed, cpaDone, cpaStanding, cpaStatus, examsComplete } from '../../engine/careers/accounting'
import { tradeStanding } from '../../engine/careers/trade'
import { gradSchools, schoolStanding } from '../../engine/systems/school'
import { freeHours } from '../../engine/systems/time'
import { bandPosition } from '../../engine/util'
import { Bar, Efforts, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status, Sure, Toggle } from '../parts'
import { EDU, money, pct, plural, short, signed, withArticle } from '../format'
import { act, open } from '../store'

const LICENSE: Record<string, string> = { cpa: 'CPA', physician: 'Physician', teaching: 'Teaching license', journeyman: 'Journeyman electrician', master_electrician: 'Master electrician' }
const strain = (n: number) => (n < 46 ? 'Calm' : n < 56 ? 'Normal' : n < 64 ? 'Demanding' : n < 72 ? 'Heavy' : 'Brutal')
const resident = (life: Life) => life.career.job?.careerId === 'medicine' && life.career.job.level === 0

export function WorkScreen({ life }: { life: Life }) {
  const [ask, setAsk] = useState<'quit' | 'retire' | null>(null)
  const { career, edu } = life
  const job = career.job
  const student = !!edu.k12 || !!edu.current
  const canRetire = !career.retired && !student && (life.age >= 50 || life.money.cash + life.money.brokerage + life.money.k401 + life.money.roth >= 750000)
  const left = Math.max(0, balance(life).work.maxApplications - career.applied)
  return (
    <Page title="Work">
      {job && <JobNow life={life} />}
      {!job && !student && <div className="hero small"><small>{career.retired ? 'Retired' : 'Between jobs'}</small><strong>{career.retired ? `Since ${career.retiredAge}` : 'Out of work'}</strong><span className="muted">{career.retired ? 'Your time is your own.' : career.unemployedYears ? `${plural(career.unemployedYears, 'year')} without a paycheck. Offers start a little lower after a gap.` : 'Look at what is open below.'}</span></div>}
      {!job && student && (
        <Section title="Part-time job">
          <Pick label="Part-time job" value={edu.hours} onPick={value => act({ t: 'hours', value })} options={[
            { id: 'none', label: 'None', detail: 'Your weeks are for school.' },
            { id: 'few', label: `${balance(life).school.jobHours.few} hours`, detail: 'Evenings and a weekend shift. Your grades will not notice.' },
            { id: 'lots', label: `${balance(life).school.jobHours.lots} hours`, detail: 'Real money for your age. Grades slip a little and stress goes up.' },
          ]} />
          <p className="note">{freeHours(life)} free hours a week left after this.</p>
        </Section>
      )}
      <nav className="menulist flat">
        {!edu.k12 && !career.retired && !resident(life) && <MenuRow title={job ? 'Look for a new job' : 'Job openings'} note={career.openings.length ? `${plural(career.openings.length, 'opening')} this year, ${plural(left, 'application')} left` : 'Nothing open this year'} onClick={() => open('jobs')} />}
        <MenuRow title="Career paths" note="What every career asks for, and where you stand" onClick={() => open('careers')} />
      </nav>
      {resident(life) && <p className="note pad">Residency is a contract. Other openings come back once you finish.</p>}
      {canSitCpa(life) && !cpaDone(life) && <CpaPanel life={life} />}
      <Section title="Record">
        <Row label="Education" value={edu.k12 ? 'In school' : EDU[edu.level]} />
        {edu.degrees.map((d, i) => <Row key={i} label={d.schoolName} note={`${d.major ? majorById(d.major).name : programName(d.schoolType)}, ${d.gpa.toFixed(2)} GPA`} value={`Age ${d.age}`} />)}
        {career.licenses.map(l => <Row key={l} label="License" value={LICENSE[l] ?? l} />)}
        {edu.internships.map(i => <Row key={i} label="Internship" value={{ banking: 'Investment banking', accounting: 'Accounting', finance: 'Corporate finance', teaching: 'Student teaching', field: 'Your field' }[i] ?? i} />)}
        {[...career.history].reverse().map((h, i) => <Row key={i} label={h.title} note={`${h.employer}. ${h.why}`} value={h.from === h.to ? `${h.from}` : `${h.from} to ${h.to}`} />)}
      </Section>
      <div className="exits">
        {canRetire && <button className="ghost" onClick={() => setAsk('retire')}>Retire</button>}
        {job && !resident(life) && <button className="link danger" onClick={() => setAsk('quit')}>Quit this job</button>}
      </div>
      {ask === 'quit' && <Sure title="Quit your job?" yes="Quit" text={`You walk away from ${money(job?.pay ?? 0)} a year with nothing lined up. If you want something better, you can apply while you still have this one.`} onYes={() => act({ t: 'quitJob' })} onClose={() => setAsk(null)} />}
      {ask === 'retire' && <Sure title={`Retire at ${life.age}?`} yes="Retire" text={`Your savings and any Social Security or pension have to carry you from here. You spent about ${money((life.money.sheet?.living ?? 0) + (life.money.sheet?.housing ?? 0) + (life.money.sheet?.cars ?? 0))} last year.`} onYes={() => act({ t: 'retire' })} onClose={() => setAsk(null)} />}
    </Page>
  )
}

function JobNow({ life }: { life: Life }) {
  const job = life.career.job!
  const def = careerById(job.careerId)
  const level = def.levels[job.level]
  const band = payBand(life, job.careerId, job.level, life.city, job.specialty)
  const effort = effortOptions(job.careerId)
  const now = effortOf(life)
  const up = promotionStanding(life)
  const raise = raiseStanding(life, payTop(life))
  const target = perfTarget(life)
  const exam = level.special === 'apprentice' ? tradeStanding(life, 'journeyman') : null
  const plainPay = !level.special && !def.selfEmployed
  return (
    <>
      <div className="hero small">
        <small>{def.selfEmployed ? 'Your own business' : job.employer}</small>
        <strong>{job.title}</strong>
        <span className="muted">{money(job.pay)} a year in {cityById(life.city).name}. {job.years ? `${plural(job.years, 'year')} here.` : 'Just started.'}</span>
      </div>
      <Section title="How hard you work" aside="Stays until you change it">
        <Efforts label={effort.title} value={life.career.effort} onPick={value => act({ t: 'effort', value })} options={effort.options.map(o => ({ id: o.id, label: o.label, big: String(Math.round(perfTarget(life, o.id))), under: `${o.hours} hours` }))} />
        <p className="note">{now?.detail}</p>
        <div className="readout">
          <div className="meter wide"><span>Performance</span><Bar value={life.career.perf} tone={life.career.perf < 30 ? 'low' : 'own'} /><b>{Math.round(life.career.perf)}, to {Math.round(target)}</b></div>
          <div className="meter wide"><span>Stress</span><Bar value={Math.max(0, (now?.stress ?? 0) + 12)} max={30} tone={(now?.stress ?? 0) > 8 ? 'low' : 'plain'} /><b>{signed(now?.stress ?? 0)} this year</b></div>
          <div className="meter wide"><span>Free time</span><Bar value={freeHours(life)} max={50} tone="own" /><b>{freeHours(life)} h a week</b></div>
        </div>
        {life.career.licenses.includes('physician') && !resident(life) && <Toggle label="Extra malpractice cover" note={`${money(MALPRACTICE.extraCover)} a year. Most careers go by without needing it. Some don't.`} on={life.career.extraCover} onSet={value => act({ t: 'extraCover', value })} />}
      </Section>
      {up && <Section title={`Promotion to ${up.title}`} aside={<Status s={up.standing} word={up.standing.status === 'ready' ? 'Ask and it is yours' : undefined} />}>
        <Needs s={up.standing} />
        <button className="ghost" disabled={up.standing.status === 'no'} onClick={() => act({ t: 'askPromotion' })}>{up.standing.status === 'no' ? 'Not ready to ask yet' : 'Ask for the promotion'}</button>
      </Section>}
      {!up && plainPay && <Section title="Promotion"><p className="note">You are at the top of this ladder.</p></Section>}
      {exam && <Section title="Journeyman license" aside={<Status s={exam} />}><Needs s={exam} /></Section>}
      {level.special === 'resident' && <Section title="Residency"><p className="note">{specialtyById(job.specialty!).name}. {plural(Math.max(0, specialtyById(job.specialty!).years - job.years), 'year')} to go, then {money(specialtyById(job.specialty!).pay)} on average.</p></Section>}
      {plainPay && raise && <Section title="Raise" aside={<Status s={raise} word={raise.status === 'ready' ? 'Ask and get one' : undefined} />}>
        <div className="meter wide"><span>Pay range</span><Bar value={bandPosition(band, job.pay)} max={1} tone="own" /><b>{pct(bandPosition(band, job.pay))}</b></div>
        <p className="note">This level pays {money(band[0])} to {money(band[2])} here. You can ask once a year.</p>
        {raise.status !== 'ready' && <Needs s={raise} />}
        <button className="ghost gapup" disabled={raise.status === 'no'} onClick={() => act({ t: 'askRaise' })}>Ask for a raise</button>
      </Section>}
      {!def.selfEmployed && <Section title="The rest"><Row label="Your boss" value={job.boss} /><Row label="Reviews" value={reviewWord(life.career.perf)} /></Section>}
    </>
  )
}

function CpaPanel({ life }: { life: Life }) {
  const { cpa } = life.career
  const passed = (id: string) => id in cpa.passed
  const toggle = (id: string) => act({ t: 'cpaPlan', study: cpa.study === 'none' ? 'steady' : cpa.study, sections: cpa.sections.includes(id) ? cpa.sections.filter(s => s !== id) : [...cpa.sections.filter(s => !passed(s)), id] })
  const load = Math.max(1, cpa.sections.filter(s => !passed(s)).length)
  const done = examsComplete(life)
  const choice = choicePassed(life)
  return (
    <Section title="CPA exam" aside={cpaStatus(life)}>
      {!done && <>
        <Pick label="Study" value={cpa.study as 'none'} onPick={study => act({ t: 'cpaPlan', study, sections: cpa.sections })} options={CPA.study.map(s => ({ id: s.id as 'none', label: s.label === 'Not this year' ? 'Not now' : s.label, detail: s.hours ? `${s.hours} hours a week on top of work. What you learn carries over if you miss.` : 'No exams this year.' }))} />
        <div className="list">
          {CPA.sections.map(s => {
            const got = passed(s.id)
            const off = got || (!s.core && choice)
            const st = cpaStanding(life, s.id, cpa.study === 'none' ? 'steady' : cpa.study, cpa.sections.includes(s.id) ? load : load + (cpa.sections.length ? 1 : 0))
            return (
              <button key={s.id} disabled={off} aria-pressed={cpa.sections.includes(s.id) && !got} onClick={() => toggle(s.id)}>
                <span>{s.id}<small>{s.name}{s.core ? '' : '. Pick one of these three'}</small></span>
                <b>{got ? 'Passed' : off ? '' : <>Heading for {st.needs[0].have}<small><Status s={st} word={st.status === 'ready' ? 'Enough to pass' : st.status === 'close' ? undefined : 'Not yet'} /></small></>}</b>
              </button>
            )
          })}
        </div>
        <p className="note">You need {CPA.needScore} to pass. Pick the sections to sit for this year. Each one costs {money(CPA.fee)}, and every extra one splits your study time. A pass is good for about {CPA.creditYears} years. You need three core sections and one choice.</p>
      </>}
      <Row label="Credit hours" note={life.edu.credits >= CPA.hoursNeeded ? 'Enough for the license after one year of experience' : `Under ${CPA.hoursNeeded}, the license takes two years of experience instead of one`} value={`${Math.min(life.edu.credits, 999)}`} />
    </Section>
  )
}

export function JobsScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<Opening | null>(null)
  const left = balance(life).work.maxApplications - life.career.applied
  const job = life.career.job
  const list = [...life.career.openings].sort((a, b) => b.pay - a.pay)
  const st = pick ? openingStanding(life, pick) : null
  const self = pick && careerById(pick.careerId).selfEmployed
  return (
    <Page title={job ? 'Look for a new job' : 'Job openings'} aside={`${plural(Math.max(0, left), 'application')} left`}>
      <p className="note pad">These are jobs you qualify for or are close to. The list changes every year. For everything else, look at Career paths.</p>
      <div className="list">
        {list.map(o => {
          const s = openingStanding(life, o)
          return (
            <button key={o.id} disabled={o.status === 'rejected'} onClick={() => setPick(o)}>
              <span>{o.title}<small>{o.employer}, {cityById(o.city).name}</small></span>
              <b>{money(o.pay)}<small>{o.status === 'rejected' ? 'Passed on you' : <Status s={s} />}</small></b>
            </button>
          )
        })}
      </div>
      {!list.length && <p className="note">Nothing is open to you this year. {life.edu.current ? 'You are a full-time student.' : ''}</p>}
      {pick && st && (
        <Sheet title={pick.title} onClose={() => setPick(null)} foot={<button className="go" disabled={left <= 0 || st.status === 'no'} onClick={() => { act({ t: 'applyJob', openingId: pick.id }); setPick(null) }}>{self ? `Go out on your own (${money(careerById(pick.careerId).startCost ?? 0)})` : left > 0 ? 'Apply' : 'No applications left this year'}</button>}>
          <p>{careerById(pick.careerId).blurb}</p>
          <Row label={pick.employer} note={cityById(pick.city).name + (pick.city !== life.city ? '. You would have to move' : '')} value={money(pick.pay)} />
          {job && <Row label="Compared with now" value={`${pick.pay >= job.pay ? '+' : '-'}${money(Math.abs(pick.pay - job.pay))}`} tone={pick.pay >= job.pay ? 'good' : 'bad'} />}
          <Row label="Stress" value={strain(careerById(pick.careerId).levels[pick.level].stress + pick.stressShift)} />
          <Row label="401(k) match" value={careerById(pick.careerId).match.rate ? `${Math.round(careerById(pick.careerId).match.rate * 100)}% of the first ${pct(careerById(pick.careerId).match.upTo)}` : 'None'} />
          <h3>What they ask for</h3>
          <Needs s={st} />
        </Sheet>
      )}
    </Page>
  )
}

/** Every career in the game, open or not, with the whole checklist. */
export function CareersScreen({ life }: { life: Life }) {
  // Medicine starts with medical school, so show what the easiest one asks for
  const med = gradSchools(life).filter(c => c.programId === 'med').sort((a, b) => a.gpa - b.gpa)[0]
  const list = CAREERS.filter(c => c.id !== 'field').map(def => (def.id === 'medicine' && !life.career.licenses.includes('physician') ? { def, level: 0, standing: schoolStanding(life, med) } : { def, ...bestLevel(life, def) }))
  const order = { ready: 0, close: 1, no: 2 }
  list.sort((a, b) => order[a.standing.status] - order[b.standing.status] || a.standing.needs.filter(n => !n.ok).length - b.standing.needs.filter(n => !n.ok).length)
  return (
    <Page title="Career paths">
      <p className="note pad">Meet every line and you get in. Nothing here is a hidden roll.</p>
      {list.map(({ def, level, standing }) => {
        const top = def.levels[def.levels.length - 1]
        return (
          <details key={def.id} className="fold">
            <summary><span><b>{def.name}</b><small>{short(def.id === 'medicine' ? RESIDENT_PAY[0] : def.levels[level].pay[1])} to start, {def.id === 'medicine' ? short(Math.max(...SPECIALTIES.map(s => s.pay))) : short(top.pay[1])} at the top</small></span><Status s={standing} /></summary>
            <p>{def.blurb}</p>
            <h3>{def.id === 'medicine' && level === 0 ? 'To get into medical school' : `To start as ${withArticle(def.levels[level].title.replace('{specialty}', 'doctor'))}`}</h3>
            <Needs s={standing} />
            {def.levels.length > 1 && def.id !== 'medicine' && <><h3>The ladder</h3><ol className="ladder">{def.levels.map((l, i) => <li key={i}><span>{l.title}</span><b>{short(l.pay[1])}</b></li>)}</ol></>}
            {def.id === 'medicine' && <div className="chips">{SPECIALTIES.map(s => <span className="tagline" key={s.id}>{s.name} {short(s.pay)}</span>)}</div>}
          </details>
        )
      })}
    </Page>
  )
}
