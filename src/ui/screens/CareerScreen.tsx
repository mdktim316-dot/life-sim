import { useState } from 'react'
import type { Life, Opening } from '../../engine'
import { CPA, MAJORS, MALPRACTICE, SCHOOLS, SPECIALTIES, balance, careerById, cityById, gradProgram, majorById, programName } from '../../engine/data'
import { effortOf, effortOptions, oddsWord, payBand, promotionOutlook, reviewWord } from '../../engine/systems/career'
import { canSitCpa, choicePassed, cpaDone, cpaOdds, cpaStatus, examsComplete } from '../../engine/careers/accounting'
import { matchOdds } from '../../engine/careers/medicine'
import { canStudyMcat, costQuote, schoolChoices } from '../../engine/systems/school'
import { bandPosition } from '../../engine/util'
import { collegeDegree } from '../../engine/cond'
import { Bar, Pick, Row, Section, Sheet, Sure, Toggle } from '../parts'
import { EDU, money, pct, plural } from '../format'
import { act } from '../store'

const LICENSE: Record<string, string> = { cpa: 'CPA', physician: 'Physician', teaching: 'Teaching license', journeyman: 'Journeyman electrician', master_electrician: 'Master electrician' }
const strain = (n: number) => (n < 46 ? 'Calm' : n < 56 ? 'Normal' : n < 64 ? 'Demanding' : n < 72 ? 'Heavy' : 'Brutal')
const RESIDENT = (life: Life) => life.career.job?.careerId === 'medicine' && life.career.job.level === 0

export function CareerScreen({ life }: { life: Life }) {
  const [ask, setAsk] = useState<'quit' | 'retire' | 'leave' | null>(null)
  const { career, edu } = life
  const job = career.job
  const canRetire = !career.retired && !edu.current && (life.age >= 50 || life.money.cash + life.money.brokerage + life.money.k401 + life.money.roth >= 750000)
  return (
    <main className="page">
      {edu.current && <SchoolNow life={life} onLeave={() => setAsk('leave')} />}
      {job && <JobNow life={life} />}
      {!job && !edu.current && <div className="hero small"><small>{career.retired ? 'Retired' : 'Between jobs'}</small><strong>{career.retired ? `Since ${career.retiredAge}` : 'Out of work'}</strong><span className="muted">{career.retired ? 'Your time is your own.' : career.unemployedYears ? `${plural(career.unemployedYears, 'year')} without a paycheck. Gaps make the next one harder.` : 'Pick something below and apply.'}</span></div>}
      {canSitCpa(life) && !cpaDone(life) && <CpaPanel life={life} />}
      {career.openings.length > 0 && <Openings life={life} />}
      {RESIDENT(life) && <p className="note pad">Residency is a contract. Other openings come back once you finish.</p>}
      <SchoolOptions life={life} />
      <Section title="Record">
        <Row label="Education" value={EDU[edu.level]} />
        {edu.degrees.map((d, i) => <Row key={i} label={d.schoolName} note={`${d.major ? majorById(d.major).name : programName(d.schoolType)}, ${d.gpa.toFixed(2)} GPA`} value={`Age ${d.age}`} />)}
        {career.licenses.map(l => <Row key={l} label="License" value={LICENSE[l] ?? l} />)}
        {edu.internships.map(i => <Row key={i} label="Internship" value={{ banking: 'Investment banking', accounting: 'Accounting', finance: 'Corporate finance', teaching: 'Student teaching', field: 'Your field' }[i] ?? i} />)}
        {[...career.history].reverse().map((h, i) => <Row key={i} label={h.title} note={`${h.employer}. ${h.why}`} value={h.from === h.to ? `${h.from}` : `${h.from} to ${h.to}`} />)}
        {!edu.degrees.length && !career.history.length && <p className="note">Your work history starts with your first job.</p>}
      </Section>
      <div className="exits">
        {canRetire && <button className="ghost" onClick={() => setAsk('retire')}>Retire</button>}
        {job && !RESIDENT(life) && <button className="link danger" onClick={() => setAsk('quit')}>Quit this job</button>}
      </div>
      {ask === 'quit' && <Sure title="Quit your job?" yes="Quit" text={`You walk away from ${money(job?.pay ?? 0)} a year with nothing lined up. If you want something better, you can apply below while you still have this one.`} onYes={() => act({ t: 'quitJob' })} onClose={() => setAsk(null)} />}
      {ask === 'retire' && <Sure title={`Retire at ${life.age}?`} yes="Retire" text={`Your savings and any Social Security or pension have to carry you from here. You spent about ${money((life.money.sheet?.living ?? 0) + (life.money.sheet?.housing ?? 0) + (life.money.sheet?.cars ?? 0))} last year.`} onYes={() => act({ t: 'retire' })} onClose={() => setAsk(null)} />}
      {ask === 'leave' && <Sure title="Leave school?" yes="Leave" text={`You keep ${edu.current?.credits ?? 0} credits and all of the loans. Payments start next year.`} onYes={() => act({ t: 'leaveSchool' })} onClose={() => setAsk(null)} />}
    </main>
  )
}

