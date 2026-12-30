import { useState } from 'react'
import type { Firm, Life } from '../../engine'
import { FIRMS, careerById } from '../../engine/data'
import { FIRM_LOAN, bossCost, bossOf, bossStanding, downOf, firmLoanCost, firmOf, handStanding, joinStanding, kinIn, kinPay, kindOf, levelFor, openCost, openStanding, paceLeft, placesFor, placesWord, settleLeft, takeOf, teamOf, type FirmPay } from '../../engine/firms'
import { reviewWord } from '../../engine/systems/career'
import { doing, firstName, kidsOf } from '../../engine/systems/people'
import { firmValue, inline } from '../../engine/util'
import { AmountSheet, Bar, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status, Sure } from '../parts'
import { money, plural, short } from '../format'
import { icons } from '../icons'
import { act, open } from '../store'
import { Face } from './PeopleScreen'

const buzz = (n: number) => (n >= 75 ? 'People love it' : n >= 58 ? 'Good' : n >= 42 ? 'Mixed' : n >= 25 ? 'Not great' : 'People warn each other')
const HOW = { slow: 'A slow year', steady: 'A steady year', big: 'A big year' }

/** Everything about the business you own on one page: what it makes, how it runs, and how to make it bigger. */
export function FirmScreen({ life }: { life: Life }) {
  const [sheet, setSheet] = useState<'grow' | 'sell' | 'draw' | `boss:${Firm['boss']}` | `kid:${string}` | null>(null)
  const f = firmOf(life)
  if (!f) return <Page title="My Business"><p className="note pad">You do not own a business right now.</p><nav className="menulist"><MenuRow icon={icons.box} title="Start a Business" onClick={() => open('business')} /></nav></Page>
  const def = careerById(f.careerId)
  const kind = kindOf(f.careerId)
  const job = life.career.job!
  const loan = life.money.loans.find(l => l.name === FIRM_LOAN && l.balance > 0)
  const wait = settleLeft(life)
  const most = paceLeft(life)
  const easy = (['cash', 'loan'] as FirmPay[]).map(pay => openStanding(life, 1, pay))
  const best = easy.find(s => s.status === 'ready') ?? easy.sort((a, b) => b.needs.filter(n => n.ok).length / b.needs.length - a.needs.filter(n => n.ok).length / a.needs.length)[0]
  const kids = kidsOf(life).filter(p => p.age >= 18 && !p.kid?.firm?.owns && !p.kid?.retiredAt).sort((a, b) => b.age - a.age)
  const inside = kinIn(life)
  const next = def.levels[levelFor(def, f.places) + 1]
  const at = next ? placesFor(def, levelFor(def, f.places) + 1) : f.places < FIRMS.national ? FIRMS.national : null
  const boss = sheet?.startsWith('boss:') ? FIRMS.bosses.find(b => b.id === sheet.slice(5))! : null
  const kid = sheet?.startsWith('kid:') ? kids.find(p => p.id === sheet.slice(4)) : null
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
      <Row label="People on the payroll" value={teamOf(f).toLocaleString('en-US')} />
      <Row label="What it would sell for" note={f.years < 3 ? 'New ones are hard to sell. It grows for the first three years' : loan ? `You owe ${money(loan.balance)} on it` : 'Before taxes and fees'} value={money(firmValue(life))} />

      <Section title="Grow">
        <nav className="menulist flat">
          <MenuRow icon={icons.plus} title={kind.verb} note={wait ? `The newest one needs ${wait === 1 ? 'another year' : `${wait} more years`} to settle in` : !most ? 'You opened all you can this year' : <>{most > 1 ? `Up to ${most} this year. ` : ''}<Status s={best} word={best.status === 'ready' ? 'You are ready' : undefined} /></>} right={short(kind.cost)} onClick={() => setSheet('grow')} />
          <MenuRow icon={icons.career} title="How hard you work" note={`Performance: ${reviewWord(life.career.perf).toLowerCase()}`} onClick={() => open('work')} />
        </nav>
        <p className="note">{next ? `At ${at} ${kind.places} you become ${/^[aeiou]/i.test(next.title) ? 'an' : 'a'} ${inline(next.title)}.` : at ? `At ${at} ${kind.places} the whole country knows the name.` : 'The whole country knows the name.'} There is no top.</p>
      </Section>

      <Section title="Your people">
        <Pick label="How you staff it" value={f.staff} onPick={value => act({ t: 'firmStaff', value })} options={FIRMS.staff.map(s => ({ id: s.id, label: s.label, detail: s.detail }))} />
      </Section>
      <Section title="Who runs it" aside={bossOf(f).id === 'you' ? undefined : `${money(Math.round(bossCost(f) / 1000) * 1000)} a year`}>
        <div className="seg" role="radiogroup" aria-label="Who runs it">
          {FIRMS.bosses.map(b => <button key={b.id} role="radio" aria-checked={b.id === f.boss} onClick={() => b.id !== f.boss && setSheet(`boss:${b.id}`)}>{b.id === 'you' ? 'You' : b.id === 'manager' ? 'A manager' : 'Head office'}</button>)}
        </div>
        <p className="note">{bossOf(f).detail}</p>
      </Section>
      <Section title="Profits" aside={f.fund > 0 ? `${money(f.fund)} saved` : undefined}>
        <Pick label="Where the profit goes" value={f.keep} onPick={value => act({ t: 'firmKeep', value })} options={FIRMS.keep.map(k => ({ id: k.id, label: k.label, detail: k.detail }))} />
      </Section>

      {f.fund > 0 && <button className="ghost gapup" onClick={() => setSheet('draw')}>Take money out</button>}

      <Section title="Family">
        {kids.length > 0 && <div className="list people">{kids.map(p => {
          const here = inside.includes(p)
          const s = here ? handStanding(life, p) : joinStanding(life, p)
          return <button key={p.id} onClick={() => setSheet(`kid:${p.id}`)}><Face p={p} /><span>{p.name}<small>{here ? `Works here, ${plural(life.turn - p.kid!.firm!.since, 'year')}` : doing(p)}</small></span><b><small><Status s={s} word={s.status !== 'ready' ? undefined : here ? 'Ready to take over' : 'Would come'} /></small></b>{icons.next}</button>
        })}</div>}
        <p className="note">{inside.length ? `If you die first, ${firstName(inside[0])} keeps the business and the rest of the family splits everything else.` : kids.length ? 'Bring one of them in, and one day the business can be theirs.' : 'Once you have a grown child, they can work here and take it over one day.'}</p>
      </Section>

      <div className="exits"><button className="link danger" onClick={() => setSheet('sell')}>Sell the business</button></div>

      {sheet === 'grow' && <GrowSheet life={life} onClose={() => setSheet(null)} />}
      {sheet === 'draw' && <AmountSheet title="Take money out" max={f.fund} verb="Take" note={n => `Taxes take ${money(Math.round(n * FIRMS.draw.tax))}, so ${money(n - Math.round(n * FIRMS.draw.tax))} reaches you. Savings in the business also get it through a bad year.`} onDone={amount => act({ t: 'firmDraw', amount })} onClose={() => setSheet(null)} />}
      {boss && <BossSheet life={life} id={boss.id} onClose={() => setSheet(null)} />}
      {kid && (inside.includes(kid) ? (
        <Sheet title={`Hand it to ${firstName(kid)}`} onClose={() => setSheet(null)} foot={<button className="go" disabled={handStanding(life, kid).status !== 'ready'} onClick={() => { act({ t: 'handOver', who: kid.id }); setSheet(null) }}>{handStanding(life, kid).status === 'ready' ? `Hand over ${firm}` : 'Not ready yet'}</button>}>
          <p className="note">{firstName(kid)} gets all of it{loan ? ', and the loan with it' : ''}{f.fund > 0 ? `, and the ${money(f.fund)} saved inside. Take that out first if you want it` : ''}. You get {Math.round(FIRMS.kin.cut * 100)}% of what it makes every year, about {money(Math.round(takeOf(f) * FIRMS.kin.cut / 1000) * 1000)} in a normal one.{life.age >= FIRMS.kin.retire ? ' This is also the day you retire.' : ' You would need something else to do.'} There is no taking it back.</p>
          <Needs s={handStanding(life, kid)} />
        </Sheet>
      ) : (
        <Sheet title={`Bring ${firstName(kid)} in`} onClose={() => setSheet(null)} foot={<button className="go" disabled={joinStanding(life, kid).status !== 'ready'} onClick={() => { act({ t: 'bringIn', who: kid.id }); setSheet(null) }}>{joinStanding(life, kid).status === 'ready' ? `Hire ${firstName(kid)}` : 'Not ready yet'}</button>}>
          <Row label="Their pay" note="A year. It is already in what you spend on people" value={money(kinPay(f))} />
          <Needs s={joinStanding(life, kid)} />
          <p className="note">After {FIRMS.kin.years} years here, you can hand it over from age {FIRMS.kin.age}.</p>
        </Sheet>
      ))}
      {sheet === 'sell' && <Sure strip="green" title={`Sell ${firm}?`} yes="Sell it" text={firmValue(life) > 0 ? `It would sell for about ${money(firmValue(life))} before taxes and fees. ${loan ? `The ${money(loan.balance)} loan gets paid off first. ` : ''}After that you need something else to do.` : 'It is too new for anyone to buy, so you would be closing it. After that you need something else to do.'} onYes={() => act({ t: 'quitJob' })} onClose={() => setSheet(null)} />}
    </Page>
  )
}

