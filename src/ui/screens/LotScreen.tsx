import { useState } from 'react'
import type { Action, Life } from '../../engine'
import { DEALERS, DEALING, LOANS, carModel, carName, colorName, dealerById, dealerName, type DealerId } from '../../engine/data'
import { carQuote, carTerms, garageSpots } from '../../engine/systems/cars'
import { dealWord, findListing, inspectionCost, listings, report, type Listing } from '../../engine/systems/dealers'
import { freeCash } from '../../engine/systems/budget'
import { FreeAfter } from '../Budget'
import { paintShown } from '../../engine/photos'
import { CarArt } from '../CarArt'
import { Bar, MenuRow, Page, Pick, Row, Section, Sheet, Slide } from '../parts'
import { icons } from '../icons'
import { MateNote } from './PeopleScreen'
import { money, pct, plural, short } from '../format'
import { act, back, open } from '../store'

export const shape = (n: number) => (n >= 97 ? 'Like new' : n >= 82 ? 'Excellent' : n >= 65 ? 'Good' : n >= 45 ? 'Worn' : n >= 28 ? 'Rough' : 'Barely running')
const miles = (n: number) => (n < 1000 ? `${n} miles` : `${Math.round(n / 1000)}k miles`)
const crashes = (n: number) => (n === 0 ? 'No accidents' : plural(n, 'accident'))

export function DealersScreen({ life }: { life: Life }) {
  return (
    <Page title="Car dealerships" aside={`${money(life.money.cash)} cash`}>
      <nav className="menulist dealers">
        {DEALERS.map(d => {
          const prices = listings(life, d.id).map(l => l.price)
          return <MenuRow key={d.id} icon={icons[d.icon as 'car']} title={dealerName(d.id)} note={<>{d.detail}<span className="range">{plural(prices.length, 'car')}, {short(Math.min(...prices))} to {short(Math.max(...prices))}</span></>} onClick={() => open('dealer', d.id)} />
        })}
      </nav>
      <p className="note pad">Every lot changes once a year. What you skip this year is gone next year.</p>
    </Page>
  )
}

type Sort = 'lot' | 'low' | 'high' | 'miles' | 'new' | 'deal' | 'power'
const SORTS: Record<Sort, string> = { lot: 'As parked', low: 'Lowest price', high: 'Highest price', deal: 'Best deal', miles: 'Fewest miles', new: 'Newest', power: 'Most power' }
const by: Record<Sort, (a: Listing, b: Listing) => number> = {
  lot: () => 0, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, miles: (a, b) => a.miles - b.miles, new: (a, b) => b.year - a.year || a.miles - b.miles,
  deal: (a, b) => dealWord(b).off / b.price - dealWord(a).off / a.price, power: (a, b) => carModel(b.modelId).hp - carModel(a.modelId).hp,
}
const CAPS = [5000, 10000, 15000, 20000, 30000, 50000, 75000, 100000, 150000, 250000, 500000, 1000000]
// Kept while you walk the lots, so opening a car and going back does not lose your place
const kept: { sort: Sort; cap: Partial<Record<DealerId, string>> } = { sort: 'lot', cap: {} }

export function LotScreen({ life, id }: { life: Life; id?: string }) {
  const dealer = dealerById((id ?? 'private') as DealerId)
  const [sort, setSort] = useState<Sort>(kept.sort)
  const [cap, setCap] = useState(kept.cap[dealer.id] ?? 'any')
  const all = listings(life, dealer.id)
  const prices = all.map(l => l.price)
  const caps = CAPS.filter(c => c > Math.min(...prices) && c < Math.max(...prices))
  const most = cap === 'any' ? Infinity : cap === 'cash' ? life.money.cash / (1 + LOANS.autoRules.salesTax) : Number(cap)
  const cars = all.filter(l => l.price <= most).sort(by[sort])
  return (
    <Page title={dealerName(dealer.id)} aside={`${money(life.money.cash)} cash`}>
      <p className="lotline">{dealer.tagline}</p>
      <div className="two filters">
        <label className="field">Sort<select value={sort} onChange={e => { kept.sort = e.target.value as Sort; setSort(kept.sort) }}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Price<select value={cap} onChange={e => { kept.cap[dealer.id] = e.target.value; setCap(e.target.value) }}><option value="any">Any price</option><option value="cash">What I can pay cash for</option>{caps.map(c => <option key={c} value={c}>Under {short(c)}</option>)}</select></label>
      </div>
      <div className={`stock ${dealer.id}`}>
        {cars.map(l => <ListingRow key={l.id} l={l} story={dealer.id === 'autohaus'} />)}
      </div>
      {!cars.length && <p className="note pad">{all.length ? 'Nothing here under that price this year.' : 'Sold out until next year.'}</p>}
    </Page>
  )
}
function ListingRow({ l, story }: { l: Listing; story: boolean }) {
  const deal = dealWord(l)
  return (
    <button onClick={() => open('listing', l.id)}>
      <CarArt id={l.modelId} color={l.color} condition={l.inspected ? l.real.condition : l.condition} accidents={l.accidents} seed={l.id} />
      <span>
        <b>{l.name}</b>
        <small>{l.isNew ? 'New' : miles(l.miles)}, {l.isNew ? colorName(paintShown(l.modelId, l.color)) : `${shape(l.condition).toLowerCase()}${l.accidents ? `, ${plural(l.accidents, 'accident')}` : ''}`}{l.certified ? ', certified' : ''}</small>
        <span className="tagprice"><strong>{money(l.price)}</strong>{deal.word !== 'Fair price' && <em className={deal.tone}>{deal.word}</em>}</span>
        {story && <q>{l.story}</q>}
      </span>
    </button>
  )
}

