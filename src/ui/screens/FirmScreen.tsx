import { shortHanded, teamOf } from '../../engine/crew'
import { useState } from 'react'
import type { Action, Firm, Life } from '../../engine'
import { netOf } from '../../engine/books'
import { earnedFor, targetOf } from '../../engine/systems/equity'
import { helpSave, helpersFor } from '../../engine/world'
import { attention } from '../../engine/systems/firm'
import { WORLD, EQUITY, FIRMS, LADDERS, careerById } from '../../engine/data'
import { exposed } from '../../engine/forms'
import { formName, S as SEVERAL, awayFrom, allFirms, loanOf, pickFirm, tieOf, bossCost, bossOf, bossStanding, brandOf, crowded, firmOf, growPlan, habitCost, handStanding, joinStanding, kinIn, kinPay, kindOf, levelFor, mineOf, mostOpen, nextStage, openCost, openStanding, placesFor, placesWord, runWord, safePace, stageOf, takeOf, viewAs, valueOf, type FirmPay, salesOf } from '../../engine/firms'
import { doing, firstName, kidsOf } from '../../engine/systems/people'
import { inline } from '../../engine/util'
import { AmountSheet, Bar, Locked, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status, Toggle } from '../parts'
import { money, plural, short } from '../format'
import { iconOf, icons } from '../icons'
import { act as send, open } from '../store'
import { Face } from './PeopleScreen'
import { ChangeSheet, NowAfter, PutInSheet } from './PartnersScreen'

const buzz = (n: number) => (n >= 75 ? 'People love it' : n >= 58 ? 'Good' : n >= 42 ? 'Mixed' : n >= 25 ? 'Not great' : 'People warn each other')
const HOW = { slow: 'A slow year', steady: 'A steady year', big: 'A big year' }

