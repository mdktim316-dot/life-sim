import { useState } from 'react'
import type { Hours, Life, Study } from '../../engine'
import { MAJORS, SCHOOLS, SPECIALTIES, balance, clubById, gradProgram, majorById, programName } from '../../engine/data'
import { canChooseStudy, canStudyMcat, canTakeSat, clubCost, clubsOpen, costQuote, gedStanding, gradeTarget, highSchoolGpa, internStanding, mcatEstimate, offersOpen, satEstimate, schoolChoices, tutorDeal, yearsLeft, type College } from '../../engine/systems/school'
import { gradeName, letter } from '../../engine/systems/child'
import { freeHours, type Plan } from '../../engine/systems/time'
import { boardsEstimate, specialtyStanding } from '../../engine/careers/medicine'
import { collegeDegree, currentGpa } from '../../engine/cond'
import { Bar, Compare, Efforts, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status, Sure, Toggle } from '../parts'
import { EDU, money, plural, short, signed } from '../format'
import { icons } from '../icons'
import { act, open } from '../store'

export function SchoolScreen({ life }: { life: Life }) {
  const [leaving, setLeaving] = useState(false)
  const { edu } = life
  const now = edu.current
  const k = edu.k12
  const choices = schoolChoices(life)
  const offers = offersOpen(life)
  return (
    <Page title="School">
      {k && (
        <div className="hero small">
          <small>{k.name}</small>
          <strong>{gradeName(life.age)}</strong>
          <span className="muted">{k.stage === 'elementary' ? 'Show up, share, learn to read. Grades start to count in middle school.' : k.gpaYears ? `${highSchoolGpa(life).toFixed(2)} GPA so far. Last year was mostly ${letter(k.last ?? 0)}s.` : 'A clean slate. This year sets the tone.'}</span>
        </div>
      )}
      {now && (
        <div className="hero small">
          <small>{gradProgram(now.programId)?.name ?? (now.major ? majorById(now.major).name : programName(now.programId))}</small>
          <strong>{now.schoolName}</strong>
          <span className="muted">Year {now.year}. {now.credits} of {now.needed} credits{now.gpaYears ? `, ${(now.gpaSum / now.gpaYears).toFixed(2)} GPA` : ''}.{now.probation ? ' On probation.' : ''}</span>
        </div>
      )}
      {!k && !now && <div className="hero small"><small>Education</small><strong>{EDU[edu.level]}</strong><span className="muted">{edu.degrees.length ? edu.degrees.map(d => d.schoolName).join(', ') : 'You can go back at any age.'}</span></div>}
      {canChooseStudy(life) && <EffortSection life={life} />}
      {k?.stage === 'high' && life.age >= 15 && <SatSection life={life} />}
      {(choices.length > 0 || offers.length > 0) && (
        <Section title={k ? 'After high school' : now ? 'What comes next' : 'Go to school'}>
          <nav className="menulist flat">
            <MenuRow title={k ? 'Compare and apply to colleges' : 'Compare and apply'} note={offers.length ? `${plural(offers.length, 'school')} said yes` : `${choices.filter(c => c.standing.status === 'ready').length} of ${choices.length} would take you today`} onClick={() => open('colleges')} tag={life.age === 17 && k ? 'Open now' : undefined} />
          </nav>
        </Section>
      )}
      {now?.level === 'bachelor' && <Direction life={life} />}
      {!now && !k && collegeDegree(life) && !edu.degrees.some(d => d.schoolType === 'med') && <MedLater life={life} />}
      {now?.programId === 'med' && <MatchSection life={life} />}
      {now && <Paying life={life} />}
      {edu.level === 'none' && !k && life.age >= 16 && (
        <Section title="GED"><p className="note">Four tests, {money(SCHOOLS.ged.cost)}. It opens nearly every door a diploma does.</p><Needs s={gedStanding(life)} /><button className="ghost" onClick={() => act({ t: 'ged' })}>Take the tests</button></Section>
      )}
      {((k && life.age >= 16) || now) && <div className="exits"><button className="link danger" onClick={() => setLeaving(true)}>{k ? 'Drop out of high school' : 'Leave school'}</button></div>}
      {leaving && <Sure title={k ? 'Drop out?' : 'Leave school?'} yes={k ? 'Drop out' : 'Leave'} text={k ? 'Most jobs ask for a diploma. You could take the GED later, but this makes the next few years harder.' : `You keep your ${now?.credits ?? 0} credits and all of the loans. Payments start next year.`} onYes={() => act({ t: 'leaveSchool' })} onClose={() => setLeaving(false)} />}
    </Page>
  )
}

