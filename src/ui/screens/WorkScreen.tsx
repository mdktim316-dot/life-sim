import { lockById, lockOn } from '../../engine/locks'
import { useState } from 'react'
import type { Life } from '../../engine'
import { CPA, EXAMS, LADDERS, MALPRACTICE, careerById, specialtyById } from '../../engine/data'
import { effortOf, effortOptions, payBand, payTop, perfTarget, reviewWord } from '../../engine/systems/career'
import { onFastTrack, promotionStanding, raiseStanding } from '../../engine/standing'
import { canSitCpa, choicePassed, cpaDone, cpaStanding, cpaStatus, examsComplete } from '../../engine/careers/accounting'
import { canSit, examStanding } from '../../engine/careers/license'
import { onPath } from '../../engine/paths'
import { tradeStanding } from '../../engine/careers/trade'
import { freeHours } from '../../engine/systems/time'
import { bandPosition, firmValue } from '../../engine/util'
import { familyFor, fullTitle, trackOf, trackStanding, trackYears, tracksFor } from '../../engine/systems/tracks'
import { placesWord, runWord } from '../../engine/firms'
import { INTERVIEWS, trackById } from '../../engine/data'
import { bigStep } from '../../engine/systems/interview'
import { Bar, Details, Efforts, Locked, LockRow, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status, Sure, Toggle } from '../parts'
import { money, plural, signed } from '../format'
import { icons } from '../icons'
import { AeroRow } from './AeroScreen'
import { CoachRow } from './CoachScreen'
import { Chain } from './CrewScreen'
import { FreeAfter } from '../Budget'
import { act, open } from '../store'

const resident = (life: Life) => life.career.job?.careerId === 'medicine' && life.career.job.level === 0