function JobNow({ life }: { life: Life }) {
  const job = life.career.job!
  const def = careerById(job.careerId)
  const band = payBand(life, job.careerId, job.level, life.city, job.specialty)
  const effort = effortOptions(job.careerId)
  const special = def.levels[job.level].special
  return (
    <>
      <div className="hero small">
        <small>{def.selfEmployed ? 'Your own business' : job.employer}</small>
        <strong>{job.title}</strong>
        <span className="muted">{money(job.pay)} a year in {cityById(life.city).name}. {job.years ? `${plural(job.years, 'year')} here.` : 'Just started.'}</span>
      </div>
      <Section title="How it is going">
        <div className="meter wide"><span>Reviews</span><Bar value={life.career.perf} tone={life.career.perf < 30 ? 'low' : 'own'} /><b>{reviewWord(life.career.perf)}</b></div>
        {!special && <><div className="meter wide"><span>Pay range</span><Bar value={bandPosition(band, job.pay)} max={1} tone="own" /><b>{pct(bandPosition(band, job.pay))}</b></div>
        <p className="note">This level pays {money(band[0])} to {money(band[2])} here. Raises shrink as you get close to the top.</p></>}
        <Row label="Next step" note={promotionOutlook(life)} value="" />
        {!def.selfEmployed && <Row label="Your boss" value={job.boss} />}
      </Section>
      <Section title={effort.title}>
        <Pick label={effort.title} value={life.career.effort} onPick={value => act({ t: 'effort', value })} options={effort.options} />
        {(effortOf(life)?.stress ?? 0) > 0 && <p className="note">Adds stress every year you keep it up.</p>}
        {life.career.licenses.includes('physician') && !RESIDENT(life) && <Toggle label="Extra malpractice cover" note={`${money(MALPRACTICE.extraCover)} a year. Most careers go by without needing it. Some don't.`} on={life.career.extraCover} onSet={value => act({ t: 'extraCover', value })} />}
      </Section>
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
        <Pick label="Study" value={cpa.study as 'none'} onPick={study => act({ t: 'cpaPlan', study, sections: cpa.sections })} options={CPA.study.map(s => ({ id: s.id as 'none', label: s.label === 'Not this year' ? 'Not now' : s.label, detail: s.hours ? `${s.hours} hours a week on top of work. More stress, better odds.` : 'No exams this year.' }))} />
        <div className="list">
          {CPA.sections.map(s => {
            const got = passed(s.id)
            const off = got || (!s.core && choice)
            return (
              <button key={s.id} disabled={off} aria-pressed={cpa.sections.includes(s.id) && !got} onClick={() => toggle(s.id)}>
                <span>{s.id}<small>{s.name}{s.core ? '' : '. Pick one of these three'}</small></span>
                <b>{got ? 'Passed' : off ? '' : pct(cpaOdds(life, s.id, cpa.study === 'none' ? 'steady' : cpa.study, cpa.sections.includes(s.id) ? load : load + (cpa.sections.length ? 1 : 0)))}</b>
              </button>
            )
          })}
        </div>
        <p className="note">Pick the sections to sit for this year. Each one costs {money(CPA.fee)}, and every extra section lowers your odds on all of them. A pass is good for about {CPA.creditYears} years, so finish before the first one expires. You need three core sections and one choice.</p>
      </>}
      <Row label="Credit hours" note={life.edu.credits >= CPA.hoursNeeded ? 'Enough for the license after one year of experience' : `Under ${CPA.hoursNeeded}, the license takes two years of experience instead of one`} value={`${Math.min(life.edu.credits, 999)}`} />
    </Section>
  )
}

