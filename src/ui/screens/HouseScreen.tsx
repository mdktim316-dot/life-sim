import { useState } from 'react'
import { hoodOf, schoolWord } from '../../engine/systems/hoods'
import { ownedSpot, safetyWord } from '../../engine/systems/rentals'
import type { Home, HomeUse, Life } from '../../engine'
import { HOMES, HOODS, cityById, homeType } from '../../engine/data'
import { costsOf, gainOf, homeIssue, loanOf, refiQuote, renovationBlock, renovationCost, renovationsLater, renovationsFor, saleOf, yearlyRent } from '../../engine/systems/homes'
import { HomePic } from '../HomeArt'
import { Bar, LockItem, Page, Pick, Row, Section, Sheet, Slide, Sure } from '../parts'
import { AgeChart } from '../NetWorthChart'
import { money, pct, plural, short } from '../format'
import { act, back } from '../store'
import { beds, homeAge, homeShape } from './AgentScreen'

export const useWord = (h: Home) => (h.use === 'live' ? 'You live here' : h.use === 'rent' ? 'Rented out' : 'Second home')

export function HousePage({ life, id }: { life: Life; id?: string }) {
  const home = life.homes.find(h => h.id === id)
  return <Page title={home ? useWord(home) : 'Gone'}>{home ? <Owned life={life} home={home} /> : <p className="note pad">You don't have this one anymore.</p>}</Page>
}

function Owned({ life, home }: { life: Life; home: Home }) {
  const [asking, setAsking] = useState<'sell' | 'give' | 'refi' | null>(null)
  const type = homeType(home.typeId)
  const loan = loanOf(life, home)
  const c = costsOf(life, home)
  const rent = yearlyRent(home)
  const here = home.city === life.city
  const heirs = life.people.filter(p => p.alive && p.age >= 18)
  const total = c.total + (loan ? loan.payment * 12 : 0)
  const { gain, years, yearly } = gainOf(life, home)
  const values = home.values ?? []
  const slumps = new Set(life.world.past.filter(p => p.phase === 'recession').map(p => p.age))
  // Only a year on year step gets a percent. An older save can have a gap
  const change = (i: number) => {
    if (!i || values[i][0] - values[i - 1][0] !== 1 || !values[i - 1][1]) return ''
    const by = values[i][1] / values[i - 1][1] - 1
    return `${by < 0 ? '-' : '+'}${pct(Math.abs(by), 1)}`
  }
  return (
    <>
      <div className="hero small showcase">
        <HomePic h={home} title={home.name} />
        <strong>{home.name}</strong>
        <span className="muted">{beds(home.beds)}, {home.baths} bath, {home.size.toLocaleString('en-US')} sq ft in {cityById(home.city).name}. {homeAge(home.age)}{life.age > home.boughtAge ? `, ${plural(life.age - home.boughtAge, 'year')} yours` : ''}.</span>
      </div>
      {home.issue && <Section title={homeIssue(home.issue).name}>
        <p className="warn">{homeIssue(home.issue).line} It gets worse every year you leave it.</p>
        <button className="ghost gapup" disabled={life.money.cash < home.issueCost} onClick={() => act({ t: 'fixHome', homeId: home.id })}>Fix it, {money(home.issueCost)}</button>
      </Section>}
      <Section title="This home">
        <Row label="You paid" note={home.put ? `And put ${money(home.put)} into it since` : undefined} value={money(home.paid)} />
        <Row label="Worth now" value={money(home.value)} />
        {years > 0 && home.paid > 0 && <>
          <Row label={gain < 0 ? 'Total loss' : 'Total gain'} note={home.put ? 'After what you paid and put in' : undefined} value={money(Math.abs(gain))} tone={gain < 0 ? 'bad' : 'good'} />
          <Row label="Average per year" note={`Over ${plural(years, 'year')}`} value={`${yearly < 0 ? '-' : '+'}${pct(Math.abs(yearly), 1)}`} tone={yearly < 0 ? 'bad' : 'good'} />
        </>}
        {values.length > 1 && <AgeChart data={values.map(([age, value]) => ({ age, value, slump: slumps.has(age) }))} zero={false} h={132} label="What this home was worth" foot="What it was worth each year." show={short}
          head={['Age', 'Worth', 'Year']} row={i => [String(values[i][0]), money(values[i][1]), change(i)]}
          tip={i => <><b>{money(values[i][1])}</b><span>Age {values[i][0]}{slumps.has(values[i][0]) ? ', recession' : ''}</span>{i > 0 && <span>{change(i)}</span>}</>} />}
        {loan ? <Row label="Mortgage" note={`${pct(loan.rate, 2)}, ${money(loan.payment)} a month, ${plural(Math.ceil(loan.monthsLeft / 12), 'year')} left`} value={money(loan.balance)} tone={loan.balance > home.value ? 'bad' : undefined} /> : <Row label="Mortgage" value="None. It is yours" tone="good" />}
        {loan && <Row label="Your share of it" value={money(Math.max(0, home.value - loan.balance))} />}
        <div className="meter wide"><span>Condition</span><Bar value={home.condition} tone={home.condition < 45 ? 'low' : 'own'} /><b>{homeShape(home.condition)}</b></div>
        <Row label="Neighborhood" note={`${safetyWord(ownedSpot(life, home).safety)}, ${schoolWord(hoodOf(home.city, home.hood)?.schools ?? HOODS.outside.schools).toLowerCase()} schools`} value={home.hood} />
        <Row label="Room for cars" note={`${plural(home.garage, 'garage space')}${type.drive ? ` and ${type.drive} in the driveway` : ''}`} value={home.garage + type.drive} />
        <Row label="Cost to own" note={`Tax ${money(c.tax)}, insurance ${money(c.insurance)}${c.hoa ? `, dues ${money(c.hoa)}` : ''}, upkeep ${money(c.upkeep)}${c.pmi ? `, mortgage insurance ${money(c.pmi)}` : ''}${loan ? ', plus the mortgage' : ''}`} value={`${money(total)} a year`} />
        {home.use === 'rent' && <Row label="Rent coming in" note="After empty months and the odd bad tenant" value={`${money(rent * (1 - HOMES.costs.vacancy))} a year`} tone="good" />}
      </Section>
      <Section title="Use it">
        <Pick<HomeUse> label="Use" value={home.use} onPick={value => act({ t: 'homeUse', homeId: home.id, value })} options={[
          { id: 'live', label: 'Live here', detail: 'This is home.', off: here && life.housing !== 'barracks' ? undefined : 'away' },
          { id: 'rent', label: 'Rent it out', detail: `${money(rent / 12)} a month from tenants. It wears a little faster, and the garage is theirs.` },
          { id: 'empty', label: 'Keep it', detail: 'Nobody lives here. Weekends, holidays and room for cars.' },
        ]} />
        {!here && <p className="note">You live in {cityById(life.city).name} now. To live here again, move back to {cityById(home.city).name}.</p>}
      </Section>
      <Section title="Maintain it">
        <Pick label="Upkeep" value={home.care} onPick={value => act({ t: 'homeCare', homeId: home.id, value })} options={[
          { id: 'full', label: 'Keep it up', detail: 'Paint, gutters, filters. What breaks gets fixed that year.' },
          { id: 'basic', label: 'Just basics', detail: 'Half the cost. It ages faster, and big problems wait for you.' },
          { id: 'skip', label: 'Ignore it', detail: 'Almost free this year. Expensive later.' },
        ]} />
      </Section>
      <Section title="Renovate it">
        <div className="list">{renovationsFor(home).map(r => {
          const block = renovationBlock(life, home, r)
          const done = block?.startsWith('Done')
          return <button key={r.id} disabled={!!block} className={done ? 'done' : ''} onClick={() => act({ t: 'renovate', homeId: home.id, work: r.id })}><span>{r.name}<small>{r.detail}{r.back ? ` Adds about ${pct(r.back)} of its cost to the price.` : ''}</small></span><b>{done || block?.startsWith('No space') ? block : money(renovationCost(home, r))}</b></button>
        })}{renovationsLater(home).map(r => <LockItem key={r.id} name={r.name} detail={r.detail} need={`Once its condition drops under ${r.below}`} />)}</div>
      </Section>
      <Section title="The money in it">
        <button className="ghost" onClick={() => setAsking('refi')}>{loan ? 'Refinance or take cash out' : 'Borrow against it'}<small>{loan ? `You pay ${pct(loan.rate, 2)} now` : 'It is paid off, so a bank would lend on it'}</small></button>
      </Section>
      <Section title="Let it go">
        <div className="pair">
          <button className="ghost" onClick={() => setAsking('sell')}>Sell it<small>{saleOf(life, home).net >= 0 ? `About ${money(saleOf(life, home).net)} to you` : 'You would owe money'}</small></button>
          <button className="ghost" disabled={!!home.loanId || !heirs.length} onClick={() => setAsking('give')}>Give it away<small>{home.loanId ? 'Not until it is paid off' : 'To family or a friend'}</small></button>
        </div>
      </Section>
      {home.history.length > 0 && <details><summary>History</summary>{[...home.history].reverse().map((h, i) => <Row key={i} label={h.text} value={`Age ${h.age}`} />)}</details>}
      {asking === 'sell' && <SellHomeSure life={life} home={home} onClose={() => setAsking(null)} onDone={back} />}
      {asking === 'refi' && <RefiSheet life={life} home={home} onClose={() => setAsking(null)} />}
      {asking === 'give' && <Sheet title="Who gets the house?" onClose={() => setAsking(null)}><div className="list people">{heirs.map(p => <button key={p.id} onClick={() => { if (act({ t: 'giveHome', homeId: home.id, personId: p.id })) back() }}><span>{p.name}<small>Your {p.role}, {p.age}</small><Bar value={p.rel} tone="own" /></span></button>)}</div></Sheet>}
    </>
  )
}
export function SellHomeSure({ life, home, onClose, onDone }: { life: Life; home: Home; onClose: () => void; onDone?: () => void }) {
  const s = saleOf(life, home)
  const parts = [`${money(s.fees)} goes to agents and fees`, ...(s.tax ? [`${money(s.tax)} to tax on the gain`] : []), ...(s.owed ? [`${money(s.owed)} to the mortgage`] : [])]
  return <Sure strip="green" title={`Sell the ${home.name}?`} yes="Sell it" text={`It would sell for about ${money(s.price)}. ${parts.join(', ')}. ${s.net >= 0 ? `You keep ${money(s.net)}.` : `You would have to pay ${money(-s.net)} to walk away.`}${home.use === 'live' ? ' You would move to a rented apartment.' : ''}${home.boughtAge === life.age ? ' Selling the year you bought it brings less.' : ''}`} onYes={() => { if (act({ t: 'sellHome', homeId: home.id })) onDone?.() }} onClose={onClose} />
}
function RefiSheet({ life, home, onClose }: { life: Life; home: Home; onClose: () => void }) {
  const [years, setYears] = useState(30)
  const [out, setOut] = useState(0)
  const loan = loanOf(life, home)
  const q = refiQuote(life, home, years, out)
  return (
    <Sheet strip="green" title={loan ? 'Refinance' : 'Borrow against it'} onClose={onClose} foot={<button className="go" onClick={() => { if (act({ t: 'refiHome', homeId: home.id, years, cashOut: out })) onClose() }}><>Apply<small>{money(q.monthly)} a month</small></></button>}>
      <div className="seg" role="radiogroup" aria-label="New loan length">{HOMES.mortgageRules.years.map(y => <button key={y} role="radio" aria-checked={y === years} onClick={() => setYears(y)}>{y} years</button>)}</div>
      {q.maxOut > 0 ? <Slide live label="Cash out" value={out} max={q.maxOut} step={1000} show={money} onSet={setOut} note={`Up to ${pct(HOMES.costs.cashOut)} of what it is worth, counting what you already owe.`} /> : <p className="note">You don't own enough of it yet to take cash out.</p>}
      <Row label="New rate" note={loan ? `You pay ${pct(loan.rate, 2)} now` : `With your ${Math.round(life.credit)} credit score`} value={pct(q.rate, 2)} tone={loan && q.rate < loan.rate ? 'good' : loan ? 'bad' : undefined} />
      <Row label="New payment" note={loan ? `It is ${money(q.before)} now` : undefined} value={`${money(q.monthly)} a month`} tone={loan && q.monthly < q.before ? 'good' : undefined} />
      <Row label="Fees" note="Added to the loan" value={money(q.fee)} />
      <Row label="New balance" value={money(q.balance)} />
      {loan && <Row label="Interest from here" note={`About ${money(Math.max(0, loan.payment * loan.monthsLeft - loan.balance))} if you change nothing`} value={money(q.interest)} />}
      {q.reason ? <p className="warn">They will likely say no. {q.reason}</p> : loan && q.rate > loan.rate - 0.0025 && !out ? <p className="warn soft">This is not a better deal than the loan you have.</p> : out > 0 ? <p className="warn soft">If you can't make this payment, the house is what they take.</p> : null}
    </Sheet>
  )
}
