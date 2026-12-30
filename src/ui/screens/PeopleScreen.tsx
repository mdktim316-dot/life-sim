import { lockById, lockOn } from '../../engine/locks'
import { useState } from 'react'
import type { Kid, Life, Person } from '../../engine'
import { LOVE, MEET, careerById, majorById } from '../../engine/data'
import { activityBlock, activityCost, doneThisYear, lockedWith, peopleActions } from '../../engine/systems/activities'
import { appeal, around, looksLeft, readiness, ringsFor, scenesOpen, splitFor, wasAsked, weddingPrice, yearsMarried, yearsWith } from '../../engine/systems/love'
import { adoptView, babyOdds, canSave, clinicView, gradeOf, kidRoom, planView, reportCard } from '../../engine/systems/kids'
import { custodyShare, doing, firstName, inLawOf, kidsBill, kidsOf, littleOnes, mateOf, mateView, roleName, traitOf } from '../../engine/systems/people'
import { k12Of } from '../../engine/systems/past'
import { allFirms, placesWord } from '../../engine/firms'
import { knowsWorth, worthOf } from '../../engine/systems/worth'
import { cityCost } from '../../engine/util'
import { Bar, Locked, LockRow, MenuRow, Page, Pick, Row, Section, Sheet, Sure, Toggle } from '../parts'
import { icons } from '../icons'
import { money } from '../format'
import { act, back, open } from '../store'
import { chainNow } from '../../engine/systems/contacts'
import { Chain } from './CrewScreen'