function Openings({ life }: { life: Life }) {
  const [open, setOpen] = useState<Opening | null>(null)
  const [all, setAll] = useState(false)
  const left = balance(life).work.maxApplications - life.career.applied
  const job = life.career.job
  const list = life.career.openings
  const shown = all ? list : list.slice(0, 6)
  return (
    <Section title="Openings this year" aside={`${Math.max(0, left)} applications left`}>
      <div className="list">
        {shown.map(o => (
          <button key={o.id} disabled={o.status === 'rejected'} onClick={() => setOpen(o)}>
            <span>{o.title}<small>{o.employer}, {cityById(o.city).name}</small></span>
            <b>{money(o.pay)}<small>{o.status === 'rejected' ? 'Passed on you' : oddsWord(o.odds)}</small></b>
          </button>
        ))}
      </div>
      {list.length > 6 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)} foot={<button className="go" disabled={left <= 0} onClick={() => { act({ t: 'applyJob', openingId: open.id }); setOpen(null) }}>{careerById(open.careerId).selfEmployed ? `Go out on your own (${money(careerById(open.careerId).startCost ?? 0)})` : left > 0 ? 'Apply' : 'No applications left this year'}</button>}>
          <p>{careerById(open.careerId).blurb}</p>
          <Row label={open.employer} note={cityById(open.city).name + (open.city !== life.city ? '. You would have to move' : '')} value={money(open.pay)} />
          {job && <Row label="Compared with now" value={`${open.pay >= job.pay ? '+' : '-'}${money(Math.abs(open.pay - job.pay))}`} tone={open.pay >= job.pay ? 'good' : 'bad'} />}
          <Row label="Your odds" value={oddsWord(open.odds)} />
          <Row label="Stress" value={strain(careerById(open.careerId).levels[open.level].stress + open.stressShift)} />
          <Row label="401(k) match" value={careerById(open.careerId).match.rate ? `${Math.round(careerById(open.careerId).match.rate * 100)}% of the first ${pct(careerById(open.careerId).match.upTo)}` : 'None'} />
        </Sheet>
      )}
    </Section>
  )
}

