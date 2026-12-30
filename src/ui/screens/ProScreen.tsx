import { useState } from 'react'
import type { Life } from '../../engine'
import { PROS, SPORTS, sportPos } from '../../engine/data'
import type { Pro, TeamWork } from '../../engine/types'
import { LEAGUE, athletic, pickWords, roleAt, roleName, skillOf, yearsOfBall } from '../../engine/systems/sport'
import { active, agentOf, canDraft, draftStanding, feeOf, payNow, primeOf, proCeiling, projection, proHurt, proNext, proSkill, proStep, roadStanding, rulesOf, wearOf, worth, yearsLeftOn } from '../../engine/systems/pro'
import { judge } from '../../engine/req'
import { Bar, Details, Efforts, MenuRow, Needs, Page, Pick, Row, Section, Sure, Toggle } from '../parts'
import { icons } from '../icons'
import { money, plural, signed } from '../format'
import { act, open } from '../store'
import { Seasons } from './TeamScreen'

const WORK: TeamWork[] = ['coast', 'practice', 'hard']
const sumOf = (l: number[]) => l.reduce((a, b) => a + b, 0)

/** Your player page while you play, and the record of it once you stop. */
export function ProScreen({ life }: { life: Life }) {
  const pro = life.sport.pro
  if (!pro) return <RoadScreen life={life} />
  return active(life) ? <Playing life={life} pro={pro} /> : <Retired life={life} pro={pro} />
}

function Playing({ life, pro }: { life: Life; pro: Pro }) {
  const [quit, setQuit] = useState(false)
  const rules = rulesOf(pro.league)
  const skill = proSkill(life)
  const last = [...life.sport.seasons].reverse().find(s => s.at === 'pro')
  const step = proStep(life)
  const pos = sportPos(pro.sport, pro.pos).name.toLowerCase()
  const free = pro.at === 'free'
  const prime = primeOf(life)
  return (
    <Page title={LEAGUE[pro.league]} aside={pro.seasons ? plural(pro.seasons, 'season') : 'First season'}>
      <div className="hero small">
        <small>{free ? 'No team' : pro.at === 'team' ? pro.team : pro.at === 'farm' ? `${pro.team}, ${pro.deal?.kind === 'twoWay' ? 'two-way deal' : rules.farm.replace('Practice', 'practice')}` : `Overseas, ${pro.team}`}</small>
        <strong>{free ? 'Waiting for a call' : pro.at === 'team' ? `${roleName(pro.role)}, ${pos}` : sportPos(pro.sport, pro.pos).name}</strong>
        <span className="muted">{last ? `Last season: ${last.record ? `${last.record}. ` : ''}${last.line || 'did not play'}.` : 'Your first season starts this year.'}</span>
      </div>
      <div className="facts three">
        <div><b>{Math.round(skill)}</b><small>Skill</small></div>
        <div><b>{Math.round(athletic(life))}</b><small>Athletic</small></div>
        <div><b>{Math.round(pro.fans)}</b><small>Fans</small></div>
      </div>
      <Section title="How hard you train" aside="Until you change it">
        <Efforts label="How hard you train" value={life.sport.work} onPick={value => act({ t: 'teamWork', value })} options={SPORTS.work.map(w => ({ id: w.id, label: w.name, big: String(Math.round(proNext(life, { work: w.id }))), under: `skill, wear ${signed(Math.round(wearOf(life, { work: w.id })))}` }))} />
        <Details>
          <Row label="Chance of an injury" value={WORK.map(w => `${Math.round(proHurt(life, { work: w }) * 100)}%`).join(' / ')} note="This year, with each" />
          <Row label="Where your skill tops out" value={WORK.map(w => Math.round(proCeiling(life, { work: w }))).join(' / ')} note="In your best years, with each" />
        </Details>
      </Section>
      <Section title="Put the offseason into" aside={`${pro.focus.length} of ${PROS.focus.most}`}>
        {PROS.focus.list.map(f => <Toggle key={f.id} label={f.name} note={`${f.detail}. ${focusNote(f.id)}`} on={pro.focus.includes(f.id)} onSet={on => act({ t: 'proFocus', id: f.id, on })} />)}
        {rules.winter && <Toggle label={rules.winter.name} note={`${rules.winter.detail}. About ${money(roleAt(pro.role) >= 2 ? rules.winter.starter : rules.winter.other)}.`} on={pro.winter} onSet={value => act({ t: 'winter', value })} />}
        <Toggle label="Play through injuries" note={`You miss fewer games. It costs ${PROS.hurtPlay.skill} skill now and wear that stays.`} on={pro.tough} onSet={value => act({ t: 'playHurt', value })} />
      </Section>
      <Section title="Your role" aside={step ? `Next: ${pro.at === 'team' ? roleName(step.role).toLowerCase() : 'a roster spot'}` : 'Top of the league'}>
        {pro.at === 'team' && <ol className="rolebar" aria-label="Roles">{SPORTS.roles.map((r, i) => <li key={r.id} className={r.id === pro.role ? 'on' : i < roleAt(pro.role) ? 'past' : ''}>{r.name}</li>)}</ol>}
        {step && <Needs s={judge(step.needs)} />}
        {pro.at === 'team' && <p className="note">Teams cut players under {rules.bar}. Meet a bar and the spot is yours.</p>}
      </Section>
      <Contract life={life} pro={pro} />
      <MoneyLink life={life} />
      <Section title="Your body">
        <div className="meter stat"><span>Wear<small>Every {PROS.prime.wear} points of it ages you a year</small></span><Bar value={pro.wear} tone="owe" /><b>{Math.round(pro.wear)}</b></div>
        {pro.at === 'team' && <div className="meter stat"><span>Chemistry<small>With this team. It helps you win</small></span><Bar value={pro.chem} tone="own" /><b>{Math.round(pro.chem)}</b></div>}
        <p className="note">{life.age <= prime ? `Your best years run to about ${prime}. After that, skill slips a little more each year.` : `Your best years ran to about ${prime}. Skill slips a little more each year from here.`}</p>
      </Section>
      <Record life={life} pro={pro} />
      <Seasons life={life} />
      <div className="exits"><button className="link danger" onClick={() => setQuit(true)}>Stop playing</button></div>
      {quit && <Sure title="Stop playing for good?" yes="Stop playing" text={`You can't come back from this one.${yearsLeftOn(pro) ? ` You walk away from ${money(sumOf(pro.deal!.pays.slice(pro.deal!.n)))} left on your contract.` : ''}`} onYes={() => act({ t: 'hangUp' })} onClose={() => setQuit(false)} />}
    </Page>
  )
}
function focusNote(id: string): string {
  const f = PROS.focus.list.find(x => x.id === id)!
  const parts = [f.skill && `Skill ${signed(f.skill)} at your best`, f.wear && `wear ${signed(f.wear)}`, f.hurt && `injuries ${Math.round((f.hurt - 1) * 100)}%`, f.chem && `chemistry ${signed(f.chem)}`, f.stress && `stress ${signed(f.stress)}`, f.happy && `happiness ${signed(f.happy)}`, f.fans && `fans ${signed(f.fans)}`].filter(Boolean) as string[]
  const text = parts.join(', ')
  return `${text[0].toUpperCase()}${text.slice(1)}.`
}
const KIND: Record<NonNullable<Pro['deal']>['kind'], string> = { rookie: 'Rookie contract', min: 'League minimum', market: 'Free agent deal', farm: 'Development deal', twoWay: 'Two-way deal', abroad: 'Overseas deal' }