/** Opening more: how many, how you pay, and exactly what it asks for. */
function GrowSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const f = firmOf(life)!
  const kind = kindOf(f.careerId)
  const most = paceLeft(life)
  const [n, setN] = useState(1)
  const [pay, setPay] = useState<FirmPay>(() => (openStanding(life, 1, 'cash').status === 'ready' ? 'cash' : 'loan'))
  const s = openStanding(life, n, pay)
  const down = downOf(f, n, pay)
  const owed = openCost(f, n) - down
  const now = life.money.loans.find(l => l.name === FIRM_LOAN)
  const wait = settleLeft(life)
  const counts = [...new Set([1, 2, 3, Math.round(most / 2), most])].filter(x => x >= 1 && x <= most).sort((a, b) => a - b)
  const ok = s.status === 'ready' && !wait && most > 0
  return (
    <Sheet title={kind.verb} onClose={onClose} foot={<button className="go" disabled={!ok} onClick={() => { act({ t: 'grow', n, pay }); onClose() }}>{wait ? `Not for ${wait === 1 ? 'another year' : `${wait} more years`}` : !most ? 'That is all for this year' : ok ? `Open ${n === 1 ? 'it' : `all ${n}`} for ${money(openCost(f, n))}` : 'Not ready yet'}</button>}>
      {counts.length > 1 && <div className="chips">{counts.map(x => <button key={x} aria-pressed={n === x} className={n === x ? 'on' : ''} onClick={() => setN(x)}>{x} more</button>)}</div>}
      <Pick label="How you pay" value={pay} onPick={setPay} options={[{ id: 'cash', label: 'Pay in full' }, { id: 'loan', label: `${Math.round(FIRMS.open.down * 100)}% down` }]} />
      <Row label={pay === 'cash' ? 'You pay' : 'You pay now'} note={f.fund > 0 ? `${money(Math.min(f.fund, down))} from the business, ${money(Math.max(0, down - f.fund))} from your cash` : `You have ${money(life.money.cash)}`} value={money(down)} />
      {owed > 0 && <Row label="Business loan" note={`${money(Math.round(firmLoanCost((now?.balance ?? 0) + owed) / 100) * 100)} a year for 10 years${now && now.balance > 0 ? ', with what you owe now' : ''}`} value={money(owed)} />}
      <Row label="A normal year for you" note={`Now ${money(takeOf(f))}`} value={money(takeOf({ ...f, places: f.places + n }))} tone="good" />
      <Needs s={s} />
      <p className="note">New places cost you some word of mouth while they find their feet. Opening a lot at once is how big ones fall over.</p>
    </Sheet>
  )
}
function BossSheet({ life, id, onClose }: { life: Life; id: Firm['boss']; onClose: () => void }) {
  const f = firmOf(life)!
  const b = FIRMS.bosses.find(x => x.id === id)!
  const s = bossStanding(life, id)
  const then = { ...f, boss: id }
  return (
    <Sheet title={b.name} onClose={onClose} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act({ t: 'firmBoss', value: id }); onClose() }}>{s.status !== 'ready' ? 'Not yet' : id === 'you' ? 'Run it yourself' : id === 'manager' ? 'Hire one' : 'Set it up'}</button>}>
      <p className="note">{b.detail}</p>
      {id !== 'you' && <Row label="What it costs" note={`${Math.round(b.share * 100)}% of the profit, and at least ${money(b.least)}`} value={`${money(Math.round(bossCost(then) / 1000) * 1000)} a year`} />}
      <Row label="A normal year for you" note={`Now ${money(takeOf(f))}`} value={money(takeOf(then))} />
      {b.hours !== bossOf(f).hours && <Row label="Your week" value={`${Math.abs(b.hours - bossOf(f).hours)} hours ${b.hours < bossOf(f).hours ? 'back' : 'more'}`} tone={b.hours < bossOf(f).hours ? 'good' : 'bad'} />}
      {s.needs.length > 0 && <Needs s={s} />}
    </Sheet>
  )
}
/** One line for the rows that lead here. */
export const firmLine = (life: Life) => { const f = firmOf(life)!; return `${f.name.replace(/^[a-z]/, c => c.toUpperCase())}, ${placesWord(f)}` }
