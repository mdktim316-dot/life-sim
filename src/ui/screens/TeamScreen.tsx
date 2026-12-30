import { useState } from 'react'
import type { Life } from '../../engine'
import { SPORTS, sportPos } from '../../engine/data'
import type { Season, SportId, TeamWork } from '../../engine/types'
import { campusYear } from '../../engine/cond'
import { gradeTarget } from '../../engine/systems/school'
import { freeHours } from '../../engine/systems/time'
import { LEAGUE, aidName, athletic, athleticWord, canSign, ceiling, depth, draftAge, extraCost, gradeStanding, grown, hurtOdds, leagueOf, nextRole, offers, pickFor, pickWords, rankOf, roleName, schoolQuality, schoolTeam, skillNext, skillOf, sportsFor, starsOf, stockOf, styleOf, talentOf, teamHours, tierOf, triedThisYear, tryStanding, yearsOfBall, type Offer } from '../../engine/systems/sport'
import { Bar, Details, Efforts, Locked, MenuRow, Needs, needText, Page, Row, Section, Sheet, Sure, Toggle } from '../parts'
import { icons } from '../icons'
import { money, plural, signed } from '../format'
import { act, open } from '../store'
import { DraftBox } from './ProScreen'

export const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`${n} of 5 stars`}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= n ? 'on' : ''}>{icons.star}</i>)}</span>

/** What your body gives you, before any skill. The same block on this page and the profile. */
export function AthleticMeter({ life }: { life: Life }) {
  const now = athletic(life)
  return <div className="meter stat"><span>Athletic<small>{athleticWord(now)}. Talent, health, training and age</small></span><Bar value={now} tone="own" /><b>{Math.round(now)}</b></div>
}

export function TeamScreen({ life }: { life: Life }) {
  const t = life.sport.team
  if (!t) return <Tryouts life={life} />
  return <Roster life={life} />
}

/** No team yet: what each sport asks for, position by position. */
function Tryouts({ life }: { life: Life }) {
  const sports = sportsFor(life)
  const [sport, setSport] = useState<SportId>(sports[0])
  const [pos, setPos] = useState<string | null>(null)
  const level = schoolTeam(life, sport)
  const seasons = life.sport.seasons
  const rows = SPORTS.sports[sport].positions.map(p => ({ p, s: tryStanding(life, sport, p.id) }))
  const picked = rows.find(r => r.p.id === pos)
  const done = triedThisYear(life)
  const trained = life.sport.drilled === life.turn
  const out = !!level && (level.at === 'college' || level.at === 'juco') && !yearsOfBall(life)
  return (
    <Page title="Teams">
      <div className="hero small">
        <small>{level?.name ?? 'No team here'}</small>
        <strong>{level ? 'Tryouts' : 'Not right now'}</strong>
        <span className="muted">{!level ? 'Teams start in middle school and run through college.' : out ? 'Your college eligibility is used up. The clock starts at 19 and runs five years.' : done ? 'You had your tryout this year. Train, and come back next year.' : 'Pick a position. Meet what it asks for and you are on the team.'}</span>
      </div>
      {sports.length > 1 && <div className="chips two">{sports.map(s => <button key={s} aria-pressed={s === sport} onClick={() => { setSport(s); setPos(null) }}>{SPORTS.sports[s].name}</button>)}</div>}
      <Section title="Where you stand"><AthleticMeter life={life} /><div className="meter stat"><span>Skill<small>{SPORTS.sports[sport].name}. Practice builds it</small></span><Bar value={skillOf(life, sport)} tone="own" /><b>{Math.round(skillOf(life, sport))}</b></div></Section>
      {life.age >= 10 && <button className="ghost wide" disabled={trained} onClick={() => act({ t: 'drill', sport })}>{trained ? 'You trained this year' : `Train on your own, skill ${signed(SPORTS.fit.drillSkill)}`}</button>}
      <nav className="menulist flat"><Locked life={life} id="drill" icon={icons.ball} /></nav>
      {level && !out && (
        <Section title="Positions" aside={done ? 'Next year' : 'One tryout a year'}>
          <div className="list pick1 tap">
            {rows.map(({ p, s }) => (
              <button key={p.id} disabled={done} onClick={() => setPos(p.id)}>
                <span>{p.name}<small>{s.status === 'ready' ? p.detail : s.needs.filter(n => !n.ok).map(needText).join('. ')}</small></span>
                <b className={s.status === 'ready' ? 'good' : ''}>{s.status === 'ready' ? 'Ready' : s.status === 'close' ? `${Math.round(s.odds * 100)}%` : `${s.needs.filter(n => !n.ok).length} to go`}</b>
              </button>
            ))}
          </div>
        </Section>
      )}
      {seasons.length > 0 && <Seasons life={life} />}
      {canSign(life) && offers(life).length > 0 && <nav className="menulist flat"><MenuRow icon={icons.star} title="College offers" note={`${plural(offers(life).length, 'school')} would take you`} onClick={() => open('recruit')} /></nav>}
      {picked && (
        <Sheet title={picked.p.name} onClose={() => setPos(null)} foot={<button className="go" onClick={() => { setPos(null); act({ t: 'tryout', sport, pos: picked.p.id }) }}>{picked.s.status === 'close' ? `Try out anyway, ${Math.round(picked.s.odds * 100)}%` : 'Try out'}</button>}>
          <p className="note">{picked.p.detail}.</p>
          <Needs s={picked.s} />
        </Sheet>
      )}
    </Page>
  )
}

