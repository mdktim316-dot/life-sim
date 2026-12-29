import { useState } from 'react'
import type { Hours, Life, Study } from '../../engine'
import { EDUCATION, LICENSES, MAJORS, SCHOOLS, SPECIALTIES, balance, clubById, gradProgram, majorById, programName } from '../../engine/data'
import { canChooseStudy, canStudyMcat, canTakeSat, clubCost, clubsOpen, costQuote, gedStanding, gradeTarget, highSchoolGpa, internStanding, mcatEstimate, offersOpen, satEstimate, schoolBlock, schoolChoices, schoolsFor, testAhead, testEstimate, testInfo, tutorDeal, yearsLeft, type College } from '../../engine/systems/school'
import { gradeName, letter } from '../../engine/systems/child'
import { freeHours, type Plan } from '../../engine/systems/time'
import { boardsEstimate, specialtyStanding } from '../../engine/careers/medicine'
import { collegeDegree, currentGpa } from '../../engine/cond'
import { examAhead, examScore, examStanding } from '../../engine/careers/license'
import { aim, onPath } from '../../engine/paths'
import { Bar, Compare, Details, Efforts, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status, Sure, Toggle } from '../parts'
import { EDU, money, plural, short, signed } from '../format'
import { act, open } from '../store'

const anLetter = (gpa: number) => `${/^[AF]/.test(letter(gpa)) ? 'an' : 'a'} ${letter(gpa)}`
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
          <span className="muted">{k.stage === 'elementary' ? 'Show up, share, learn to read. Grades start to count in middle school.' : k.gpaYears ? `${highSchoolGpa(life).toFixed(2)} GPA so far. Last year averaged ${anLetter(k.last ?? 0)}.` : 'A clean slate. This year sets the tone.'}</span>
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
            {offers.length > 0 ? <MenuRow title="Pick a school" note={`${plural(offers.length, 'school')} said yes`} onClick={() => open('colleges')} /> : <MenuRow title={k ? 'Colleges, trades and the rest' : 'Look at schools'} note={`${choices.filter(c => c.standing.status === 'ready').length} of ${choices.length} would take you today`} onClick={() => open('education')} tag={life.age === 17 && k ? 'Open now' : undefined} />}
          </nav>
        </Section>
      )}
      {now?.level === 'bachelor' && <Direction life={life} />}
      {onPath(life, 'medicine') && now?.programId !== 'med' && !edu.degrees.some(d => d.schoolType === 'med') && <MedPath life={life} />}
      {aim(life) && now?.programId !== edu.path && <PathSection life={life} />}
      {now?.programId === 'med' && <MatchSection life={life} />}
      {examAhead(life) && <ExamSection life={life} />}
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
  return (
    <>
      <Section title="How hard you work" aside="Stays until you change it">
        <Efforts label="How hard you work" value={edu.study} onPick={value => act({ t: 'study', value })} options={(['slack', 'coast', 'hard'] as const).map(id => ({ id, label: { slack: 'Slack off', coast: 'Coast', hard: 'Study Harder' }[id], big: gpa({ study: id }).toFixed(1), under: `${free({ study: id })} free hours` }))} />
        <Details><div className="readout">
          <div className="meter wide"><span>Grades</span><Bar value={now} max={4} tone={now < 2 ? 'low' : 'own'} /><b>{now.toFixed(2)}, {letter(now)}</b></div>
          <div className="meter wide"><span>Stress</span><Bar value={Math.max(0, strain + 10)} max={40} tone={strain > 14 ? 'low' : 'plain'} /><b>{signed(strain)} this year</b></div>
          <div className="meter wide"><span>Free time</span><Bar value={free()} max={50} tone="own" /><b>{free()} h a week</b></div>
        </div></Details>
      </Section>
      <Section title="Extras">
        <Toggle label={deal.name} note={`Grades about ${signed(Math.round((gpa({ tutor: true }) - gpa({ tutor: false })) * 100) / 100)}. ${deal.cost ? `${money(deal.cost)} a year` : 'Free'}, ${c.tutorHours} hours a week.`} on={edu.tutor} onSet={value => act({ t: 'tutor', value })} />
        {clubs.length > 0 && <div className="field"><span id="club-label">Club or sport</span>
          <select id="club" aria-labelledby="club-label" value={edu.club ?? ''} onChange={e => act({ t: 'club', value: e.target.value || null })}><option value="">None</option>{clubs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <p className="note">{edu.club ? `${clubById(edu.club).detail} ${clubById(edu.club).hours} hours a week${clubCost(life, edu.club) ? `, ${money(clubCost(life, edu.club))} a year` : ''}. ` : 'Clubs build your network and make applications stronger. '}{edu.clubYears ? `${plural(edu.clubYears, 'year')} so far.` : ''}</p></div>}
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
  const [sheet, setSheet] = useState<'intern' | 'major' | null>(null)
  const { edu } = life
  const now = edu.current!
  const s = internStanding(life)
  const has = edu.internships.includes(edu.internTarget)
  const major = now.major ? majorById(now.major) : null
  return (
    <Section title="Where this is going">
      <nav className="menulist flat">
        <MenuRow title={major ? `Major: ${major.name}` : 'Choose a major'} note={major ? `Pays about ${short(major.early)} early on, then ${short(major.mid)}` : 'It decides which jobs open first'} onClick={() => setSheet('major')} />
        <MenuRow title={`Internship: ${INTERN.find(i => i[0] === edu.internTarget)![1].toLowerCase()}`} note={has ? 'You have this one' : <Status s={s} word={s.status === 'ready' ? 'On track for this summer' : undefined} />} onClick={() => setSheet('intern')} />
      </nav>
      {sheet === 'major' && <Sheet title="Major" onClose={() => setSheet(null)}>
        <label className="field"><span>You can change it, but some credits stop counting later on</span><select id="change-major" value={now.major ?? ''} onChange={e => act({ t: 'changeMajor', major: e.target.value })}>{!now.major && <option value="">Undecided</option>}{MAJORS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        {major && <Row label="What it pays" note="Middle pay early on, then mid-career" value={`${short(major.early)}, then ${short(major.mid)}`} />}
      </Sheet>}
      {sheet === 'intern' && <Sheet title="Internship to aim for" onClose={() => setSheet(null)}>
        <p className="note">One try every summer from sophomore year.</p>
        <Pick label="Internship" value={edu.internTarget as 'field'} onPick={value => act({ t: 'internTarget', value })} options={INTERN.map(([id, label, detail]) => ({ id, label, detail }))} />
        {!has && <Needs s={s} />}
      </Sheet>}
    </Section>
  )
}
/** Only for someone who has decided on medicine. The way in is the Medical school line in the Education menu. */
function MedPath({ life }: { life: Life }) {
  const { edu } = life
  const can = canStudyMcat(life)
  const degree = edu.current ? null : collegeDegree(life)
  const [quit, setQuit] = useState(false)
  return (
    <Section title="On the way to medicine" aside={edu.mcat !== null ? `Best MCAT ${edu.mcat}` : edu.k12 ? undefined : 'Pre-med'}>
      <p className="note">{edu.k12 ? 'Keep your grades up and get into a good college. The science classes start there, and any major works.' : can ? 'Medical schools look at your GPA and one long test.' : 'You are taking the science classes every medical school asks for. The MCAT opens junior year.'}</p>
      {can && <Toggle label={edu.mcat === null ? 'Study for the MCAT this year' : 'Retake the MCAT this year'} note={`Heading for about ${mcatEstimate(life, true)} of 528. Takes five hours a week.`} on={edu.studyMcat} onSet={value => act({ t: 'studyMcat', value })} />}
      {degree && degree.gpa < 3.9 && <button className="ghost" onClick={() => act({ t: 'moreClasses' })}>Take a year of classes to raise your {degree.gpa.toFixed(2)} GPA, $6,000</button>}
      <nav className="menulist flat">
        {!edu.k12 && <MenuRow title="Medical schools" note="What each one asks for and where you stand" onClick={() => open('colleges', 'medical')} />}
        <MenuRow title="The road from here" note="Every step from pre-med to department chief" onClick={() => open('ladder', 'medicine')} />
      </nav>
      <button className="link danger" onClick={() => setQuit(true)}>I changed my mind</button>
      {quit && <Sure title="Give up on medicine?" yes="Yes, something else" text="You keep your classes and any MCAT score. You can come back to it from the Education menu." onYes={() => act({ t: 'premed', value: false })} onClose={() => setQuit(false)} />}
    </Section>
  )
}
/** Law, business, dental and the rest. Only on screen once you have said this is what you want. */
function PathSection({ life }: { life: Life }) {
  const { edu } = life
  const p = aim(life)!
  const [quit, setQuit] = useState(false)
  const test = testAhead(life)
  const info = p.test ? testInfo(p.test) : null
  const got = p.test ? edu.tests[p.test] : undefined
  const degree = edu.current ? null : collegeDegree(life)
  const kind = EDUCATION.find(k => k.programs.includes(p.id))!
  const later = p.after !== 'diploma' && !degree && edu.current?.level !== 'bachelor'
  return (
    <Section title={`On the way to ${p.name.toLowerCase()}`} aside={got && info ? `Best ${info.name} ${got.best}` : undefined}>
      <p className="note">{later ? `${p.name} comes after a four-year degree. Keep your grades up and get into a college first. Any major works.` : p.id === 'mba' ? 'Business schools want two years of work, your college GPA and one test.' : info ? `Schools look at your GPA and the ${info.name}.` : p.after === 'diploma' ? 'You can go straight from high school.' : 'Schools look at your college GPA.'}</p>
      {test && info && <Toggle label={got ? `Retake the ${info.name} this year` : `Study for the ${info.name} this year`} note={`Heading for about ${testEstimate(life, p.test!, true)}. Schools start at ${p.needs.test}. Takes five hours a week.`} on={edu.studyTest === p.test} onSet={on => act({ t: 'studyTest', value: on ? p.test! : null })} />}
      {degree && p.after !== 'diploma' && degree.gpa < 3.9 && <button className="ghost" onClick={() => act({ t: 'moreClasses' })}>Take a year of classes to raise your {degree.gpa.toFixed(2)} GPA, $6,000</button>}
      <nav className="menulist flat">
        <MenuRow title="The schools" note="What each one asks for and where you stand" onClick={() => open('colleges', kind.id)} />
        {p.career && <MenuRow title="The road from here" note="Every step from here to the top" onClick={() => open('ladder', p.career)} />}
      </nav>
      <button className="link danger" onClick={() => setQuit(true)}>I changed my mind</button>
      {quit && <Sure title={`Give up on ${p.name.toLowerCase()}?`} yes="Yes, something else" text="You keep your grades and any test score. You can come back to it from the Education menu." onYes={() => act({ t: 'path', value: null })} onClose={() => setQuit(false)} />}
    </Section>
  )
}
/** The license exam waiting at the end of this program. */
function ExamSection({ life }: { life: Life }) {
  const e = examAhead(life)!
  return (
    <Section title={e.name.replace(/^[a-z]/, c => c.toUpperCase())} aside={`Heading for ${examScore(life, e)}, need ${e.need}`}>
      <p className="note">You sit for {e.name} right after you graduate. Pass and you have your {LICENSES[e.license].toLowerCase()}. Miss and you try again the next year. {e.tip}</p>
      <Needs s={examStanding(life, e)} />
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
export function CollegesScreen({ life, kind }: { life: Life; kind?: string }) {
  const [pick, setPick] = useState<string | null>(null)
  const [table, setTable] = useState(false)
  const { edu } = life
  const offers = offersOpen(life)
  const info = EDUCATION.find(k => k.id === kind)
  const list = info ? schoolsFor(life, info.programs) : schoolChoices(life)
  const quote = (c: College) => costQuote(life, c.programId, c.name)
  const chosen = list.find(x => x.school.id === pick)
  const accepted = (id: string) => offers.some(o => o.id === id)
  const extra = offers.filter(o => !list.some(x => x.school.id === o.id))
  const canStart = !edu.k12 && !(edu.current && edu.current.level !== 'associate')
  const word = (id: string) => (accepted(id) ? 'Accepted' : edu.tried[id] === life.turn ? 'Said no' : undefined)
  const block = (c: College) => (edu.tried[c.id] === life.turn ? 'They said no this year' : schoolBlock(life, c))
  const test = gradProgram(list.find(x => x.grad && x.school.test)?.school.programId ?? '')?.test
  const testName = test ? testInfo(test).name : list.some(x => x.grad && x.school.mcat) ? 'MCAT' : 'Test'
  const groups: [string, typeof list][] = [['College', list.filter(x => !x.grad)], [info && gradProgram(info.programs[0])?.after === 'diploma' ? 'Schools' : 'After college', list.filter(x => x.grad)]]
  return (
    <Page title={info?.name ?? 'Schools'}>
      <div className="chips"><button aria-pressed={!table} onClick={() => setTable(false)}>List</button><button aria-pressed={table} onClick={() => setTable(true)}>Side by side</button></div>
      <p className="note">Meet every requirement and you are in. {edu.k12 && life.age < 17 ? 'Applications open senior year.' : 'Just under is a close call, and you can always improve and try again next year.'}</p>
      {extra.map(o => <Row key={o.id} label={o.schoolName} value="Accepted" tone="good" />)}
      {groups.filter(g => g[1].length).map(([title, rows]) => (
        <Section key={title} title={title}>
          {table ? (
            <Compare head={['School', 'GPA', title === 'College' ? 'SAT' : testName, 'On you', 'Years', 'You']} rows={rows.map(({ school: c, standing }) => ({
              key: c.id, name: c.name, onClick: () => setPick(c.id), on: accepted(c.id),
              cells: [c.gpa ? c.gpa.toFixed(2) : 'Any', (title === 'College' ? c.sat : c.mcat || c.test) || 'None', short(quote(c).you), yearsLeft(life, c.programId), <Status key="s" s={standing} word={word(c.id) ?? (standing.status === 'ready' ? 'Yes' : standing.status === 'close' ? 'Close' : 'Not yet')} />],
            }))} />
          ) : (
            <div className="list">{rows.map(({ school: c, standing }) => (
              <button key={c.id} onClick={() => setPick(c.id)}>
                <span>{c.name}<small>{programName(c.programId)}. {c.gpa ? `GPA ${c.gpa.toFixed(2)}` : 'Open to all'}{c.sat ? `, SAT ${c.sat}` : ''}{c.mcat ? `, MCAT ${c.mcat}` : ''}{c.test ? `, ${testInfo(gradProgram(c.programId)!.test!).name} ${c.test}` : ''}{c.known && <em>Known for {c.known}</em>}</small></span>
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
        return (
          <Sheet title={c.name} onClose={() => setPick(null)} foot={yes || (c.programId === 'community' && canStart)
            ? <button className="go" disabled={!canStart} onClick={() => { if (act({ t: 'enroll', id: c.id })) setPick(null) }}>{canStart ? 'Start here' : 'Accepted. You start after graduation'}</button>
            : <button className="go" disabled={!!block(c) || chosen.standing.status === 'no'} onClick={() => act({ t: 'applyCollege', id: c.id })}>{block(c) ?? (chosen.standing.status === 'no' ? 'Not yet' : 'Apply')}</button>}>
            <Status s={chosen.standing} word={yes ? 'Accepted' : undefined} />
            {c.known && <p className="note">Known for {c.known}. Study that here and you meet more people and start at higher pay.</p>}
            <Needs s={chosen.standing} />
            <h3>What a year costs</h3>
            <Row label="Full price" note={`${money(q.tuition)} is tuition. The rest is housing, food and books`} value={money(q.budget)} />
            {q.grants > 0 && <Row label="Grants and scholarships" value={`-${money(q.grants)}`} tone="good" />}
            {q.gi > 0 && <Row label="GI Bill" value={`-${money(q.gi)}`} tone="good" />}
            {q.family > 0 && <Row label="Your family pays" value={`-${money(q.family)}`} tone="good" />}
            <Row label="On you" note="From work, savings and loans" value={money(q.you)} />
            <Row label="Length" value={plural(yearsLeft(life, c.programId), 'year')} />
            {life.career.job && c.programId !== 'community' && c.programId !== 'nursing' && <p className="warn soft">Going full time means leaving your job.</p>}
          </Sheet>
        )
      })()}
    </Page>
  )
}