export function WorkScreen({ life }: { life: Life }) {
  const [ask, setAsk] = useState<'quit' | 'retire' | 'promotion' | 'raise' | null>(null)
  const { career, edu } = life
  const job = career.job
  const student = !!edu.k12 || !!edu.current
  const canRetire = !career.retired && !student && !lockOn(life, 'retire')
  const up = promotionStanding(life)
  const askedUp = life.memory.flags.asked_promo === life.turn
  const raise = job ? raiseStanding(life, payTop(life)) : null
  const level = job ? careerById(job.careerId).levels[job.level] : null
  const firm = !!job && !!careerById(job.careerId).selfEmployed
  const setPay = !job || !!job.own || !!level?.special && level.special !== 'partner' && level.special !== 'managing' && level.special !== 'specialtyPay' && !['early', 'between', 'mid'].includes(level.special) || careerById(job.careerId).selfEmployed || careerById(job.careerId).group === 'military'
  return (
    <Page title="My Job">
      {job && <JobNow life={life} />}
      {!job && <div className="hero small"><small>{career.retired ? 'Retired' : 'Between jobs'}</small><strong>{career.retired ? `Since ${career.retiredAge}` : 'Out of work'}</strong><span className="muted">{career.retired ? 'Your time is your own.' : career.unemployedYears ? `${plural(career.unemployedYears, 'year')} without a paycheck. Offers start a little lower after a gap.` : 'See what is open under Jobs.'}</span></div>}
      {job && onFastTrack(life) && <p className="note">{INTERVIEWS.star.note}</p>}
      <nav className="menulist">
        {(career.coach || job?.careerId === 'coaching') && <CoachRow life={life} onClick={() => open('coach')} />}
        {career.aero && <AeroRow life={life} onClick={() => open('aero')} />}
        {job?.careerId === 'private_equity' && <MenuRow icon={job.own ? icons.bank : icons.box} title={job.own ? `Run ${job.employer}` : `Deals at ${job.employer}`} note={job.own ? 'The companies it owns, what is for sale and the next fund' : life.fund?.deals.length ? `${plural(life.fund.deals.length, 'company', 'companies')} you look after for them` : 'The companies you bring in for them'} onClick={() => open('fund', job.own ? undefined : 'work')} />}
        {firm && <MenuRow icon={icons.box} title="Run the business" note={`${placesWord(job!.firm!)}. Open more, hire, bring in family`} onClick={() => open('firm')} />}
        {!job && !career.retired && <MenuRow icon={icons.tag} title="Jobs" note={`${career.openings.length} openings this year`} onClick={() => open('jobs')} />}
        {up && <MenuRow icon={icons.ladder} title="Ask for a promotion" note={<>To {up.title}. <Status s={up.standing} word={askedUp ? 'You asked this year' : up.standing.status !== 'ready' ? undefined : up.seat && up.seat.odds < 1 ? `${Math.round(up.seat.odds * 100)}% this year` : 'It is yours'} /></>} onClick={() => (up.standing.status === 'ready' && !up.seat ? act({ t: 'askPromotion' }) : setAsk('promotion'))} />}
        {job && !setPay && raise && <MenuRow icon={icons.loan} title="Ask for a raise" note={<Status s={raise} word={life.memory.flags.asked_raise === life.turn ? 'You asked this year' : raise.status === 'ready' ? 'Ask and get one' : undefined} />} onClick={() => (raise.status === 'ready' ? act({ t: 'askRaise' }) : setAsk('raise'))} />}
        {job && !job.own && !up && <LockRow icon={icons.ladder} title={lockById('promotion').title!} what={lockById('promotion').what} need={lockById('promotion').need!} />}
        {job && !job.own && setPay && <LockRow icon={icons.loan} title={lockById('raise').title!} what={lockById('raise').what} need={lockById('raise').need!} />}
        {!career.retired && !student && <Locked life={life} id="retire" icon={icons.clock} />}
        {!!job && careerById(job.careerId).group === 'accounting' && <Locked life={life} id="cpa" icon={icons.book} />}
        {job && familyFor(life) && <MenuRow icon={icons.tag} title={familyFor(life)!.word.replace(/^[a-z]/, c => c.toUpperCase())} note={trackNote(life)} onClick={() => open('track')} />}
        <MenuRow icon={icons.star} title="My Resume" note="School, every job, licenses and awards on one page" onClick={() => open('resume')} />
        {job && !job.own && LADDERS[job.careerId] && <MenuRow icon={icons.tower} title={firm ? 'How big it can get' : 'Where this can go'} note={firm ? 'What each size pays, and how many places it takes' : 'The whole ladder, pay and what each step asks for'} onClick={() => open('ladder', job.careerId)} />}
      </nav>
      {onPath(life, 'accounting') && canSitCpa(life) && !cpaDone(life) && <CpaPanel life={life} />}
      {!career.retired && !student && EXAMS.filter(e => canSit(life, e)).map(e => <Section key={e.id} title={e.name.replace(/^[a-z]/, c => c.toUpperCase())} aside={<Status s={examStanding(life, e)} />}>
        <p className="note">You sit for {e.name} again when you age up. {career.tries[e.id] ? `You have failed it ${career.tries[e.id] === 1 ? 'once' : `${career.tries[e.id]} times`}, and each try goes better.` : ''} {e.tip}</p>
        <Needs s={examStanding(life, e)} />
      </Section>)}
      <div className="exits">
        {canRetire && <button className="ghost" onClick={() => setAsk('retire')}>Retire</button>}
        {job && resident(life) && <button className="link danger" disabled>You can quit once residency ends</button>}
        {job && !resident(life) && <button className="link danger" onClick={() => (firm ? open('sellfirm') : setAsk('quit'))}>{firm ? 'Sell the business' : job.own ? 'Close your firm' : 'Quit this job'}</button>}
      </div>
      {ask === 'promotion' && up && <Sheet title={`Promotion to ${up.title}`} onClose={() => setAsk(null)} foot={<button className="go" disabled={up.standing.status === 'no' || askedUp} onClick={() => { act({ t: 'askPromotion' }); setAsk(null) }}>{askedUp ? 'You asked this year' : up.standing.status === 'no' ? 'Not ready yet' : up.standing.status === 'ready' ? 'Put your name in' : 'Ask anyway'}</button>}>
        {up.seat && <p className="note">{up.seat.line} {up.standing.status === 'ready' ? (up.seat.odds >= 1 ? 'They already said yes.' : `You have a ${Math.round(up.seat.odds * 100)}% chance this year.${up.seat.left < 3 ? ` ${up.seat.left === 1 ? 'This is your last try here.' : `${up.seat.left} tries left here.`}` : ''}`) : 'Meet all of this and you are in the running every year.'}</p>}
        {job && bigStep(job.careerId, up.level, job.employer) && up.standing.status !== 'no' && <p className="note">{INTERVIEWS.text.ahead}</p>}
        <Needs s={up.standing} />
      </Sheet>}
      {ask === 'raise' && raise && <Sheet strip="green" title="Ask for a raise" onClose={() => setAsk(null)} foot={<button className="go" disabled={raise.status === 'no'} onClick={() => { act({ t: 'askRaise' }); setAsk(null) }}>{raise.status === 'no' ? 'Not ready yet' : 'Ask anyway'}</button>}><Needs s={raise} /></Sheet>}
      {ask === 'quit' && <Sure title={job?.own ? 'Close your firm?' : 'Quit your job?'} yes={job?.own ? 'Close it' : 'Quit'} text={job?.own ? 'Other owners take over the companies. You get most of your own money back, and the yearly fee stops.' : `You walk away from ${money(job?.pay ?? 0)} a year with nothing lined up. If you want something better, you can apply while you still have this one.`} onYes={() => act({ t: 'quitJob' })} onClose={() => setAsk(null)} />}
      {ask === 'retire' && <Sheet title={`Retire at ${life.age}?`} onClose={() => setAsk(null)} foot={<><button className="ghost" onClick={() => setAsk(null)}>Never mind</button><button className="go" onClick={() => { act({ t: 'retire' }); setAsk(null) }}>Retire</button></>}>
        <p className="note">Your savings and any Social Security or pension have to carry you from here.</p>
        <FreeAfter life={life} action={{ t: 'retire' }} />
      </Sheet>}
    </Page>
  )
}