function Contract({ life, pro }: { life: Life; pro: Pro }) {
  const deal = pro.deal
  const left = yearsLeftOn(pro)
  return (
    <Section title="Contract" aside={deal ? KIND[deal.kind] : 'None'}>
      {deal ? <>
        <Row label="This season" note={feeOf(pro) ? `Before taxes and ${money(payNow(pro) * feeOf(pro))} to your agent` : 'Before taxes'} value={money(payNow(pro))} />
        <Row label={left > 1 ? `${left} years left` : 'Last year of the deal'} note={left > 1 ? 'With this one' : 'Free agency comes after it'} value={money(sumOf(deal.pays.slice(deal.n)))} />
        {pro.at === 'team' && <Row label="Yours if they cut you" value={money(deal.safe)} />}
        {pro.ads > 0 && <Row label="Endorsements" note="Last year. Fans bring them" value={money(pro.ads)} />}
      </> : <p className="note">Teams call after the season. A roster spot takes a skill of {rulesOf(pro.league).bar}.</p>}
      {pro.at === 'team' && <Row label="What you would sign for today" note="A year, on the open market" value={money(proSkill(life) >= rulesOf(pro.league).bar ? worth(life) : 0)} />}
      <Pick label="Agent" value={pro.agent} onPick={id => act({ t: 'agent', id })} options={PROS.agents.map(a => ({ id: a.id as Pro['agent'], label: a.id === 'big' ? 'Big agency' : a.id === 'small' ? 'Small agent' : 'Nobody' }))} />
      <p className="note">{agentOf(pro.agent).detail}. {pro.agent === 'self' ? 'Offers come in 10% lower.' : `${+(rulesOf(pro.league).fee[pro.agent] * 100).toFixed(1)}% of your salary.${pro.agent === 'big' ? ' Offers come in 6% higher.' : ''}`}</p>
      {pro.at === 'team' && left >= 2 && <button className="ghost wide" disabled={pro.asked} onClick={() => act({ t: 'askTrade' })}>{pro.asked ? 'You asked for a trade' : 'Ask for a trade'}</button>}
    </Section>
  )
}
function Record({ life, pro }: { life: Life; pro: Pro }) {
  const need = PROS.hallPoints.need
  return (
    <Section title="So far">
      <Row label="Career earnings" note="Before taxes" value={money(pro.earned)} />
      {pro.pick && <Row label="Drafted" value={pickWords(pro.league, pro.pick).replace(', around', ',').replace('Top five, pick', 'Pick')} />}
      <Row label="Titles" value={pro.rings} />
      <Row label={`${rulesOf(pro.league).allstar} years`} value={pro.stars} />
      {pro.mvps > 0 && <Row label={rulesOf(pro.league).mvp} value={pro.mvps} />}
      <Row label="Hall of Fame" note={pro.hall === 'in' ? undefined : `${need} points gets you in. Starting, starring, awards and titles add up`} value={pro.hall === 'in' ? 'In' : pro.hall === 'out' ? 'Not voted in' : `${Math.round(pro.points)} of ${need}`} tone={pro.hall === 'in' ? 'good' : undefined} />
      {'pro_broke' in life.memory.flags && <Row label="Went broke" value={`At ${life.age - (life.turn - life.memory.flags.pro_broke)}`} tone="bad" />}
    </Section>
  )
}
function Retired({ life, pro }: { life: Life; pro: Pro }) {
  return (
    <Page title="Playing days">
      <div className="hero small">
        <small>{LEAGUE[pro.league]}, {sportPos(pro.sport, pro.pos).name.toLowerCase()}</small>
        <strong>{pro.seasons ? plural(pro.seasons, 'season') : 'Never on a roster'}</strong>
        <span className="muted">{pro.left !== null ? `You stopped at ${pro.left}.` : ''} {pro.earned ? `You made ${money(pro.earned)} playing.` : ''}</span>
      </div>
      <MoneyLink life={life} />
      <Record life={life} pro={pro} />
      <Seasons life={life} />
    </Page>
  )
}