/** Everything about the business you own on one page: what it makes, how it runs, and how to make it bigger. */
export function FirmScreen({ life: whole, id }: { life: Life; id?: string }) {
  const [sheet, setSheet] = useState<'grow' | 'draw' | `boss:${Firm['boss']}` | `kid:${string}` | 'put' | `staff:${Firm['staff']}` | `keep:${Firm['keep']}` | `habit:${string}` | null>(null)
  const life = pickFirm(whole, id)
  if (!life) return <NoFirm life={whole} title="My Business" />
  const f = firmOf(life)!
  const act = (a: Move) => send({ ...a, firm: f.id })
  const main = whole.career.job?.firm?.id === f.id
  const ties = tieOf(life, f)
  const def = careerById(f.careerId)
  const kind = kindOf(f.careerId)
  const job = life.career.job!
  const owed = loanOf(life)
  const loan = owed && owed.balance > 0 ? owed : null
  const stage = stageOf(f)
  const helpers = helpersFor(life, f)
  const up = nextStage(f)
  const most = Math.max(mostOpen(life, 'cash'), mostOpen(life, 'loan'))
  const easy = (['cash', 'loan'] as FirmPay[]).map(pay => openStanding(life, 1, pay))
  const best = easy.find(s => s.status === 'ready') ?? easy.sort((a, b) => b.needs.filter(n => n.ok).length / b.needs.length - a.needs.filter(n => n.ok).length / a.needs.length)[0]
  const kids = kidsOf(life).filter(p => p.age >= 18 && !p.kid?.firm?.owns && !p.kid?.retiredAt).sort((a, b) => b.age - a.age)
  const inside = kinIn(life)
  const next = def.levels[levelFor(def, f.places) + 1]
  const at = next ? placesFor(def, levelFor(def, f.places) + 1) : f.places < FIRMS.national ? FIRMS.national : null
  const boss = sheet?.startsWith('boss:') ? FIRMS.bosses.find(b => b.id === sheet.slice(5))! : null
  const kid = sheet?.startsWith('kid:') ? kids.find(p => p.id === sheet.slice(4)) : null
  const [what, picked] = sheet?.split(':') ?? []
  const habit = what === 'habit' ? FIRMS.habits.find(h => h.id === picked) : null
  const on = !!habit && !f.habits?.includes(habit.id)
  const row = what === 'staff' ? FIRMS.staff.find(x => x.id === picked) : what === 'keep' ? FIRMS.keep.find(x => x.id === picked) : null
  const change = habit ? { title: habit.label, note: habit.detail, action: { t: 'firmHabit', id: habit.id, on } as const, verb: on ? 'Start doing it' : 'Stop doing it' }
    : row ? { title: row.label, note: row.detail, action: { t: what === 'staff' ? 'firmStaff' : 'firmKeep', value: row.id } as Action, verb: 'Do it' } : null
  const firm = f.name.replace(/^[a-z]/, c => c.toUpperCase())
  return (
    <Page title="My Business">
      <div className="hero small">
        <small>{firm}{f.hot ? `. It caught on, ${plural(f.hot, 'year')} left` : ''}</small>
        <strong>{placesWord(f)}</strong>
        <span className="muted">{job.title}. {f.years ? `${plural(f.years, 'year')} open.` : 'Just opened.'}</span>
        <div className="meter wide"><span>Word of mouth</span><Bar value={f.rep} tone={f.rep < 42 ? 'low' : 'own'} /><b>{buzz(f.rep)}</b></div>
      </div>
      <Row label="You take home" note={f.last ? `A normal year. Last year: ${money(f.last.take)}` : 'A normal year, before taxes'} value={money(takeOf(f))} />
      {f.last && <Row label="Sales last year" note={HOW[f.last.how]} value={money(f.last.sales)} />}
      {mineOf(f) < 1 && <Row label="Your share" note={f.owners?.length ? `${f.owners.map(o => o.name).join(' and ')} ${f.owners.length === 1 ? 'owns' : 'own'} the rest` : 'Investors own the rest'} value={`${Math.round(mineOf(f) * 100)}%`} />}
      {f.pe && <Section title={`Owned with ${f.pe.by}`} aside={`${plural(Math.max(0, f.pe.due - life.turn), 'year')} until they sell`}>
        <Row label="The number to hit" note="What it should earn this year, before their debt" value={money(targetOf(life, f))} />
        <Row label="On pace for" note={f.pe.missed ? `Behind ${plural(f.pe.missed, 'year')} in a row. After ${EQUITY.after.miss + 1} they bring in somebody else` : 'Hit it and your part is worth more when they sell'} value={money(earnedFor(f))} tone={earnedFor(f) >= targetOf(life, f) ? 'good' : 'bad'} />
        <Row label="Debt they put on it" note="The business pays it down every year" value={money(f.pe.debt)} />
      </Section>}
      <nav className="menulist flat">
        <MenuRow icon={icons.book} title="The books" note="Where the money goes, and the three statements" onClick={() => open('books', f.id)} />
        <MenuRow icon={icons.gavel} title="What it would sell for" note={f.years < 3 ? 'It grows for the first three years' : loan ? `You owe ${money(loan.balance)} on it` : 'See the price and who would buy'} right={short(valueOf(f, life.career.perf))} onClick={() => open('sellfirm', f.id)} />
        <MenuRow icon={icons.people} title="My people" note={`${teamOf(f).toLocaleString('en-US')} on the payroll, from the head of it to the first job`} onClick={() => open('crew', f.id)} />
        <MenuRow icon={icons.scales} title={formName(f)} note={exposed(life, f) ? 'Trouble here can reach your savings' : 'Business type, taxes and insurance'} onClick={() => open('bizform', f.id)} />
        <MenuRow icon={icons.people} title="Partners" note={f.owners?.length ? f.owners.map(o => `${o.name}, ${pc(o.share)}`).join('. ') : mineOf(f) < 1 ? 'Investors own part of it' : 'You own all of it'} onClick={() => open('partners', f.id)} />
        {whole.holding && <MenuRow icon={icons.bank} title={whole.holding.name} note="Everything you own together, and money between them" onClick={() => open('holding')} />}
        <Locked life={life} id="holding" icon={icons.bank} />
      </nav>

      <Section title="Grow">
        <nav className="menulist flat">
          <MenuRow icon={icons.plus} title={kind.verb} note={<>{most > 1 ? `You could pay for ${most.toLocaleString('en-US')}. ` : ''}<Status s={best} word={best.status === 'ready' ? `Up to ${safePace(f)} a year is steady` : undefined} /></>} right={short(openCost(f, 1))} onClick={() => setSheet('grow')} />
          {main && <MenuRow icon={icons.career} title="How hard you work" note={`How it runs: ${runWord(life.career.perf).toLowerCase()}`} onClick={() => open('work')} />}
        </nav>
        <p className="note">{next ? `At ${at} ${kind.places} you become ${/^[aeiou]/i.test(next.title) ? 'an' : 'a'} ${inline(next.title)}.` : at ? `At ${at} ${kind.places} the whole country knows your title.` : 'Your title is as big as it gets.'}{crowded(f) ? ` New ${kind.places} are starting to take customers from your old ones, so each one adds a little less.` : ' There is no top.'}</p>
      </Section>

      {(whole.firms.length > 0 || !main) && <Section title="Your time" aside={main ? 'Most of your week' : awayFrom(life) ? 'While you do something else' : 'A few hours a week'}>
        <div className="meter wide"><span>How it runs</span><Bar value={life.career.perf} tone={life.career.perf < 38 ? 'low' : 'own'} /><b>{runWord(life.career.perf)}</b></div>
        <p className="note">{spread(life, f)}</p>
        {!main && !awayFrom(life) && <button className="ghost gapup" onClick={() => send({ t: 'firmMain', firm: f.id })}>Give this one most of your week</button>}
      </Section>}
      {whole.firms.length > 0 && <Section title="With your other businesses" aside={ties.from.length ? `${pc(ties.customers + ties.costs)} more profit` : 'No help'}>
        {ties.from.length ? ties.from.map((t, i) => <Row key={i} label={t.name.replace(/^[a-z]/, c => c.toUpperCase())} note={t.line} value="" />) : <p className="note">Nothing else you own sells to the same people or shares a cost with this one.</p>}
      </Section>}

      <Section title="People who help" aside={helpers.length ? undefined : 'Nobody yet'}>
        {helpers.length ? helpers.map(h => <Row key={h.id} label={WORLD.help.find(x => x.id === h.id)!.label} note={h.line} value={helpSave(h.id, salesOf(f)) ? `Saves ${money(helpSave(h.id, salesOf(f)))}` : ''} tone="good" />) : <p className="note">A friend, a relative or somebody from an old job can help with the books, the leases, a loan, a location or customers. So can work you did before.</p>}
      </Section>

      <Section title="Your name" aside={stage.name}>
        <div className="meter wide"><span>How far it goes</span><Bar value={up ? brandOf(f) - stage.from : 1} max={up ? up.from - stage.from : 1} tone="own" /><b>{up ? up.name : 'Everywhere'}</b></div>
        <p className="note">{stage.line} {perks(stage)}{up ? ` ${up.name}: ${brandOf(f) < up.from ? 'keep people happy and it comes with the years' : `you need ${up.places} ${kind.places}`}.` : ''}</p>
        {FIRMS.habits.map(h => <Toggle key={h.id} label={h.label} note={`${h.detail} About ${money(Math.round(habitCost(f, [h]) / 100) * 100)} a year`} on={!!f.habits?.includes(h.id)} onSet={() => setSheet(`habit:${h.id}`)} />)}
      </Section>

      <Section title="Your people">
        <Pick label="How you staff it" value={f.staff} onPick={value => value !== f.staff && setSheet(`staff:${value as Firm['staff']}`)} options={FIRMS.staff.map(s => ({ id: s.id, label: s.label, detail: s.detail }))} />
      </Section>
      <Section title="Who runs it" aside={bossOf(f).id === 'you' ? undefined : `${money(Math.round(bossCost(f) / 1000) * 1000)} a year`}>
        <div className="seg" role="radiogroup" aria-label="Who runs it">
          {FIRMS.bosses.map(b => <button key={b.id} role="radio" aria-checked={b.id === f.boss} onClick={() => b.id !== f.boss && setSheet(`boss:${b.id}`)}>{b.id === 'you' ? 'You' : b.id === 'manager' ? 'A manager' : 'Head office'}</button>)}
        </div>
        <p className="note">{bossOf(f).detail}</p>
      </Section>
      <Section title="Profits" aside={f.fund > 0 ? `${money(f.fund)} saved` : undefined}>
        <Pick label="Where the profit goes" value={f.keep} onPick={value => value !== f.keep && setSheet(`keep:${value as Firm['keep']}`)} options={FIRMS.keep.map(k => ({ id: k.id, label: k.label, detail: k.detail }))} />
      </Section>

      <button className="ghost gapup" onClick={() => setSheet('put')}>Put your own money in</button>
      <button className="ghost gapup" disabled={f.fund <= 0} onClick={() => setSheet('draw')}>{f.fund > 0 ? 'Take money out' : 'Take money out, once it has some saved'}</button>

      <Section title="Family">
        {kids.length > 0 && <div className="list people">{kids.map(p => {
          const here = inside.includes(p)
          const s = here ? handStanding(life, p) : joinStanding(life, p)
          return <button key={p.id} onClick={() => setSheet(`kid:${p.id}`)}><Face p={p} /><span>{p.name}<small>{here ? `Works here, ${plural(life.turn - p.kid!.firm!.since, 'year')}` : doing(p)}</small></span><b><small><Status s={s} word={s.status !== 'ready' ? undefined : here ? 'Ready to take over' : 'Would come'} /></small></b>{icons.next}</button>
        })}</div>}
        <p className="note">{inside.length ? `If you die first, ${firstName(inside[0])} keeps the business and the rest of the family splits everything else.` : kids.length ? 'Bring one of them in, and one day the business can be theirs.' : 'Once you have a grown child, they can work here and take it over one day.'}</p>
      </Section>

      <div className="exits"><button className="link" onClick={() => open('sellfirm', f.id)}>Sell the business</button></div>

      {sheet === 'grow' && <GrowSheet whole={whole} life={life} act={act} onClose={() => setSheet(null)} />}
      {sheet === 'draw' && <AmountSheet title="Take money out" max={f.fund} verb="Take" note={() => 'The business already paid tax on it, so all of it is yours. Money left inside gets the business through a bad year.'} onDone={amount => act({ t: 'firmDraw', amount })} onClose={() => setSheet(null)} />}
      {sheet === 'put' && <PutInSheet life={whole} id={f.id} onClose={() => setSheet(null)} />}
      {change && <ChangeSheet life={whole} id={f.id} {...change} onClose={() => setSheet(null)} />}
      {boss && <BossSheet whole={whole} life={life} act={act} id={boss.id} onClose={() => setSheet(null)} />}
      {kid && (inside.includes(kid) ? (
        <Sheet title={`Hand it to ${firstName(kid)}`} onClose={() => setSheet(null)} foot={<button className="go" disabled={handStanding(life, kid).status !== 'ready'} onClick={() => { act({ t: 'handOver', who: kid.id }); setSheet(null) }}>{handStanding(life, kid).status === 'ready' ? `Hand over ${firm}` : 'Not ready yet'}</button>}>
          <p className="note">{firstName(kid)} gets all of it{loan ? ', and the loan with it' : ''}{f.fund > 0 ? `, and the ${money(f.fund)} saved inside. Take that out first if you want it` : ''}. You get {Math.round(FIRMS.kin.cut * 100)}% of what it makes every year, about {money(Math.round(takeOf(f) * FIRMS.kin.cut / 1000) * 1000)} in a normal one.{life.age >= FIRMS.kin.retire ? ' This is also the day you retire.' : whole.firms.length || !main ? '' : ' You would need something else to do.'} There is no taking it back.</p>
          <Needs s={handStanding(life, kid)} />
        </Sheet>
      ) : (
        <Sheet title={`Bring ${firstName(kid)} in`} onClose={() => setSheet(null)} foot={<button className="go" disabled={joinStanding(life, kid).status !== 'ready'} onClick={() => { act({ t: 'bringIn', who: kid.id }); setSheet(null) }}>{joinStanding(life, kid).status === 'ready' ? `Hire ${firstName(kid)}` : 'Not ready yet'}</button>}>
          <Row label="Their pay" note="A year. It is already in what you spend on people" value={money(kinPay(f))} />
          <Needs s={joinStanding(life, kid)} />
          <p className="note">After {FIRMS.kin.years} years here, you can hand it over from age {FIRMS.kin.age}.</p>
        </Sheet>
      ))}
    </Page>
  )
}