export function ListingPage({ life, id }: { life: Life; id?: string }) {
  const [buying, setBuying] = useState(false)
  const [haggling, setHaggling] = useState(false)
  const l = findListing(life, id ?? '')
  if (!l) return <Page title="Sold"><p className="note pad">This one is gone.</p><button className="ghost" onClick={back}>Back to the lot</button></Page>
  const m = carModel(l.modelId)
  const deal = dealWord(l)
  const dealer = dealerById(l.dealer)
  const found = l.inspected ? report(l) : []
  const bad = found.length > 0 && !found[0].startsWith('Nothing')
  const room = life.garage.length < garageSpots(life)
  return (
    <Page title={dealerName(l.dealer)} aside={`${money(life.money.cash)} cash`} foot={
      <div className="pair">
        <button className="ghost" disabled={l.haggled} onClick={() => setHaggling(true)}>{l.haggled ? 'Final price' : 'Negotiate'}</button>
        <button className="go" disabled={life.age < 16} onClick={() => setBuying(true)}>{life.age < 16 ? 'License at 16' : 'Buy it'}</button>
      </div>}>
      <div className="hero small showcase">
        <CarArt id={l.modelId} color={l.color} condition={l.inspected ? l.real.condition : l.condition} accidents={l.accidents} seed={l.id} title={`${l.name}, ${colorName(paintShown(l.modelId, l.color))}`} />
        <strong>{l.name}</strong>
        <span className="tagprice big"><strong>{money(l.price)}</strong><em className={deal.tone}>{deal.word}</em></span>
        {l.haggled && l.price < l.asking && <small>Down from {money(l.asking)}</small>}
        <q>{l.story}</q>
      </div>
      <Section title={l.certified ? 'Certified used' : l.isNew ? 'Brand new' : 'The listing'} aside={l.inspected ? 'Inspected' : undefined}>
        <Row label="Paint" value={colorName(paintShown(l.modelId, l.color))} />
        <Row label="Miles" note={l.isNew ? undefined : m.miles * 0.75 > l.miles ? 'Low for its age' : l.miles > m.miles * 1.3 ? 'High for its age' : undefined} value={l.miles.toLocaleString('en-US')} />
        <div className="meter wide"><span>Condition</span><Bar value={l.inspected ? l.real.condition : l.condition} tone={(l.inspected ? l.real.condition : l.condition) < 40 ? 'low' : 'own'} /><b>{shape(l.inspected ? l.real.condition : l.condition)}</b></div>
        <Row label="Accident history" value={crashes(l.inspected ? l.real.accidents : l.accidents)} tone={(l.inspected ? l.real.accidents : l.accidents) ? 'bad' : undefined} />
        {!l.isNew && <Row label="Owners before you" value={l.owners} />}
        <Row label="Horsepower" value={m.hp.toLocaleString('en-US')} />
        <p className="note">{m.feel} {m.react}</p>
      </Section>
      {!l.isNew && <Section title="Inspection">
        {l.inspected ? found.map(t => <p key={t} className={bad ? 'warn' : 'note'}>{t}</p>) : <>
          <p className="note">{l.certified ? 'The dealer already checked it. Your own mechanic can look too.' : 'What is written here is only what the seller says. A mechanic can put it on a lift first.'}</p>
          <button className="ghost gapup" disabled={life.money.cash < inspectionCost(l)} onClick={() => act({ t: 'inspect', listing: l.id })}>Get it inspected, {money(inspectionCost(l))}</button>
        </>}
        {bad && !l.haggled && <p className="note">That gives you something to negotiate with.</p>}
      </Section>}
      {!room && <p className="warn soft">{dealer.trade && life.garage.length ? 'Your parking is full, so one of your cars would have to go in on trade.' : 'You have nowhere to park it. Sell something first.'}</p>}
      {haggling && <Sheet strip="green" title="Negotiate" onClose={() => setHaggling(false)}>
        <p className="note">You get one shot. {bad ? 'What the mechanic found is on your side.' : 'Push too hard and they may not move at all.'}</p>
        <div className="options gap">{DEALING.haggle.asks.map(a => <button key={a.id} onClick={() => { setHaggling(false); act({ t: 'haggle', listing: l.id, ask: a.id }) }}><b>{a.name}</b><small>Offer {money(Math.round((l.price * (1 - a.off)) / 50) * 50)}</small></button>)}</div>
      </Sheet>}
      {buying && <BuySheet life={life} l={l} onClose={() => setBuying(false)} />}
    </Page>
  )
}