/** What you do with it is on the same page as everybody else's. */
function MoneyLink({ life }: { life: Life }) {
  const cost = life.money.habit + life.money.kin
  return <nav className="menulist flat"><MenuRow icon={icons.bank} title="Your money" note={cost > 0 ? `The good life and family cost ${money(cost)} a year. How you live and who invests it are under Assets` : 'How you live and who invests it are under Assets'} onClick={() => open('assets')} /></nav>
}

/** The whole road, from a middle school tryout to a roster spot, with what is left to do. */
export function RoadScreen({ life }: { life: Life }) {
  const { league, standing, open: still } = roadStanding(life)
  const rules = rulesOf(league)
  const ready = canDraft(life)
  return (
    <Page title="Pro athlete">
      <div className="hero small">
        <small>{life.pronoun === 'she' ? 'The WNBA, and teams overseas' : 'The NFL or the NBA'}</small>
        <strong>{ready ? 'You can enter the draft' : still ? 'The road there' : 'That door has closed'}</strong>
        <span className="muted">{still ? 'Start early, Practice Harder every year and meet every bar, and you always reach a roster. Talent decides how far past that you go.' : 'It runs through a college team, and your college years are over.'}</span>
      </div>
      <Section title={`To play in the ${LEAGUE[league]}`}><Needs s={standing} /></Section>
      {ready ? <DraftBox life={life} /> : still && <button className="ghost wide" onClick={() => open('team')}>{life.sport.team ? 'Your team' : 'School teams'}</button>}
      <Section title="What it pays">
        <Row label="Least, first year" value={money(rules.min[0])} />
        <Row label={rules.rookie.bonus ? 'First pick, four years' : 'First pick, first year'} value={money(rules.rookie.picks[0][1])} />
        <Row label={rules.farm} value={money(rules.farmPay)} />
      </Section>
    </Page>
  )
}
/** Put your name in, with what it costs you spelled out first. */
export function DraftBox({ life }: { life: Life }) {
  const [sure, setSure] = useState(false)
  const { league, pick } = projection(life)
  const stock = skillOf(life, life.sport.team?.sport ?? life.sport.seasons.at(-1)?.sport ?? 'basketball')
  const s = draftStanding(life)
  const credits = life.edu.current?.credits ?? life.edu.credits
  const left = life.edu.current && yearsOfBall(life) > 0
  return (
    <Section title={`${LEAGUE[league]} draft`}>
      <Row label="Projected today" value={pickWords(league, pick)} />
      {s.status === 'ready' ? <button className="go wide" onClick={() => setSure(true)}>Enter the draft</button> : <Needs s={s} />}
      {pick === null && s.status === 'ready' && <p className="note">Teams still call undrafted players. {rulesOf(league).farm} takes a skill of {rulesOf(league).farmBar}, a roster spot {rulesOf(league).bar}, and you have {Math.round(stock)}.</p>}
      {left && s.status === 'ready' && <p className="note">Or stay, get better and go higher. You have {plural(yearsOfBall(life), 'season')} left to play here.</p>}
      {sure && <Sure title={`Enter the ${LEAGUE[league]} draft?`} yes="Put my name in" text={`${life.edu.current ? `You leave school with ${credits} credits, and you can finish later. ` : ''}Teams have you at: ${pickWords(league, pick).toLowerCase()}. There is no taking it back.`} onYes={() => act({ t: 'enterDraft' })} onClose={() => setSure(false)} />}
    </Section>
  )
}