const pc = (n: number) => `${Math.round(n * 100)}%`
/** What a name is worth, in one line. */
const perks = (s: ReturnType<typeof stageOf>) => (s.customers ? `It brings ${pc(s.customers)} more customers, takes ${pc(s.cost)} off a new place, and loans need ${pc(s.down)} down.` : '')
const RISK = { Steady: 'good', 'A stretch': undefined, Risky: 'bad', Reckless: 'bad' } as const

/** Opening more: how many, how you pay, and what it costs, who you need and what could go wrong before you say yes. */
function GrowSheet({ whole, life, act, onClose }: { whole: Life; life: Life; act: (a: Move) => unknown; onClose: () => void }) {
  const f = firmOf(life)!
  const kind = kindOf(f.careerId)
  const [pay, setPay] = useState<FirmPay>(() => (openStanding(life, 1, 'cash').status === 'ready' ? 'cash' : 'loan'))
  const [n, setN] = useState(1)
  const most = Math.max(1, mostOpen(life, pay))
  const s = openStanding(life, n, pay)
  const p = growPlan(life, n, pay)
  const ok = s.status === 'ready'
  const counts = [...new Set([1, p.safe, Math.round(most / 2), most])].filter(x => x >= 1 && x <= most).sort((a, b) => a - b)
  const set = (x: number) => setN(Math.max(1, Math.min(9999, x)))
  return (
    <Sheet title={kind.verb} onClose={onClose} foot={<button className="go" disabled={!ok} onClick={() => { act({ t: 'grow', n, pay }); onClose() }}>{ok ? `Open ${n === 1 ? 'it' : `all ${n.toLocaleString('en-US')}`} for ${money(p.yours)}` : 'Not ready yet'}</button>}>
      <div className="stepper wide"><span>How many<small>You can pay for {ok || mostOpen(life, pay) ? most.toLocaleString('en-US') : 'none'} today</small></span><button aria-label="One less" disabled={n <= 1} onClick={() => set(n - 1)}>−</button><b>{n}</b><button aria-label="One more" onClick={() => set(n + 1)}>+</button></div>
      {counts.length > 1 && <div className="chips">{counts.map(x => <button key={x} aria-pressed={n === x} onClick={() => setN(x)}>{x.toLocaleString('en-US')}{x === most ? ', the most' : x === p.safe ? ', steady' : ''}</button>)}</div>}
      <Pick label="How you pay" value={pay} onPick={v => { setPay(v); setN(Math.min(n, Math.max(1, mostOpen(life, v)))) }} options={[{ id: 'cash', label: 'Pay in full' }, { id: 'loan', label: `${pc(stageOf(f).down)} down` }]} />
      <Row label="What it costs" note={`${money(openCost(f, 1))} each${p.yours < p.cost ? `. Your investors pay ${money(p.cost - p.yours)} of it` : ''}`} value={money(p.cost)} />
      <Row label={pay === 'cash' ? 'You pay' : 'You pay now'} note={f.fund > 0 ? p.down <= f.fund ? 'All of it from what the business saved' : `${money(f.fund)} from the business, ${money(p.down - f.fund)} from your cash` : `You have ${money(life.money.cash)}`} value={money(p.down)} />
      {p.loan > 0 && <Row label="Business loan" note={`${money(Math.round(p.yearly / 100) * 100)} a year more in payments, for 10 years`} value={money(p.loan)} />}
      <Row label="People to hire" note={p.boss ? `And ${inline(p.boss.name)}, because ${f.places + n} is too many for ${bossOf(f).id === 'you' ? 'you' : inline(bossOf(f).name)}` : undefined} value={p.people.toLocaleString('en-US')} />
      {shortHanded(life, f, n) > 0 && <Row label="Ready to run one" note="The others would open with a stranger in charge, and people notice" value={`${n - shortHanded(life, f, n)} of ${n}`} tone="bad" />}
      <Row label="The risk" note={p.lose ? `${pc(p.odds)} chance that ${p.lose[0] === p.lose[1] ? p.lose[0] : `${p.lose[0]} to ${p.lose[1]}`} of them close, at ${money(p.bill)} each, and the reviews get worse` : `You can look after up to ${p.safe} new ${p.safe === 1 ? kind.place : kind.places} a year`} value={p.word} tone={RISK[p.word]} />
      {ok && <NowAfter life={whole} id={f.id} action={{ t: 'grow', n, pay, firm: f.id }} />}
      {p.fill < 1 && <p className="note">New ones make about {pc(p.fill)} of that in their first year.</p>}
      <Needs s={s} />
      {p.lose && <p className="note">Better word of mouth raises how many you can look after. So does a bigger name.</p>}
    </Sheet>
  )
}
function BossSheet({ whole, life, act, id, onClose }: { whole: Life; life: Life; act: (a: Move) => unknown; id: Firm['boss']; onClose: () => void }) {
  const f = firmOf(life)!
  const b = FIRMS.bosses.find(x => x.id === id)!
  const s = bossStanding(life, id)
  const then = { ...f, boss: id }
  return (
    <Sheet title={b.name} onClose={onClose} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act({ t: 'firmBoss', value: id }); onClose() }}>{s.status !== 'ready' ? 'Not yet' : id === 'you' ? 'Run it yourself' : id === 'manager' ? 'Hire one' : 'Set it up'}</button>}>
      <p className="note">{b.detail}</p>
      {id !== 'you' && <Row label="What it costs" note={`${Math.round(b.share * 100)}% of the profit, and at least ${money(b.least)}`} value={`${money(Math.round(bossCost(then) / 1000) * 1000)} a year`} />}
      <NowAfter life={whole} id={f.id} action={{ t: 'firmBoss', value: id, firm: f.id }} />
      {s.needs.length > 0 && <Needs s={s} />}
    </Sheet>
  )
}
/** Who runs it, and what your other duties do to it. */
function spread(life: Life, f: Firm) {
  const others = life.firms.filter(o => o.job.firm!.boss === 'you').length
  if (f.boss !== 'you') return `${SEVERAL.words[f.boss]}. It settles around "${runWord(SEVERAL[f.boss]).toLowerCase()}" without you.`
  return others ? `You also run ${others === 1 ? 'one other' : `${others} others`} yourself, and there are only so many hours. All of them run worse until somebody else runs some.` : 'You run this one yourself, and nothing else you own needs you every day.'
}
type Move = Extract<Action, { t: 'grow' | 'firmBoss' | 'firmStaff' | 'firmKeep' | 'firmDraw' | 'firmHabit' | 'bringIn' | 'handOver' }>
/** A page for a business that is gone still leads somewhere. */
export function NoFirm({ life, title }: { life: Life; title: string }) {
  const rest = allFirms(life)
  return <Page title={title}><p className="note pad">{rest.length ? 'You do not own that one anymore.' : 'You do not own a business right now.'}</p>{rest.length ? <FirmRows life={life} /> : <nav className="menulist"><MenuRow icon={icons.box} title="Start a Business" onClick={() => open('business')} /></nav>}</Page>
}
/** Every business you own, one row each: the name, what it made last year, and a flag when it needs you. */
export const FirmRows = ({ life }: { life: Life }) => <nav className="menulist">{firmRows(life)}</nav>
export const firmRows = (life: Life, sub = false) => allFirms(life).map(({ job }) => {
  const f = job.firm!
  const flag = attention(viewAs(life, f.id))
  return <MenuRow key={f.id} sub={sub} icon={sub ? undefined : iconOf(LADDERS[f.careerId].icon)} title={f.name.replace(/^[a-z]/, c => c.toUpperCase())} note={f.last ? `${madeWord(f)} last year` : `${placesWord(f)}. Opened this year`} tag={flag ? SEVERAL.flags[flag] : undefined} onClick={() => open('firm', f.id)} />
})
/** Last year's profit, as the books have it. */
export const madeWord = (f: Firm) => { const b = f.books?.at(-1); const n = b ? netOf(b) : f.last!.take; return n < 0 ? `Lost ${money(-n)}` : `${money(n)} profit` }