function BuySheet({ life, l, onClose }: { life: Life; l: Listing; onClose: () => void }) {
  const cash = life.money.cash
  const dealer = dealerById(l.dealer)
  const full = life.garage.length >= garageSpots(life)
  const terms = carTerms(l.price)
  const [tradeIn, setTrade] = useState<string | null>(dealer.trade && full ? (life.garage[0]?.id ?? null) : null)
  const [pay, setPay] = useState<'cash' | 'loan'>(cash > l.price * 1.15 || life.age < 18 ? 'cash' : 'loan')
  const [months, setMonths] = useState(terms.includes(60) ? 60 : terms[0])
  const need = carQuote(life, l, 'loan', 0, months, tradeIn).financed
  const [down, setDown] = useState(Math.min(Math.round((cash * 0.4) / 100) * 100, Math.round((need * 0.2) / 100) * 100))
  const q = carQuote(life, l, pay, down, months, tradeIn)
  const maxDown = Math.max(0, Math.floor(Math.min(cash, need)))
  const stuck = full && !tradeIn
  const action: Action = { t: 'buyCar', listing: l.id, pay, down: pay === 'loan' ? q.down : 0, months: pay === 'loan' ? months : 0, tradeIn }
  return (
    <Sheet strip="green" title={l.name} onClose={onClose} foot={<button className="go" disabled={stuck || (pay === 'cash' && !q.approved)} onClick={() => { if (act(action)) bought() }}>{stuck ? 'No room for it' : pay === 'loan' ? <>Apply for the loan<small>{money(q.monthly)} a month</small></> : !q.approved ? 'Not enough cash' : q.back > 0 ? 'Sign and take the check' : `Pay ${money(q.down)}`}</button>}>
      <Pick label="Payment" value={pay} onPick={setPay} options={[{ id: 'cash', label: 'Pay cash' }, { id: 'loan', label: 'Finance' }]} />
      {dealer.trade && life.garage.length > 0 && <div className="chips">{life.garage.map(c => <button key={c.id} aria-pressed={tradeIn === c.id} onClick={() => setTrade(tradeIn === c.id ? null : c.id)}>Trade in the {carName(c.modelId)}</button>)}</div>}
      {pay === 'loan' && <>
        <div className="seg" role="radiogroup" aria-label="Loan length in months">{terms.map(t => <button key={t} role="radio" aria-checked={t === months} onClick={() => setMonths(t)}>{t}</button>)}</div>
        <p className="note">Months. Longer is easier to carry and costs more.</p>
        {maxDown > 0 && <Slide live label="Down payment" value={Math.min(down, maxDown)} max={maxDown} step={maxDown > 200000 ? 5000 : maxDown > 20000 ? 500 : 100} show={money} onSet={setDown} />}
      </>}
      <h3>The deal</h3>
      <Row label="Price with sales tax" value={money(q.price + q.tax)} />
      {q.tradeValue > 0 && <Row label="Trade-in" value={`-${money(q.tradeValue)}`} tone="good" />}
      {q.tradeOwed > 0 && <Row label="Paying off your old loan" value={money(q.tradeOwed)} tone="bad" />}
      {pay === 'loan' ? <>
        <Row label="Amount financed" note={`${pct(q.rate, 2)} with your ${Math.round(life.credit)} credit score`} value={money(q.financed)} />
        <Row label="Monthly payment" note={q.shareOfIncome < 1 ? `${pct(q.shareOfIncome)} of your income before taxes` : undefined} value={money(q.monthly)} />
        <Row label="Total interest" note={`Over ${months} months`} value={money(q.interest)} tone={q.interest > q.price * 0.2 ? 'bad' : undefined} />
      </> : q.back > 0 ? <Row label="Back to you" note={`Leaves ${money(cash + q.back)}`} value={money(q.back)} tone="good" /> : <Row label="Out of your pocket today" note={`Leaves ${money(Math.max(0, cash - q.down))}`} value={money(q.down)} />}
      <Row label="Cost to run" note={`${money(q.insurance)} of it is insurance`} value={`${money(q.running)} a year`} />
      {!stuck && life.age >= 18 && <FreeAfter life={life} action={action} guess={pay === 'loan' && !q.approved ? freeCash(life) - q.monthly * 12 - q.running : undefined} />}
      {stuck && <p className="warn">You have nowhere to park another car.</p>}
      {q.reason && <p className="warn">{pay === 'loan' ? 'They will likely say no. ' : ''}{q.reason}</p>}
      {!q.reason && q.warnings.map(w => <p className="warn soft" key={w}>{w}</p>)}
      <MateNote life={life} price={l.price} />
      {!l.isNew && !l.inspected && l.dealer !== 'luxury' && <p className="note">You have not had this one inspected.</p>}
      {pay === 'loan' && <p className="note">Lenders here stop at {pct(LOANS.autoRules.maxPaymentToIncome)} of your income.</p>}
    </Sheet>
  )
  function bought() {
    onClose()
    back()
  }
}