function Roster({ life }: { life: Life }) {
  const [quit, setQuit] = useState(false)
  const t = life.sport.team!
  const skill = skillOf(life, t.sport)
  const up = nextRole(life)
  const grades = gradeStanding(life)
  const style = styleOf(t.style)
  const last = life.sport.seasons.at(-1)
  const college = t.at === 'college' || t.at === 'juco'
  const league = leagueOf(life, t.sport)
  const pick = t.at === 'college' ? pickFor(league, stockOf(life)) : null
  const calls = canSign(life) ? offers(life).length : 0
  const next = (work: TeamWork) => skillNext(life, { work }, life.age + 1, skill)
  const stars = starsOf(life.sport.rating)
  return (
    <Page title={SPORTS.sports[t.sport].name} aside={`${freeHours(life)} free hours`}>
      <div className="hero small">
        <small>{t.name}{t.at === 'college' ? `, ${tierOf(t.tier).name}` : ''}</small>
        <strong>{roleName(t.role)}, {sportPos(t.sport, t.pos).name.toLowerCase()}</strong>
        <span className="muted">{last && last.team === t.name ? `Last season: ${last.record}.${last.line ? ` ${last.line}.` : ''}` : 'Your first season starts this year.'}</span>
      </div>
      <div className="facts three">
        <div><b>{Math.round(skill)}</b><small>Skill</small></div>
        <div><b>{Math.round(athletic(life))}</b><small>Athletic</small></div>
        {t.at === 'high' ? <button onClick={() => open('recruit')}><b>{stars}<i className="onestar">{icons.star}</i></b><small>Recruiting</small></button> : t.at === 'college' ? <div><b>#{rankOf(stockOf(life))}</b><small>At your spot</small></div> : <div><b>{grades.have}</b><small>GPA</small></div>}
      </div>
      {!grades.ok && <p className="warn">You need a {grades.need} to play and you have a {grades.have}. Until then you sit.</p>}
      <Section title="How hard you practice" aside="Until you change it">
        <Efforts label="How hard you practice" value={life.sport.work} onPick={value => act({ t: 'teamWork', value })} options={SPORTS.work.map(w => ({ id: w.id, label: w.name, big: String(Math.round(next(w.id))), under: `skill, ${teamHours(life, { work: w.id })} h` }))} />
        <Details>
          <Row label="Grades" value={(['coast', 'practice', 'hard'] as const).map(w => gradeTarget(life, { work: w }).toFixed(2)).join(' / ')} note="Where they head with each" />
          <Row label="Chance of an injury" value={(['coast', 'practice', 'hard'] as const).map(w => `${Math.round(hurtOdds(life, { work: w }) * 100)}%`).join(' / ')} note="This year, with each" />
          <Row label="Stress" value={SPORTS.work.map(w => signed(w.stress)).join(' / ')} note="A year of each" />
        </Details>
        {SPORTS.extras.map(e => { const cost = extraCost(life, e.id); return <Toggle key={e.id} label={e.name} note={`${e.detail}. Skill about ${signed(Math.round(e.skill * grown(life.age + 1) * SPORTS.pace * 10) / 10)} next year, ${e.hours} h a week${cost ? `, ${money(cost)}` : ''}.`} on={life.sport.extras.includes(e.id)} onSet={on => act({ t: 'teamExtra', id: e.id, on })} /> })}
      </Section>
      <Section title="Your role" aside={up ? `Next: ${roleName(up.role).toLowerCase()}` : 'Top of the team'}>
        <ol className="rolebar" aria-label="Roles">{SPORTS.roles.map(r => <li key={r.id} className={r.id === t.role ? 'on' : SPORTS.roles.findIndex(x => x.id === r.id) < SPORTS.roles.findIndex(x => x.id === t.role) ? 'past' : ''}>{r.name}</li>)}</ol>
        {up && <Needs s={up.standing} />}
      </Section>
      <Section title={college ? 'Depth chart' : 'At your position'}>
        {depth(life).map((d, i) => <Row key={d.name} label={<>{i + 1}. {d.me ? <b>You</b> : d.name}</>} note={d.year || undefined} value={d.skill} />)}
      </Section>
      {t.at === 'college' && life.age >= draftAge(league) && <DraftBox life={life} />}
      {t.at === 'college' && life.age < draftAge(league) && (
        <Section title={`${LEAGUE[league]} draft`}>
          <Row label="Projected today" value={pickWords(league, pick)} />
          <Row label="First year you can enter" note={SPORTS.draft[league].rule} value={life.age >= draftAge(league) ? 'Now' : `Age ${draftAge(league)}`} />
          <Row label="Seasons left to play" value={yearsOfBall(life)} />
        </Section>
      )}
      {t.at === 'college' && (life.edu.current?.credits ?? 0) >= 90 && yearsOfBall(life) >= 2 && <Toggle label="Come back next year" note="Stay in school for another season after your credits are done." on={life.sport.stay} onSet={value => act({ t: 'stayOn', value })} />}
      <Section title="Coach">
        <Row label={t.coach} note={style.detail} value={style.name} />
        {t.share > 0 && <Row label="Scholarship" value={t.share >= 1 ? 'Full' : `${Math.round(t.share * 100)}% of the bill`} />}
        {t.at === 'college' && life.sport.nil > 0 && <Row label="Name and likeness, last year" value={money(life.sport.nil)} />}
        <Row label="GPA to stay eligible" note={`You have ${grades.have}`} value={grades.need} tone={grades.ok ? undefined : 'bad'} />
      </Section>
      {(calls > 0 || t.at === 'high') && <nav className="menulist flat"><MenuRow icon={icons.star} title={college ? 'Transfer portal' : 'Recruiting'} note={life.sport.commit ? `Committed to ${life.sport.commit}` : calls ? `${plural(calls, 'school')} would take you` : life.age < SPORTS.recruit.offers ? 'Offers start at 16' : 'Nobody is calling yet'} onClick={() => open('recruit')} /></nav>}
      <Seasons life={life} />
      <Section title="Your body"><AthleticMeter life={life} /><p className="note">You were born with {talentOf(life)} of 100 in natural talent. At this pace you top out at a skill of about {Math.round(ceiling(life))}.</p></Section>
      <div className="exits"><button className="link danger" onClick={() => setQuit(true)}>Quit the team</button></div>
      {quit && <Sure title="Quit the team?" yes="Quit" text={t.share > 0 ? 'The scholarship goes with it, starting now.' : 'You can try out again next year if you still meet what they ask for.'} onYes={() => act({ t: 'quitTeam' })} onClose={() => setQuit(false)} />}
    </Page>
  )
}
const LEVELS: [Season['at'][], string][] = [[['pro'], 'Pro seasons'], [['college', 'juco'], 'College seasons'], [['high'], 'High school seasons'], [['middle'], 'Middle school seasons']]
/** "3,028 passing yards, 25 touchdowns and 12 interceptions" as numbers with words under them. Anything else stays a sentence. */
const statsOf = (line: string) => {
  const parts = line.split(/, (?=[\d.])| and (?=[\d.])/).map(p => /^([\d.,]+%?) (.+)$/.exec(p.trim()))
  return parts.length > 1 && parts.every(Boolean) ? parts.map(p => [p![1], p![2]]) : null
}
/** Every season ever played, newest first, one card each. Nothing is left out or cut short. */
export function Seasons({ life }: { life: Life }) {
  const list = [...life.sport.seasons].reverse()
  return LEVELS.map(([at, title]) => {
    const own = list.filter(s => at.includes(s.at))
    if (!own.length) return null
    return (
      <Section title={title} key={title} aside={String(own.length)}>
        <div className="seasons">{own.map((s, i) => <SeasonCard key={i} s={s} />)}</div>
      </Section>
    )
  })
}
function SeasonCard({ s }: { s: Season }) {
  const stats = statsOf(s.line)
  const spot = SPORTS.sports[s.sport]?.positions.find(p => p.id === s.pos)?.name.toLowerCase()
  const won = [...(s.title ? ['Champions'] : []), ...s.awards]
  return (
    <article className="season">
      <header><div><b>{s.team}</b><small>Age {s.age}. {roleName(s.role)}{spot ? `, ${spot}` : ''}</small></div>{s.record && <strong>{s.record}<small>Record</small></strong>}</header>
      {stats ? <dl>{stats.map(([n, what]) => <div key={what}><dt>{what}</dt><dd>{n}</dd></div>)}</dl> : <p>{s.line || 'Did not play'}</p>}
      {won.length > 0 && <ul>{won.map(a => <li key={a}>{a}</li>)}</ul>}
    </article>
  )
}

/** Who wants you, what they offer, and what you would be giving up. */
export function RecruitScreen({ life }: { life: Life }) {
  const [at, setAt] = useState<string | null>(null)
  const list = offers(life)
  const stars = starsOf(life.sport.rating)
  const portal = !life.edu.k12 && campusYear(life) > 0
  const here = list.find(o => o.school.name === at)
  const early = !!life.edu.k12 && life.age < SPORTS.recruit.offers
  return (
    <Page title={portal ? 'Transfer portal' : 'Recruiting'} aside={list.length ? plural(list.length, 'school') : undefined}>
      {portal ? (
        <div className="hero small"><small>Your skill</small><strong>{Math.round(skillOf(life, life.sport.team?.sport ?? 'basketball'))}</strong><span className="muted">Coaches go by how you play now. Moving means a new depth chart and a new roommate.</span></div>
      ) : (
        <div className="hero small"><small>Star rating</small><Stars n={stars} /><span className="muted">{life.sport.why || 'Scouts start watching in high school. They look once a year.'}</span></div>
      )}
      {life.sport.commit && <p className="note">You are committed to {life.sport.commit}. You sign when you graduate, and you can still change your mind.</p>}
      {early ? <p className="note">Colleges can make offers once you are 16. Until then, get better and play.</p> : !list.length ? <p className="note">{portal ? 'Nobody would start you ahead of where you are.' : 'Nobody has called yet. A stronger season or a summer camp changes that.'}</p> : (
        <Section title={portal ? 'Teams that want you' : 'Offers'} aside="Best deal first">
          <div className="list pick1 tap">
            {list.map(o => (
              <button key={o.school.name} onClick={() => setAt(o.school.name)}>
                <span>{o.school.name}{o.school.name === life.sport.commit ? ' (committed)' : ''}<small>{tierOf(o.tier).name}. {o.play}. {styleOf(o.style).name}</small></span>
                <b className={o.share >= 1 ? 'good' : ''}>{o.aid === 'walk' ? 'Walk-on' : o.share >= 1 ? 'Full ride' : `${Math.round(o.share * 100)}% paid`}<small>{o.you < 100 ? 'Free' : `${money(o.you)} a year`}</small></b>
              </button>
            ))}
          </div>
        </Section>
      )}
      {here && <OfferSheet life={life} o={here} portal={portal} onClose={() => setAt(null)} />}
    </Page>
  )
}
function OfferSheet({ life, o, portal, onClose }: { life: Life; o: Offer; portal: boolean; onClose: () => void }) {
  const mine = life.sport.commit === o.school.name
  const style = styleOf(o.style)
  const verb = life.edu.k12 ? (mine ? 'You are committed here' : 'Commit') : portal ? 'Transfer here' : 'Sign'
  return (
    <Sheet title={o.school.name} onClose={onClose} foot={<button className="go" disabled={mine} onClick={() => { onClose(); act({ t: 'sign', school: o.school.name }) }}>{verb}</button>}>
      <Row label="The deal" note={o.you < 100 ? 'School costs you nothing' : `About ${money(o.you)} a year on you, of ${money(o.full)}`} value={aidName(o)} />
      <Row label={`Team, ${o.school.state}`} value={tierOf(o.tier).name} />
      <Row label="Playing time" note={`Year one: ${roleName(o.first).toLowerCase()}, if you keep working like this`} value={o.play} />
      <Row label={`Coach ${o.coach.split(' ').at(-1)}`} note={style.detail} value={style.name} />
      <Row label="The school itself" value={schoolQuality(o.school)} />
      <Needs s={o.standing} />
    </Sheet>
  )
}