/** What you specialize in, or how many you could pick today. */
function trackNote(life: Life): string {
  const training = life.career.training
  if (training) return `In training: ${trackById(training.track).name}, ${plural(training.left, 'year')} to go`
  const now = trackOf(life)
  if (now) return `${now.name}, ${plural(trackYears(life, now.id), 'year')} in it`
  const n = tracksFor(life).filter(t => trackStanding(life, t).status === 'ready').length
  return n ? `You could pick one of ${n} now` : 'Nothing picked yet. See what each one takes'
}

/** Title, pay and the one choice that matters most: how hard you work. The math is a tap away. */
function JobNow({ life }: { life: Life }) {
  const job = life.career.job!
  const def = careerById(job.careerId)
  const level = def.levels[job.level]
  const band = payBand(life, job.careerId, job.level, life.city, job.specialty)
  const effort = effortOptions(job.careerId)
  const now = effortOf(life)
  const exam = level.special === 'apprentice' ? tradeStanding(life, 'journeyman') : null
  return (
    <>
      <div className="hero small">
        <small>{job.employer.replace(/^[a-z]/, c => c.toUpperCase())}{def.selfEmployed && job.employer !== 'your own business' ? ', your own business' : ''}</small>
        <strong>{fullTitle(life)}</strong>
        <span className="muted">{money(job.pay)} a year. {job.years ? `${plural(job.years, 'year')} here.` : 'Just started.'}</span>
        <div className="meter wide"><span>{job.firm ? 'How it runs' : 'Performance'}</span><Bar value={life.career.perf} tone={life.career.perf < 30 ? 'low' : 'own'} /><b>{job.firm ? runWord(life.career.perf) : reviewWord(life.career.perf)}</b></div>
      </div>
      <Section title="How hard you work">
        <Efforts label={effort.title} value={life.career.effort} onPick={value => act({ t: 'effort', value })} options={effort.options.map(o => ({ id: o.id, label: o.label, big: String(o.hours), under: 'hours a week' }))} />
        <p className="note">{now?.detail}</p>
        <Details>
          <div className="readout">
            <div className="meter wide"><span>{job.firm ? 'How it runs' : 'Performance'}</span><Bar value={life.career.perf} tone={life.career.perf < 30 ? 'low' : 'own'} /><b>{Math.round(life.career.perf)}, to {Math.round(perfTarget(life))}</b></div>
            <div className="meter wide"><span>Stress</span><Bar value={Math.max(0, (now?.stress ?? 0) + 12)} max={30} tone={(now?.stress ?? 0) > 8 ? 'low' : 'plain'} /><b>{signed(now?.stress ?? 0)} this year</b></div>
            <div className="meter wide"><span>Free time</span><Bar value={freeHours(life)} max={50} tone="own" /><b>{freeHours(life)} h a week</b></div>
            {!def.selfEmployed && band[2] > band[0] && <div className="meter wide"><span>Pay range</span><Bar value={bandPosition(band, job.pay)} max={1} tone="own" /><b>{money(band[0])} to {money(band[2])}</b></div>}
          </div>
        </Details>
        {job.careerId === 'medicine' && !resident(life) && <Toggle label="Extra malpractice cover" note={`${money(MALPRACTICE.extraCover)} a year. Most careers go by without needing it. Some don't.`} on={life.career.extraCover} onSet={value => act({ t: 'extraCover', value })} />}
      </Section>
      <Section title="Above you"><Chain life={life} /></Section>
      {def.selfEmployed && <Row label="What the business is worth" note={job.years < 3 ? 'New ones are hard to sell. It grows for the first three years' : 'What a buyer would pay today, before taxes and fees'} value={money(firmValue(life))} />}
      {exam && <Section title="Journeyman license" aside={<Status s={exam} />}><Needs s={exam} /></Section>}
      {level.special === 'resident' && <Section title="Residency"><p className="note">{specialtyById(job.specialty!).name}. {plural(Math.max(0, specialtyById(job.specialty!).years - job.years), 'year')} to go, then {money(specialtyById(job.specialty!).pay)} on average.</p></Section>}
    </>
  )
}

export function CpaPanel({ life }: { life: Life }) {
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