export const bond = (n: number) => (n >= 78 ? 'Very close' : n >= 58 ? 'Close' : n >= 38 ? 'Fine' : n >= 20 ? 'Distant' : 'Barely speaking')
const pct = (n: number) => `${Math.round(n * 100)}%`
const HUES = 8
/** A circle with an initial, always the same color for the same person. */
export const Face = ({ p, big }: { p: { name: string }; big?: boolean }) => {
  const n = [...p.name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return <i className={big ? 'face big' : 'face'} style={{ background: `var(--hue-${n % HUES})` }} aria-hidden="true">{p.name[0]}</i>
}
const kin = (p: Person, of: Person) => (p.role === 'childlaw' ? `${of.alive ? 'Married to' : 'Was married to'} ${firstName(of)}` : `${firstName(of)}'s ${p.pronoun === 'she' ? 'daughter' : p.pronoun === 'he' ? 'son' : 'child'}`)
const PersonRow = ({ p, note, of }: { p: Person; note?: string; of?: Person }) => (
  <button key={p.id} onClick={() => open('person', p.id)}><Face p={p} /><span>{p.name}
    <small>{roleName(p)}, {p.age}. {of ? `${kin(p, of)}.` : note ?? (knowsWorth(p) && p.work ? '' : `${doing(p)}.`)}</small>
    {(of || (knowsWorth(p) && p.work)) && <small>{doing(p)}{p.work && <em>{money(p.work.pay)} a year</em>}</small>}
    <Bar value={p.rel} tone={p.rel < 25 ? 'low' : 'own'} /></span><b><small>{bond(p.rel)}</small></b>{icons.next}</button>
)

export function PeopleScreen({ life }: { life: Life }) {
  const alive = life.people.filter(p => p.alive)
  const mate = mateOf(life)
  const by = (...roles: Person['role'][]) => alive.filter(p => roles.includes(p.role))
  const kids = kidsOf(life).sort((a, b) => b.age - a.age)
  const family = by('mother', 'father', 'sibling', 'inlaw')
  // Each grown kid's husband or wife, then their kids, then the next family
  const order = life.people.filter(p => p.role === 'child').sort((a, b) => b.age - a.age).map(k => k.id)
  const branch = by('childlaw', 'grandchild').sort((a, b) => order.indexOf(a.of!) - order.indexOf(b.of!) || Number(a.role === 'grandchild') - Number(b.role === 'grandchild') || b.age - a.age)
  const friends = by('friend')
  const past = by('ex')
  const gone = life.people.filter(p => !p.alive)
  const list = (people: Person[]) => <div className="list people">{people.map(p => <PersonRow key={p.id} p={p} />)}</div>
  return (
    <Page title="People">
      {mate && <Section title={mate.role === 'spouse' ? 'Married' : mate.role === 'fiance' ? 'Engaged' : 'Together'} aside={mate.role === 'spouse' ? years(yearsMarried(life, mate)) : years(yearsWith(life, mate))}>{list([mate])}</Section>}
      <nav className="menulist">
        {lockOn(life, 'dating') ? <Locked life={life} id="dating" icon={icons.ring} /> : !mate && <MenuRow icon={icons.ring} title="Dating" note={life.love.off ? 'Off. Turn it on when you want to' : 'Look for someone, or say not now'} onClick={() => open('dating')} />}
        {mate?.role !== 'spouse' && <Locked life={life} id="wedding" icon={icons.ring} />}
        {mate?.role === 'fiance' && <MenuRow icon={icons.ring} title="Plan the wedding" note={`City hall to ${money(weddingPrice(life, 'grand').cost)}. Prenup too, if you want one`} onClick={() => open('wedding')} />}
        {lockOn(life, 'children') ? <Locked life={life} id="children" icon={icons.stroller} /> : life.age < 63 && <MenuRow icon={icons.stroller} title={kids.length ? 'Have another child' : 'Have a child'} note={life.love.adopt ? 'You are on an adoption list' : life.love.hopes === 'yes' ? 'You are trying' : life.love.hopes === 'open' ? 'If it happens, it happens' : 'Try, visit a clinic or adopt'} onClick={() => open('children')} />}
      </nav>
      {kids.length > 0 && <Section title="Kids">{list(kids)}</Section>}
      {branch.length > 0 && <Section title={branch.every(p => p.role === 'grandchild') ? 'Grandkids' : branch.every(p => p.role === 'childlaw') ? 'In-laws' : 'Grandkids and in-laws'}>
        <div className="list people">{branch.map(p => <PersonRow key={p.id} p={p} of={life.people.find(x => x.id === p.of)} />)}</div>
      </Section>}
      <Section title="Family">{family.length ? list(family) : <p className="note">Nobody left at home.</p>}</Section>
      <Section title="Friends">{friends.length ? list(friends) : <p className="note">{life.age < 5 ? 'You have not met anyone yet.' : 'Nobody close right now. Clubs, work and coaching all bring people in.'}</p>}</Section>
      {chainNow(life).length > 0 && <Section title={`Above you at ${life.career.job!.employer}`}><Chain life={life} /></Section>}
      <nav className="menulist">{life.contacts.length > 0 ? <MenuRow icon={icons.badge} title="People from work" note={workNote(life)} onClick={() => open('contacts')} /> : <Locked life={life} id="coworkers" icon={icons.badge} />}</nav>
      {past.length > 0 && <Section title="Your past">{list(past)}</Section>}
      {gone.length > 0 && <Section title="In memory"><p className="note">{gone.map(p => `${p.name} (${roleName(p).toLowerCase()})`).join(', ')}</p></Section>}
    </Page>
  )
}
export const workNote = (life: Life) => { const now = life.contacts.filter(c => c.now).length; const n = life.contacts.length - now; return [now ? `${now} with you now` : '', n ? `${n} from before` : ''].filter(Boolean).join(', ') || 'Nobody yet' }
const years = (n: number) => (n < 1 ? 'This year' : `${n} year${n === 1 ? '' : 's'}`)

// ---- One person ----
export function PersonPage({ life, id }: { life: Life; id?: string }) {
  const p = life.people.find(x => x.id === id && x.alive)
  const [asking, setAsking] = useState<'propose' | 'end' | 'divorce' | null>(null)
  if (!p) return <Page title="People"><p className="note pad">They are not in your life anymore.</p></Page>
  const t = traitOf(p)
  const mate = ['partner', 'fiance', 'spouse'].includes(p.role)
  const name = firstName(p)
  const kid = p.kid
  const parents = kid?.other ? life.people.find(x => x.id === kid.other) : undefined
  const known = p.age >= 5
  const worth = knowsWorth(p) ? worthOf(p) : null
  const family = lockById('familyfirm')
  const law = p.role === 'child' ? inLawOf(life, p) : undefined
  return (
    <Page title={p.name}>
      <div className="personhead"><Face p={p} big /><div><strong>{roleName(p)}, {p.age}</strong><span>{doing(p)}</span><small>{bond(p.rel)}, {Math.round(p.rel)} of 100</small></div></div>
      <Bar value={p.rel} tone={p.rel < 25 ? 'low' : 'own'} />
      {known && <p className="note bio">{t.name}. {t.line}</p>}
      {life.age < 3 && <p className="note">You mostly need to be held right now.</p>}

      {mate && <div className="options gap">
        {!life.love.together && <Step title="Move in together" r={readiness(life, p, 'moveIn')} no={life.housing === 'campus' || life.housing === 'barracks' ? 'Not while you live where you do' : undefined} detail={life.housing === 'own' ? `${name} moves in with you` : 'You split the rent until you marry'} onClick={() => act({ t: 'moveIn' })} />}
        {p.role === 'partner' && <Step title="Propose" r={readiness(life, p, 'propose')} no={life.memory.flags[`asked_${p.id}`] === life.turn ? 'You asked this year' : undefined} onClick={() => setAsking('propose')} />}
        {p.role === 'fiance' && <button onClick={() => open('wedding')}><b>Plan the wedding</b><small>City hall to {money(weddingPrice(life, 'grand').cost)}, prenup too</small></button>}
      </div>}
      {kid && p.age < 18 && <Raising life={life} p={p} kid={kid} />}

      {kid && canSave(p) && <nav className="menulist flat"><MenuRow icon={icons.school} title="529 college plan" note={planNote(life, p)} onClick={() => open('invest', p.id)} /></nav>}

      {worth && <Section title="Work and money">
        {p.work ? <Row label={doing(p)} note="A year, before taxes" value={money(p.work.pay)} /> : <Row label="Work" value={doing(p)} />}
        <Row label="Net worth" note="About, from their work, habits and loans" value={money(worth.net)} tone={worth.net < 0 ? 'bad' : undefined} />
        {worth.firm > 0 && <Row label={p.kid!.firm!.owns!.name} note={`The family business, ${placesWord(p.kid!.firm!.owns!)}, less what it owes`} value={money(worth.firm)} />}
        <Row label="Saved" value={money(worth.saved)} />
        <Row label="Owes" value={money(worth.debt)} tone={worth.debt > 0 ? 'bad' : undefined} />
      </Section>}

      {kid && !kid.firm?.owns && !kid.retiredAt && (p.age < 18 || !allFirms(life).length) && <nav className="menulist flat"><LockRow icon={icons.box} title={family.title!} what={family.what} need={family.need!} /></nav>}
      {kid && p.age >= 18 && !kid.firm?.owns && !kid.retiredAt && allFirms(life).length > 0 && <nav className="menulist flat">{allFirms(life).filter(o => !kid.firm || kid.firm.at === o.job.firm!.name).map(o => <MenuRow key={o.job.firm!.id} icon={icons.box} title="The family business" note={kid.firm ? `${name} works at ${o.job.firm!.name}` : `Bring ${name} into ${o.job.firm!.name}`} onClick={() => open('firm', o.job.firm!.id)} />)}</nav>}

      <Section title="This year">
        <div className="options">
          {peopleActions(life, p).map(a => {
            const done = doneThisYear(life, a.id, p.id)
            const cost = activityCost(life, a)
            const block = activityBlock(life, a, p.id)
            return <button key={a.id} disabled={done} className={block ? 'dim' : undefined} onClick={() => act({ t: 'with', id: a.id, who: p.id }) && a.id === 'drift' && back()}><b>{a.name}</b><small>{done ? 'Done this year' : `${a.detail.replaceAll('{name}', name)}${cost ? `. ${money(cost)}` : ''}${a.hours ? `. ${a.hours} hours a week` : ''}`}{!done && block ? `. ${block}` : ''}</small></button>
          })}
          {lockedWith(life, p).map(({ a, need }) => <button key={a.id} className="shut" disabled><b>{a.name} {icons.lock}</b><small>{a.detail.replaceAll('{name}', name)}. <em>{need}</em></small></button>)}
        </div>
      </Section>

      <Section title={`About ${name}`}>
        {p.atHome && <Row label="Back to work" note={p.atHome.job.title ?? careerById(p.atHome.job.careerId).levels[p.atHome.job.level].title} value={`Age ${p.atHome.until}`} />}
        {!worth && p.work && <Row label="Work" note={careerById(p.work.careerId).name} value={doing(p)} />}
        {!worth && p.work && (p.rel >= 40 || mate) && <Row label="Pay" note={p.role === 'spouse' ? 'Goes into the same account as yours' : undefined} value={`${money(p.work.pay)} a year`} />}
        {p.retired !== undefined && !p.work && <Row label="Retired" note={p.pension ? `Lives on a pension of ${money(p.pension)} a year` : undefined} value={`Age ${p.retired}`} />}
        {p.own && mate && <Row label="With money" note={LOVE.habits[p.own.habit].line} value={LOVE.habits[p.own.habit].name} />}
        {p.own && mate && p.role !== 'spouse' && <Row label="Saved" value={money(p.own.saved)} />}
        {p.own && mate && p.role !== 'spouse' && p.own.debt > 0 && <Row label="Owes" note="Yours too after a wedding" value={money(p.own.debt)} tone="bad" />}
        {p.own && mate && life.age < 60 && <Row label="Kids" value={LOVE.wants[p.own.kids]} />}
        {p.mate && <Row label="Married to" value={law ? <button className="link" onClick={() => open('person', law.id)}>{p.mate}</button> : p.mate} />}
        {!!p.little?.length && <Row label={p.little.length === 1 ? 'Child' : 'Children'} value={p.little.join(', ')} />}
        {parents && <Row label="Other parent" value={parents.name} />}
        {kid?.from === 'adopted' && <Row label="Joined the family" value="By adoption" />}
        {!worth && !!kid?.debt && <Row label="Student loans" note="In their name" value={money(kid.debt)} />}
        {p.of && <Row label={p.role === 'inlaw' ? 'Parent of' : p.role === 'childlaw' ? (life.people.find(x => x.id === p.of)?.alive ? 'Married to' : 'Was married to') : 'Child of'} value={life.people.find(x => x.id === p.of)?.name ?? 'Family'} />}
        {known && <Row label="Likes" value={`${LOVE.likes[t.likes][0].toUpperCase()}${LOVE.likes[t.likes].slice(1)}`} />}
        <Story life={life} p={p} />
      </Section>
      {mate && <div className="actions gap"><button className="ghost danger" onClick={() => setAsking(p.role === 'spouse' ? 'divorce' : 'end')}>{p.role === 'spouse' ? 'Ask for a divorce' : p.role === 'fiance' ? 'Call it off' : 'Break up'}</button></div>}

      {asking === 'propose' && (
        <Sheet title={`Propose to ${name}`} onClose={() => setAsking(null)}>
          <p className="note">{readiness(life, p, 'propose').why}.</p>
          <div className="options">{ringsFor(life).map(r => <button key={r.id} disabled={life.money.cash < r.cost} onClick={() => { act({ t: 'propose', ring: r.id }); setAsking(null) }}><b>{r.name}{r.cost ? `, ${money(r.cost)}` : ''}</b><small>{life.money.cash < r.cost ? `You have ${money(life.money.cash)}` : r.detail}</small></button>)}</div>
        </Sheet>
      )}
      {asking === 'end' && <Sure title={`End it with ${name}?`} yes="End it" text={life.love.together ? 'You would each need your own place, and your own rent.' : 'You would both go back to being single.'} onYes={() => { act({ t: 'breakUp' }); back() }} onClose={() => setAsking(null)} />}
      {asking === 'divorce' && <DivorceSheet life={life} p={p} onClose={() => setAsking(null)} />}
    </Page>
  )
}
const planNote = (life: Life, p: Person) => {
  const k = p.kid!
  return k.fund < 1 && !k.save ? 'Nothing saved yet' : `${money(k.fund)}${k.save ? `, plus ${money(k.save)} a year` : ''}. Should cover ${pct(planView(life, p).covers)}`
}
/** Where they studied and worked, laid out like your own resume. */
function Story({ life, p }: { life: Life; p: Person }) {
  const w = LOVE.past.words
  const k12 = k12Of(life, p)
  if (k12) return <section className="cv"><h2>Education</h2><article><b>{k12.name}</b><span>{doing(p).replace(/^In /, '').replace(/^./, c => c.toUpperCase())}</span>{k12.gpa !== null && <small>{k12.gpa.toFixed(2)} GPA</small>}</article></section>
  const past = p.past
  if (!past) return null
  const school = [...past.school].reverse()
  const work = [...past.work].reverse()
  return (
    <>
      <section className="cv">
        <h2>Education</h2>
        {past.now && <article><b>{past.now}</b><span>{p.kid?.major ? majorById(p.kid.major).name : w.now}</span>{p.kid?.major && <small>{w.now}</small>}</article>}
        {school.map((s, i) => <article key={i}><b>{s.name}</b><span>{s.what}</span><small>{s.gpa.toFixed(2)} GPA, age {s.age}</small></article>)}
        <article><b>{w.hs}</b><span>{w.diploma}</span><small>{past.hs.toFixed(2)} GPA</small></article>
      </section>
      <section className="cv">
        <h2>Work</h2>
        {!work.length && <p className="note">{w.none}</p>}
        {work.map((s, i) => (
          <article key={i}>
            <div><b>{s.steps.at(-1)!.title}</b><i>{s.to === null ? `Age ${s.from} to now` : s.from === s.to ? `Age ${s.from}` : `Age ${s.from} to ${s.to}`}</i></div>
            <span>{s.at[0].toUpperCase() + s.at.slice(1)}</span>
            {s.steps.length > 1
              ? <p>{[...s.steps].reverse().map((x, n) => <span className="step" key={n}><span>{x.title}, age {x.age}</span>{x.pay !== undefined && <span>{money(x.pay)}</span>}</span>)}</p>
              : null}
            {s.end !== undefined && <small>{s.steps[0].pay !== undefined && s.steps[0].pay !== s.end ? `Pay went from ${money(s.steps[0].pay)} to ${money(s.end)}` : `${money(s.end)} a year`}</small>}
            {s.why && <small>{s.why}</small>}
          </article>
        ))}
      </section>
      {!!p.story?.length && <section className="cv">
        <h2>What has happened</h2>
        {[...p.story].reverse().map((s, i) => <article key={i}><div><span>{s.text}</span><i>Age {s.age}</i></div></article>)}
      </section>}
    </>
  )
}
function Step({ title, r, no, detail, onClick }: { title: string; r: { status: string; why: string }; no?: string; detail?: string; onClick: () => void }) {
  const off = !!no || r.status === 'no'
  return <button disabled={off} onClick={onClick}><b>{title}</b><small>{no ?? `${r.why}${!off && detail ? `. ${detail}` : ''}`}</small></button>
}
function Raising({ life, p, kid }: { life: Life; p: Person; kid: Kid }) {
  const cost = kidsBill(life)
  const n = littleOnes(life).length
  return (
    <Section title="Raising them" aside={kid.custody === 'full' ? undefined : `With you ${pct(custodyShare(p))} of the time`}>
      <Pick label="How you raise them" value={kid.raise} options={LOVE.raise.map(r => ({ id: r.id as Kid['raise'], label: r.name, detail: r.detail }))} onPick={value => act({ t: 'raise', who: p.id, value })} />
      {(['happiness', 'smarts', 'discipline', 'health'] as const).map(k => <div className="meter" key={k}><span>{k[0].toUpperCase() + k.slice(1)}</span><Bar value={kid.stats[k]} tone="own" /><b>{Math.round(kid.stats[k])}</b></div>)}
      {p.age >= 6 && <Row label="At school" note={`${Math.round(gradeOf(p))} of 100. ${LOVE.kidJobs.grades.state} gets into a state school at 18, ${LOVE.kidJobs.grades.top} into a famous one`} value={reportCard(p)} />}
      <Row label={n > 1 ? 'All your kids cost' : 'What a year costs'} note={cost.care >= 1 ? `${money(cost.care)} of it is child care` : 'Food, clothes and everything they lose'} value={money(cost.home + cost.care)} />
    </Section>
  )
}
function DivorceSheet({ life, p, onClose }: { life: Life; p: Person; onClose: () => void }) {
  const shared = littleOnes(life).filter(k => k.kid?.other === p.id)
  const [custody, setCustody] = useState<'mine' | 'half' | 'theirs'>('half')
  const name = firstName(p)
  const bondOf = shared.length ? shared.reduce((a, k) => a + k.rel, 0) / shared.length : 0
  return (
    <Sheet title={`Divorce ${name}?`} onClose={onClose}>
      <p className="note">{life.love.prenup ? 'You have a prenup, so each of you keeps the share you earned.' : 'With no prenup, what you built since the wedding is split.'} {name}'s own debts leave too.</p>
      {shared.length > 0 && <Pick label="The kids" value={custody} options={[{ id: 'mine', label: 'Mostly you', detail: bondOf >= LOVE.custody.close ? 'You are close to them, so a court would agree.' : `Courts want closeness of ${LOVE.custody.close}. You average ${Math.round(bondOf)}, so it would come out even.` }, { id: 'half', label: 'Half and half', detail: 'Both homes, every other week.' }, { id: 'theirs', label: `Mostly ${name}`, detail: 'Every other weekend, and you pay support.' }]} onPick={setCustody} />}
      <div className="options gap">
        {LOVE.divorce.ways.map(w => {
          const s = splitFor(life, w.id)
          return <button key={w.id} onClick={() => { if (act({ t: 'divorce', way: w.id, custody })) { onClose(); back() } }}><b>{w.name}</b><small>{w.detail}. {name} leaves with about {money(s.theirs)}. Lawyers {money(s.fee)}.{s.alimony > 0 ? ` You would pay ${money(s.alimony)} a year for ${s.years} years.` : s.alimony < 0 ? ` You would get ${money(-s.alimony)} a year for ${s.years} years.` : ''}</small></button>
        })}
      </div>
    </Sheet>
  )
}

// ---- Finding someone ----
export function DatingScreen({ life }: { life: Life }) {
  const mate = mateOf(life)
  const people = around(life)
  const left = looksLeft(life)
  const places = MEET.places.filter(p => scenesOpen(life, p.id).length > 0)
  const quiet = MEET.places.filter(p => !places.includes(p))
  return (
    <Page title="Dating">
      {mate ? <Section title="You are seeing someone"><div className="list people"><PersonRow p={mate} /></div></Section> : <>
        <Section title="Right now"><Toggle label="Open to meeting someone" note={life.love.off ? 'Off. Nobody will be put in your way' : 'Now and then somebody turns up on their own'} on={!life.love.off} onSet={on => act({ t: 'dating', on })} /></Section>
        {!life.love.off && <>
        <Section title="Go and meet someone" aside={left > 0 ? `${left} left this year` : 'Next year'}>
          <nav className="menulist flat">{places.map(p => <MenuRow key={p.id} icon={icons[p.icon as keyof typeof icons]} title={p.name} note={p.note} dim={left <= 0} onClick={() => act({ t: 'goOut', place: p.id })} />)}{quiet.map(p => <LockRow key={p.id} icon={icons[p.icon as keyof typeof icons]} title={p.name} what={p.note} need="Nobody new goes there right now. A new age, school, job or city changes that." />)}</nav>
          {!places.length && <p className="note">You have met everyone there is to meet that way for now. A new school, job or city brings new people.</p>}
        </Section>
        <Section title="People you know of">
          <div className="dates">
            {people.map(p => {
              const a = appeal(life, p)
              const asked = wasAsked(life, p.id)
              return (
                <article key={p.id}>
                  <Face p={p} big />
                  <div><strong>{p.name}, {p.age}</strong><span>{doing(p)}</span><p>{traitOf(p).name}. {traitOf(p).line}</p><small>{LOVE.habits[p.own!.habit].name}. {LOVE.wants[p.own!.kids]}.</small>
                    <small className={`status ${a.status === 'yes' ? 'ready' : a.status === 'maybe' ? 'close' : 'not'}`}>{a.status === 'yes' ? `Looking for ${a.wants}. That's you.` : `Looking for ${a.wants}, ${a.need} or better. You are at ${a.have}.`}</small></div>
                  <button className={a.status === 'no' ? 'ghost' : 'go'} disabled={asked} onClick={() => act({ t: 'askOut', who: p.id })}>{asked ? 'Asked this year' : a.status === 'maybe' ? `Ask ${firstName(p)} out, ${pct(a.odds)}` : `Ask ${firstName(p)} out`}</button>
                </article>
              )
            })}
          </div>
        </Section>
        <nav className="menulist"><Locked life={life} id="matchmaker" icon={icons.people} />{!lockOn(life, 'matchmaker') && <MenuRow icon={icons.people} title="Hire a matchmaker" note="Three introductions who are easier to win over" right={money(LOVE.dating.matchmaker)} dim={life.money.cash < LOVE.dating.matchmaker} onClick={() => act({ t: 'matchmaker' })} />}</nav>
        </>}
      </>}
    </Page>
  )
}

// ---- The wedding ----
export function WeddingScreen({ life }: { life: Life }) {
  const p = mateOf(life)
  if (!p || p.role !== 'fiance') return <Page title="Wedding"><p className="note pad">{p?.role === 'spouse' ? `You and ${firstName(p)} are married.` : 'You need to be engaged first.'}</p></Page>
  const name = firstName(p)
  const refused = life.memory.flags.prenup_no === life.turn
  return (
    <Page title="Plan the wedding">
      <Section title="Before you sign anything">
        <Row label={`${name} brings`} note={p.own!.debt > 0 ? `And owes ${money(p.own!.debt)}, which becomes yours too` : 'And owes nothing'} value={money(p.own!.saved)} />
        <div className="options gap"><button disabled={life.love.prenup || refused} onClick={() => act({ t: 'prenup' })}><b>{life.love.prenup ? 'Prenup signed' : 'Sign a prenup'}</b><small>{life.love.prenup ? 'If it ends, each of you keeps the share you earned' : refused ? `${name} said no this year` : `Each of you would keep the share you earned. Lawyers ${money(LOVE.prenup.cost)}. ${p.rel >= 60 ? `${name} would sign, and might not love being asked.` : `${name} would not sign yet. That takes closeness of 60.`}`}</small></button></div>
      </Section>
      <Section title="What kind of day" aside={`${money(life.money.cash)} in cash`}>
        <div className="options">
          {LOVE.weddings.map(w => {
            const c = weddingPrice(life, w.id)
            const short = w.id !== 'court' && life.money.cash < c.you
            return <button key={w.id} disabled={short} onClick={() => act({ t: 'wed', wedding: w.id }) && back()}><b>{w.name}, {money(c.you)}</b><small>{w.detail}. {c.help ? `${money(c.cost)} in all, and your family offers ${money(c.help)}. ` : ''}Gifts usually bring back about {money(c.gifts)}.{short ? ` You are ${money(c.you - life.money.cash)} short.` : ''}</small></button>
          })}
        </div>
      </Section>
    </Page>
  )
}

// ---- A child ----
export function ChildrenScreen({ life }: { life: Life }) {
  const p = life.love.together ? mateOf(life) : undefined
  const odds = p ? babyOdds({ ...life, love: { ...life.love, hopes: 'yes' } }, p) : 0
  const round = clinicView(life, 'round')
  const sur = clinicView(life, 'surrogate')
  const foster = adoptView(life, 'foster')
  const priv = adoptView(life, 'private')
  return (
    <Page title="Have a child">
      <Section title="What to expect">
        <Row label="A year of raising one" note="Food, clothes, health and activities where you live" value={money(LOVE.kids.base * LOVE.kids.style[life.lifestyle] * cityCost(life.city))} />
        <Row label="Child care before school" note={p && !p.work ? `${firstName(p)} is home, so you would not need it` : 'Unless one of you stays home'} value={money(LOVE.care.under5 * cityCost(life.city))} />
        <Row label="Your time" note="A partner at home takes some of it" value={`${LOVE.kidHours.under5} hours a week`} />
        {!kidRoom(life) && <p className="note">Your house is full.</p>}
      </Section>
      {p && odds > 0 && (
        <Section title={`You and ${firstName(p)}`} aside={LOVE.wants[p.own!.kids]}>
          <Pick label="Trying" value={life.love.hopes} options={[{ id: 'no', label: 'Not now' }, { id: 'open', label: 'If it happens', detail: `About ${pct(odds * LOVE.birth.open)} a year.` }, { id: 'yes', label: 'Try', detail: `About ${pct(odds)} a year at your age.` }]} onPick={value => act({ t: 'hopes', value })} />
        </Section>
      )}
      <Section title="Other ways">
        <div className="options">
          <button disabled={!!round.no} onClick={() => act({ t: 'clinic', kind: 'round' })}><b>Fertility clinic, {money(round.cost)}</b><small>{round.no ?? `One round. About ${pct(round.odds)} work.`}</small></button>
          <button disabled={!!sur.no} onClick={() => act({ t: 'clinic', kind: 'surrogate' })}><b>Surrogate, {money(sur.cost)}</b><small>{sur.no ?? `About ${pct(sur.odds)} work.`}</small></button>
          <button disabled={!!foster.no} onClick={() => act({ t: 'adopt', kind: 'foster' })}><b>Adopt from foster care, {money(foster.cost)}</b><small>{foster.no ?? 'A child of 2 to 11, in one to three years'}</small></button>
          <button disabled={!!priv.no} onClick={() => act({ t: 'adopt', kind: 'private' })}><b>Adopt a newborn, {money(priv.cost)}</b><small>{priv.no ?? 'Through an agency, in one to three years. A tax credit gives some of it back'}</small></button>
        </div>
      </Section>
    </Page>
  )
}
/** What your partner would say about a big purchase, shown before you sign. */
export function MateNote({ life, price }: { life: Life; price: number }) {
  const v = mateView(life, price)
  return v ? <p className={v.by < 0 ? 'note warn' : 'note'}>{v.text}</p> : null
}