const EFFORTS = [['grades', 'Classes', 'Raises your GPA'], ['work', 'Paid work', 'Less borrowing. Six or more slows your credits'], ['network', 'Networking', 'Internships and first offers'], ['social', 'Friends', 'Happiness and people who stick around']] as const
function SchoolNow({ life, onLeave }: { life: Life; onLeave: () => void }) {
  const now = life.edu.current!
  const { effort } = life.edu
  const total = balance(life).school.effortPoints
  const spent = effort.grades + effort.work + effort.network + effort.social
  const [draft, setDraft] = useState(effort)
  const used = draft.grades + draft.work + draft.network + draft.social
  const change = (k: keyof typeof effort, by: number) => {
    const next = { ...draft, [k]: Math.max(0, draft[k] + by) }
    if (next.grades + next.work + next.network + next.social > total) return
    setDraft(next)
    if (next.grades + next.work + next.network + next.social === total) act({ t: 'schoolEffort', value: next })
  }
  const under = now.level === 'bachelor' || now.level === 'associate'
  const grad = gradProgram(now.programId)
  const boards = life.edu.boards
  return (
    <>
      <div className="hero small">
        <small>{grad ? grad.name : now.major ? majorById(now.major).name : programName(now.programId)}</small>
        <strong>{now.schoolName}</strong>
        <span className="muted">Year {now.year}. {now.credits} of {now.needed} credits{now.gpaYears ? `, ${(now.gpaSum / now.gpaYears).toFixed(2)} GPA` : ''}.{now.probation ? ' On probation.' : ''}</span>
      </div>
      <Section title="Your time this year" aside={used < total ? `${total - used} to spend` : 'All spent'}>
        {EFFORTS.map(([k, label, hint]) => (
          <div className="stepper" key={k}><span>{label}<small>{hint}</small></span><button aria-label={`Less ${label}`} disabled={draft[k] === 0} onClick={() => change(k, -1)}>−</button><b>{draft[k]}</b><button aria-label={`More ${label}`} disabled={used >= total} onClick={() => change(k, 1)}>+</button></div>
        ))}
        {used < total && spent === total && <p className="note">Spend all {total} for the change to count.</p>}
      </Section>
      {now.level === 'bachelor' && (
        <Section title="Where this is going">
          <p className="note">Which internship you chase from junior year on:</p>
          <Pick label="Internship" value={life.edu.internTarget as 'field'} onPick={value => act({ t: 'internTarget', value })} options={[
            { id: 'field', label: 'My field', detail: 'Something close to your major. Makes the first offer easier.' },
            { id: 'accounting', label: 'Accounting', detail: 'A winter at a firm. Most of them turn into offers.' },
            { id: 'finance', label: 'Finance', detail: 'A corporate finance team. Real work, normal hours.' },
            { id: 'banking', label: 'Banking', detail: 'The door to Wall Street, and about the only one. Needs top grades and a strong network, and it still usually says no.' },
            { id: 'teaching', label: 'Teaching', detail: 'A semester in a real classroom.' },
          ]} />
          <Toggle label="Pre-med track" note="Extra science classes. Harder grades, and the way into medical school." on={life.edu.premed} onSet={value => act({ t: 'premed', value })} />
          {life.edu.premed && <McatToggle life={life} />}
        </Section>
      )}
      {boards !== null && now.programId === 'med' && (
        <Section title="The match" aside={`Boards ${boards}`}>
          {SPECIALTIES.map(s => <Row key={s.id} label={s.name} note={`${money(s.pay)} average, ${s.years} years`} value={pct(matchOdds(life, s.id))} />)}
        </Section>
      )}
      <Section title="Paying for it" aside={`${money(now.yearlyCost)} a year after aid`}>
        <Row label="Your family covers" value={money(now.familyShare)} />
        <Row label="On you" note="Student work first, then loans" value={money(now.yearlyCost - now.familyShare)} />
        {under && <label className="field"><span>Major</span><select id="change-major" value={now.major ?? ''} onChange={e => act({ t: 'changeMajor', major: e.target.value })}>{MAJORS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
        {under && now.credits >= 30 && <p className="note">Changing now costs {now.credits >= 60 ? 30 : 10} credits.</p>}
        <button className="link danger" onClick={onLeave}>Leave school</button>
      </Section>
    </>
  )
}
const McatToggle = ({ life }: { life: Life }) => <>
  {life.edu.mcat !== null && <Row label="MCAT" note="528 is perfect. Most people who get in score above 505" value={life.edu.mcat} />}
  {canStudyMcat(life) ? <Toggle label={life.edu.mcat === null ? 'Study for the MCAT' : 'Retake the MCAT'} note="You sit for it this year. More stress until it is over." on={life.edu.studyMcat} onSet={value => act({ t: 'studyMcat', value })} /> : <p className="note">You can study for the MCAT from junior year on.</p>}
</>

function SchoolOptions({ life }: { life: Life }) {
  const [open, setOpen] = useState<string | null>(null)
  const [major, setMajor] = useState(life.edu.degrees[0]?.major ?? life.setup.major ?? 'economics')
  const choices = schoolChoices(life)
  const { edu } = life
  const premedAfter = !edu.current && !!collegeDegree(life) && !edu.degrees.some(d => d.schoolType === 'med')
  if (life.age > 60 || RESIDENT(life) || (!choices.length && edu.level !== 'none')) return null
  const c = choices.find(x => x.id === open)
  const q = open ? costQuote(life, open) : null
  const grad = open ? gradProgram(open) : null
  return (
    <Section title={edu.current ? 'After this' : 'Go to school'} aside={edu.accepted ? `Seat at ${edu.accepted.schoolName}` : undefined}>
      {edu.level === 'none' && <div className="debt"><Row label="GED" note={`Four tests, ${money(SCHOOLS.ged.cost)}. Opens most of the doors a diploma does.`} value="" /><div className="chips"><button onClick={() => act({ t: 'ged' })}>Take the tests</button></div></div>}
      {choices.length > 0 && <div className="list">{choices.map(x => <button key={x.id} onClick={() => setOpen(x.id)}><span>{x.name}<small>{x.blocked ?? `About ${money(costQuote(life, x.id).you)} a year on you`}</small></span><b>{x.blocked ? '' : <small>{oddsWord(x.odds)}</small>}</b></button>)}</div>}
      {premedAfter && <Toggle label="Pre-med classes" note="The science courses medical schools want, taken at night. $6,000." on={edu.premed} onSet={value => act({ t: 'premed', value })} />}
      {premedAfter && edu.premed && <McatToggle life={life} />}
      {c && q && (
        <Sheet title={c.name} onClose={() => setOpen(null)} foot={<button className="go" disabled={!!c.blocked} onClick={() => { act({ t: 'applySchool', programId: c.id, major: grad ? null : major }); setOpen(null) }}>{c.blocked ? 'Not open yet' : 'Apply'}</button>}>
          {c.blocked && <p className="warn">{c.blocked}</p>}
          <Row label="Full yearly budget" note={`${money(q.tuition)} is tuition. The rest is housing, food and books`} value={money(q.budget)} />
          {q.grants > 0 && <Row label="Grants and scholarships" value={`-${money(q.grants)}`} tone="good" />}
          {q.family > 0 && <Row label="Your family pays" value={`-${money(q.family)}`} tone="good" />}
          <Row label="On you each year" note="From work, savings and loans" value={money(q.you)} />
          <Row label="Length" value={plural(grad?.years ?? SCHOOLS.types.find(t => t.id === c.id)!.years, 'year')} />
          <Row label="Your odds" value={oddsWord(c.odds)} />
          {!grad && <label className="field"><span>Major</span><select id="apply-major" value={major} onChange={e => setMajor(e.target.value)}>{MAJORS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
          {!grad && <Row label="What that major pays" note="Middle pay early on, then mid-career" value={`${money(majorById(major).early)} / ${money(majorById(major).mid)}`} />}
          {life.career.job && c.id !== 'community' && !c.blocked && <p className="warn">Going full time means leaving your job.</p>}
        </Sheet>
      )}
    </Section>
  )
}