/** The same readout for every choice, so you can see grades, stress and time move as you tap. */
function EffortSection({ life }: { life: Life }) {
  const { edu } = life
  const c = balance(life).school
  const gpa = (over: { study?: Study; tutor?: boolean; hours?: Hours } = {}) => gradeTarget(life, over)
  const free = (over: Plan = {}) => freeHours(life, over)
  const deal = tutorDeal(life)
  const clubs = clubsOpen(life)
  const strain = c.study[edu.study].stress + c.jobStress[edu.hours]
  const now = gpa()
  const child = !!edu.k12
  const pay = { few: child ? 4200 : (SCHOOLS.studentJob as { few: number }).few, lots: child ? 9800 : (SCHOOLS.studentJob as { lots: number }).lots }
  return (
    <>
      <Section title="How hard you work" aside="Stays until you change it">
        <Efforts label="How hard you work" value={edu.study} onPick={value => act({ t: 'study', value })} options={(['slack', 'coast', 'hard'] as const).map(id => ({ id, label: { slack: 'Slack off', coast: 'Coast', hard: 'Study Harder' }[id], big: gpa({ study: id }).toFixed(1), under: `${free({ study: id })} free hours` }))} />
        <div className="readout">
          <div className="meter wide"><span>Grades</span><Bar value={now} max={4} tone={now < 2 ? 'low' : 'own'} /><b>{now.toFixed(2)}, {letter(now)}</b></div>
          <div className="meter wide"><span>Stress</span><Bar value={Math.max(0, strain + 10)} max={40} tone={strain > 14 ? 'low' : 'plain'} /><b>{signed(strain)} this year</b></div>
          <div className="meter wide"><span>Free time</span><Bar value={free()} max={50} tone="own" /><b>{free()} h a week</b></div>
        </div>
      </Section>
      <Section title="Extras">
        <Toggle label={deal.name} note={`Grades about ${signed(Math.round((gpa({ tutor: true }) - gpa({ tutor: false })) * 100) / 100)}. ${deal.cost ? `${money(deal.cost)} a year` : 'Free'}, ${c.tutorHours} hours a week.`} on={edu.tutor} onSet={value => act({ t: 'tutor', value })} />
        {clubs.length > 0 && <div className="field"><span id="club-label">Club or sport</span>
          <select id="club" aria-labelledby="club-label" value={edu.club ?? ''} onChange={e => act({ t: 'club', value: e.target.value || null })}><option value="">None</option>{clubs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <p className="note">{edu.club ? `${clubById(edu.club).detail} ${clubById(edu.club).hours} hours a week${clubCost(life, edu.club) ? `, ${money(clubCost(life, edu.club))} a year` : ''}. ` : 'Clubs build your network and make applications stronger. '}{edu.clubYears ? `${plural(edu.clubYears, 'year')} so far.` : ''}</p></div>}
        {life.age >= 14 && <><h3>Part-time job</h3><Pick label="Part-time job" value={edu.hours} onPick={value => act({ t: 'hours', value })} options={[
          { id: 'none', label: 'None', detail: 'Your weeks are for school.' },
          { id: 'few', label: `${c.jobHours.few} hours`, detail: `About ${money(pay.few)} a year. Small dent in your free time.` },
          { id: 'lots', label: `${c.jobHours.lots} hours`, detail: `About ${money(pay.lots)} a year. Grades drop to ${gpa({ hours: 'lots' }).toFixed(2)}, stress ${signed(c.jobStress.lots)}.` },
        ]} /></>}
      </Section>
    </>
  )
}
function SatSection({ life }: { life: Life }) {
  const { edu } = life
  const block = canTakeSat(life)
  const guess = satEstimate(life)
  return (
    <Section title="SAT" aside={edu.sat ? `Best score ${edu.sat}` : 'Not taken yet'}>
      <p className="note">You would score around {Math.max(400, guess - 40)} to {Math.min(1600, guess + 40)} today. Grades, smarts, a tutor and practice raise it. You can take it more than once and keep the best one.</p>
      <button className="ghost" disabled={!!block} onClick={() => act({ t: 'sat' })}>{block ?? (edu.sat ? 'Take it again' : 'Take the SAT')}</button>
    </Section>
  )
}

const INTERN = [['field', 'My field', 'Something close to your major.'], ['accounting', 'Accounting', 'A winter at a firm. Most of them turn into offers.'], ['finance', 'Finance', 'A corporate finance team. Real work, normal hours.'], ['banking', 'Banking', 'The door to Wall Street.'], ['teaching', 'Teaching', 'A semester in a real classroom.']] as const
function Direction({ life }: { life: Life }) {
  const { edu } = life
  const now = edu.current!
  const s = internStanding(life)
  const has = edu.internships.includes(edu.internTarget)
  return (
    <>
      <Section title="Internship to aim for" aside={has ? 'You have this one' : 'Every summer from sophomore year'}>
        <Pick label="Internship" value={edu.internTarget as 'field'} onPick={value => act({ t: 'internTarget', value })} options={INTERN.map(([id, label, detail]) => ({ id, label, detail }))} />
        {!has && <Needs s={s} />}
      </Section>
      <Section title="Major">
        <label className="field"><span>You can change it, but some credits stop counting later on</span><select id="change-major" value={now.major ?? ''} onChange={e => act({ t: 'changeMajor', major: e.target.value })}>{!now.major && <option value="">Undecided</option>}{MAJORS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        {now.major && <Row label="What it pays" note="Middle pay early on, then mid-career" value={`${short(majorById(now.major).early)}, then ${short(majorById(now.major).mid)}`} />}
      </Section>
      <Section title="Medical school">
        <Toggle label="Pre-med track" note="The science classes every medical school asks for. Any major works." on={edu.premed} onSet={value => act({ t: 'premed', value })} />
        {edu.premed && <Mcat life={life} />}
      </Section>
    </>
  )
}
function Mcat({ life }: { life: Life }) {
  const can = canStudyMcat(life)
  const guess = mcatEstimate(life, true)
  return (
    <>
      {life.edu.mcat !== null && <Row label="Best MCAT" note="528 is perfect" value={life.edu.mcat} />}
      {can ? <Toggle label={life.edu.mcat === null ? 'Study for the MCAT this year' : 'Retake the MCAT this year'} note={`Heading for about ${guess}. Takes five hours a week. Every try starts from what you already know.`} on={life.edu.studyMcat} onSet={value => act({ t: 'studyMcat', value })} /> : <p className="note">You can study for the MCAT from junior year on.</p>}
    </>
  )
}
function MedLater({ life }: { life: Life }) {
  const degree = collegeDegree(life)!
  return (
    <Section title="Medical school">
      <Toggle label="Pre-med classes" note="The science courses medical schools want, taken at night. $6,000." on={life.edu.premed} onSet={value => act({ t: 'premed', value })} />
      {life.edu.premed && <Mcat life={life} />}
      {degree.gpa < 3.9 && <><Row label="Your GPA" note="A year of night classes pulls it up" value={degree.gpa.toFixed(2)} /><button className="ghost" onClick={() => act({ t: 'moreClasses' })}>Take a year of classes to raise it, $6,000</button></>}
    </Section>
  )
}
function MatchSection({ life }: { life: Life }) {
  const { edu } = life
  const boards = edu.boards
  const guess = boards ?? boardsEstimate(life, currentGpa(life))
  const seen = boards === null ? { ...life, edu: { ...edu, boards: guess } } : life
  return (
    <Section title="Match Day" aside={boards === null ? `Heading for a ${guess} on boards` : `Boards ${boards}`}>
      <p className="note">Meet what a field asks for and you match. {boards === null ? 'You sit for boards at the end of third year. Study Harder, a tutor and a research lab all raise the score.' : 'If you miss, a research year raises your score and you try again.'}</p>
      {SPECIALTIES.map(s => {
        const st = specialtyStanding(seen, s.id)
        return <details key={s.id} className="fold"><summary><span><b>{s.name}</b><small>{money(s.pay)} average, {s.years} years of residency</small></span><Status s={st} word={st.status === 'no' ? 'Not yet' : undefined} /></summary><Needs s={st} /></details>
      })}
    </Section>
  )
}
function Paying({ life }: { life: Life }) {
  const now = life.edu.current!
  const rest = Math.max(0, now.yearlyCost - now.familyShare)
  return (
    <Section title="Paying for it" aside={`${money(now.yearlyCost)} a year after aid`}>
      <Row label="Your family covers" value={money(now.familyShare)} />
      <Row label="On you" note="Work and savings first, loans for the rest" value={money(rest)} />
    </Section>
  )
}

/** Every school you could go to next: what it asks for, what it costs, where you stand. */
export function CollegesScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<string | null>(null)
  const [table, setTable] = useState(false)
  const { edu } = life
  const offers = offersOpen(life)
  const list = schoolChoices(life)
  const quote = (c: College) => costQuote(life, c.programId, c.name)
  const chosen = list.find(x => x.school.id === pick)
  const accepted = (id: string) => offers.some(o => o.id === id)
  const extra = offers.filter(o => !list.some(x => x.school.id === o.id))
  const canStart = !edu.k12 && !(edu.current && edu.current.level !== 'associate')
  const word = (id: string) => (accepted(id) ? 'Accepted' : edu.tried[id] === life.turn ? 'Said no' : undefined)
  const groups: [string, typeof list][] = [['College', list.filter(x => !x.grad)], ['After college', list.filter(x => x.grad)]]
  return (
    <Page title="Schools" aside={offers.length ? `${plural(offers.length, 'yes', )}`.replace('yess', 'yeses') : undefined}>
      <div className="chips"><button aria-pressed={!table} onClick={() => setTable(false)}>List</button><button aria-pressed={table} onClick={() => setTable(true)}>Side by side</button></div>
      <p className="note">Meet every requirement and you are in. {edu.k12 && life.age < 17 ? 'Applications open senior year.' : 'Just under is a close call, and you can always improve and try again next year.'}</p>
      {extra.map(o => <Row key={o.id} label={o.schoolName} value="Accepted" tone="good" />)}
      {groups.filter(g => g[1].length).map(([title, rows]) => (
        <Section key={title} title={title}>
          {table ? (
            <Compare head={['School', 'GPA', title === 'College' ? 'SAT' : 'MCAT', 'On you', 'Years', 'You']} rows={rows.map(({ school: c, standing }) => ({
              key: c.id, name: c.name, onClick: () => setPick(c.id), on: accepted(c.id),
              cells: [c.gpa ? c.gpa.toFixed(2) : 'Any', (title === 'College' ? c.sat : c.mcat) || 'None', short(quote(c).you), yearsLeft(life, c.programId), <Status key="s" s={standing} word={word(c.id) ?? (standing.status === 'ready' ? 'Yes' : standing.status === 'close' ? 'Close' : 'Not yet')} />],
            }))} />
          ) : (
            <div className="list">{rows.map(({ school: c, standing }) => (
              <button key={c.id} onClick={() => setPick(c.id)}>
                <span>{c.name}<small>{programName(c.programId)}. {c.gpa ? `GPA ${c.gpa.toFixed(2)}` : 'Open to all'}{c.sat ? `, SAT ${c.sat}` : ''}{c.mcat ? `, MCAT ${c.mcat}` : ''}</small></span>
                <b>{short(quote(c).you)} a year<small><Status s={standing} word={word(c.id)} /></small></b>
              </button>
            ))}</div>
          )}
        </Section>
      ))}
      {chosen && (() => {
        const c = chosen.school
        const q = quote(c)
        const yes = accepted(c.id)
        const open18 = !edu.k12 || life.age >= 17
        return (
          <Sheet title={c.name} onClose={() => setPick(null)} foot={yes || (c.programId === 'community' && canStart)
            ? <button className="go" disabled={!canStart} onClick={() => { if (act({ t: 'enroll', id: c.id })) setPick(null) }}>{canStart ? 'Start here' : 'Accepted. You start after graduation'}</button>
            : <button className="go" disabled={!open18 || chosen.standing.status === 'no' || edu.tried[c.id] === life.turn} onClick={() => act({ t: 'applyCollege', id: c.id })}>{!open18 ? 'Applications open senior year' : edu.tried[c.id] === life.turn ? 'They said no this year' : chosen.standing.status === 'no' ? 'Not yet' : 'Apply'}</button>}>
            <Status s={chosen.standing} word={yes ? 'Accepted' : undefined} />
            <Needs s={chosen.standing} />
            <h3>What a year costs</h3>
            <Row label="Full price" note={`${money(q.tuition)} is tuition. The rest is housing, food and books`} value={money(q.budget)} />
            {q.grants > 0 && <Row label="Grants and scholarships" value={`-${money(q.grants)}`} tone="good" />}
            {q.gi > 0 && <Row label="GI Bill" value={`-${money(q.gi)}`} tone="good" />}
            {q.family > 0 && <Row label="Your family pays" value={`-${money(q.family)}`} tone="good" />}
            <Row label="On you" note="From work, savings and loans" value={money(q.you)} />
            <Row label="Length" value={plural(yearsLeft(life, c.programId), 'year')} />
            {life.career.job && c.programId !== 'community' && <p className="warn soft">Going full time means leaving your job.</p>}
          </Sheet>
        )
      })()}
    </Page>
  )
}
export { icons }
