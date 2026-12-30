import { useEffect, useState } from 'react'
import type { Action, HomeUse, Life } from '../../engine'
import { AGENTS, HOMES, HOODS, agentById, cityById, homeType, type AgentId } from '../../engine/data'
import { agentName, lookKey, findHome, homeCosts, homeDeal, homeInspection, homeListings, homeQuote, homeReport, listingMonthly, yearlyRent, type HomeListing } from '../../engine/systems/homes'
import { freeCash } from '../../engine/systems/budget'
import { rentCost } from '../../engine/systems/money'
import { hoodOf, schoolWord } from '../../engine/systems/hoods'
import { ownedSpot, safetyWord, where } from '../../engine/systems/rentals'
import { FreeAfter } from '../Budget'
import { HomePic } from '../HomeArt'
import { Bar, MenuRow, Page, Pick, Row, Section, Sheet, Slide } from '../parts'
import { icons } from '../icons'
import { MateNote } from './PeopleScreen'
import { money, pct, plural, short } from '../format'
import { act, back, open, sawHomes } from '../store'

export const homeShape = (n: number) => (n >= 92 ? 'Move-in perfect' : n >= 78 ? 'Very good' : n >= 62 ? 'Good' : n >= 45 ? 'Dated' : n >= 28 ? 'Needs work' : 'Falling apart')
export const beds = (n: number) => (n === 0 ? 'Studio' : plural(n, 'bed'))
export const homeAge = (n: number) => (n <= 0 ? 'Brand new' : `${plural(n, 'year')} old`)

export function AgentsScreen({ life }: { life: Life }) {
  return (
    <Page title="Real estate" aside={`${money(life.money.cash)} cash`}>
      <nav className="menulist dealers">
        <MenuRow icon={icons.home} title="Pick a neighborhood first" note={`Prices, safety, schools and the trip downtown for every part of ${cityById(life.city).name}`} onClick={() => open('rent')} />
        {AGENTS.map(a => {
          const prices = homeListings(life, a.id).map(l => l.price)
          return <MenuRow key={a.id} icon={icons[a.icon as 'home']} title={agentName(a.id)} note={<>{a.detail}<span className="range">{plural(prices.length, 'home')}, {short(Math.min(...prices))} to {short(Math.max(...prices))}</span></>} onClick={() => open('agent', a.id)} />
        })}
      </nav>
      <p className="note pad">Homes in {cityById(life.city).name}. New listings every year. Apartments are listed by neighborhood too.</p>
    </Page>
  )
}

type Sort = 'agent' | 'low' | 'high' | 'deal' | 'size' | 'garage' | 'new'
const SORTS: Record<Sort, string> = { agent: 'Agent\'s pick', low: 'Lowest price', high: 'Highest price', deal: 'Best deal', size: 'Biggest', garage: 'Most garage', new: 'Newest' }
const by: Record<Sort, (a: HomeListing, b: HomeListing) => number> = {
  agent: () => 0, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, deal: (a, b) => homeDeal(b).off / b.price - homeDeal(a).off / a.price, size: (a, b) => b.size - a.size, garage: (a, b) => b.garage - a.garage || a.price - b.price, new: (a, b) => a.age - b.age,
}
const CAPS = [50000, 100000, 150000, 200000, 300000, 400000, 600000, 800000, 1000000, 1500000, 2500000, 5000000, 10000000, 20000000]
const kept: { sort: Sort; cap: Partial<Record<AgentId, string>> } = { sort: 'agent', cap: {} }

export function AgentScreen({ life, id }: { life: Life; id?: string }) {
  const agent = agentById((id ?? 'starter') as AgentId)
  const [sort, setSort] = useState<Sort>(kept.sort)
  const [cap, setCap] = useState(kept.cap[agent.id] ?? 'any')
  const [area, setArea] = useState('any')
  const all = homeListings(life, agent.id)
  useEffect(() => sawHomes(all.map(lookKey)), [agent.id, life.turn])
  const prices = all.map(l => l.price)
  const caps = CAPS.filter(c => c > Math.min(...prices) && c < Math.max(...prices))
  const can = (l: HomeListing) => homeQuote(life, l, 'loan', Math.max(l.price * 0.2, 0), 30, 'live').approved || homeQuote(life, l, 'loan', l.price * 0.04, 30, 'live').approved || homeQuote(life, l, 'cash', 0, 0, 'live').approved
  const areas = [...new Set(all.map(l => l.hood))].sort()
  const homes = all.filter(l => (area === 'any' || l.hood === area) && (cap === 'any' ? true : cap === 'can' ? can(l) : l.price <= Number(cap))).sort(by[sort])
  return (
    <Page title={agentName(agent.id)} aside={`${money(life.money.cash)} cash`}>
      <p className="lotline">{agent.tagline}</p>
      <div className="two filters three">
        <label className="field">Sort<select value={sort} onChange={e => { kept.sort = e.target.value as Sort; setSort(kept.sort) }}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Price<select value={cap} onChange={e => { kept.cap[agent.id] = e.target.value; setCap(e.target.value) }}><option value="any">Any price</option><option value="can">What I could buy today</option>{caps.map(c => <option key={c} value={c}>Under {short(c)}</option>)}</select></label>
        <label className="field">Neighborhood<select value={area} onChange={e => setArea(e.target.value)}><option value="any">Anywhere</option>{areas.map(a => <option key={a} value={a}>{a}</option>)}</select></label>
      </div>
      <div className="stock homes">{homes.map(l => {
        const deal = homeDeal(l)
        return (
          <button key={l.id} onClick={() => open('homelisting', l.id)}>
            <HomePic h={l} />
            <span>
              <b>{l.name}</b>
              <small>{l.name.startsWith(l.hood) ? '' : `${l.hood}. `}{beds(l.beds)}, {l.baths} bath, {l.size.toLocaleString('en-US')} sq ft</small>
              <span className="tagprice"><strong>{l.price >= 1e6 ? short(l.price) : money(l.price)}</strong>{deal.word !== 'Fair price' && <em className={deal.tone}>{deal.word}</em>}</span>
              <small>{l.garage ? `${l.garage}-car garage` : 'No garage'}, {money(listingMonthly(life, l))} a month</small>
            </span>
          </button>
        )
      })}</div>
      {!homes.length && <p className="note pad">{all.length ? 'Nothing here fits that this year.' : 'Everything sold. New listings next year.'}</p>}
    </Page>
  )
}

export function HomeListingPage({ life, id }: { life: Life; id?: string }) {
  const [buying, setBuying] = useState(false)
  const [haggling, setHaggling] = useState(false)
  const l = findHome(life, id ?? '')
  if (!l) return <Page title="Sold"><p className="note pad">This one is gone.</p><button className="ghost" onClick={back}>Back to the listings</button></Page>
  const type = homeType(l.typeId)
  const deal = homeDeal(l)
  const found = l.inspected ? homeReport(l) : []
  const bad = found.length > 0 && !found[0].startsWith('Nothing')
  const shown = l.inspected ? l.real.condition : l.condition
  const c = homeCosts({ ...l, value: l.price, care: 'full' })
  const spot = ownedSpot(life, l)
  const hood = hoodOf(l.city, l.hood)
  return (
    <Page title={agentName(l.agent)} aside={`${money(life.money.cash)} cash`} foot={
      <div className="pair">
        <button className="ghost" disabled={l.haggled} onClick={() => setHaggling(true)}>{l.haggled ? 'Final price' : 'Make an offer'}</button>
        <button className="go" disabled={life.age < 18} onClick={() => setBuying(true)}>{life.age < 18 ? 'From age 18' : 'Buy it'}</button>
      </div>}>
      <div className="hero small showcase">
        <HomePic h={l} title={l.name} />
        <strong>{l.name}</strong>
        <span className="tagprice big"><strong>{money(l.price)}</strong><em className={deal.tone}>{deal.word}</em></span>
        {l.haggled && l.price < l.asking && <small>Down from {money(l.asking)}</small>}
        <q>{l.story}</q>
      </div>
      <Section title="The listing" aside={l.inspected ? 'Inspected' : undefined}>
        <Row label="Type" value={type.name} />
        <div className="facts"><div><b>{l.beds || 'Studio'}</b><small>{l.beds ? 'beds' : 'one room'}</small></div><div><b>{l.baths}</b><small>baths</small></div><div><b>{l.size.toLocaleString('en-US')}</b><small>sq ft</small></div><div><b>{l.garage}</b><small>{l.garage === 1 ? 'garage space' : 'garage spaces'}</small></div></div>
        <Row label="Age" value={homeAge(l.age)} />
        <div className="meter wide"><span>Condition</span><Bar value={shown} tone={shown < 45 ? 'low' : 'own'} /><b>{homeShape(shown)}</b></div>
        <Row label="Neighborhood" note={hood?.line ?? HOODS.outside.line} value={l.hood} />
        <div className="meter wide"><span>Block</span><Bar value={spot.safety} tone={spot.safety < 45 ? 'low' : 'own'} /><b>{safetyWord(spot.safety)}</b></div>
        <Row label="Trip to work" note={life.career.job ? `${where(life).commute} minutes from where you live now` : undefined} value={`${spot.commute} min each way`} />
        <Row label="Schools" value={schoolWord(hood?.schools ?? HOODS.outside.schools)} />
        <Row label="Room for cars" note={type.drive ? `Counting ${type.drive === 1 ? 'one' : type.drive} in the driveway` : undefined} value={l.garage + type.drive} />
      </Section>
      <Section title="What it costs">
        <Row label="Monthly payment" note="With 20% down over 30 years, taxes and insurance included" value={money(listingMonthly(life, l))} />
        <Row label="Property tax" value={`${money(c.tax)} a year`} />
        <Row label="Insurance" value={`${money(c.insurance)} a year`} />
        {c.hoa > 0 && <Row label={type.lot ? 'Lot rent' : 'Building dues'} value={`${money(c.hoa)} a year`} />}
        <Row label="Upkeep" note="In a normal year" value={`${money(c.upkeep)} a year`} />
        <Row label="Would rent for" note="If you bought it and let someone else live there" value={`${money(yearlyRent({ city: l.city, value: l.price, condition: shown }) / 12)} a month`} />
      </Section>
      <Section title="Inspection">
        {l.inspected ? found.map(t => <p key={t} className={bad ? 'warn' : 'note'}>{t}</p>) : <>
          <p className="note">The listing only says what the sellers want you to know. An inspector looks at the roof, the walls and the pipes.</p>
          <button className="ghost gapup" disabled={life.money.cash < homeInspection(l)} onClick={() => act({ t: 'inspect', listing: l.id })}>Get it inspected, {money(homeInspection(l))}</button>
        </>}
        {bad && !l.haggled && <p className="note">That gives you something to negotiate with.</p>}
      </Section>
      {haggling && <Sheet strip="green" title="Make an offer" onClose={() => setHaggling(false)}>
        <p className="note">You get one. {bad ? 'What the inspector found is on your side.' : 'Go too low and someone else may get it.'}</p>
        <div className="options gap">{HOMES.offers.asks.map(a => <button key={a.id} onClick={() => { setHaggling(false); act({ t: 'haggle', listing: l.id, ask: a.id }) }}><b>{a.name}</b><small>{money(Math.round((l.price * (1 - a.off)) / 500) * 500)}</small></button>)}</div>
      </Sheet>}
      {buying && <BuySheet life={life} l={l} onClose={() => setBuying(false)} />}
    </Page>
  )
}

function BuySheet({ life, l, onClose }: { life: Life; l: HomeListing; onClose: () => void }) {
  const cash = Math.max(0, life.money.cash)
  const [use, setUse] = useState<HomeUse>(life.housing === 'barracks' ? 'rent' : life.housing === 'own' ? 'empty' : 'live')
  const [pay, setPay] = useState<'cash' | 'loan'>(cash > l.price * 1.05 ? 'cash' : 'loan')
  const [years, setYears] = useState(30)
  const top = Math.floor(Math.min(cash / 1 - l.price * HOMES.costs.closing, l.price * 0.9))
  const least = homeQuote(life, l, 'loan', 0, years, use).minDown
  const [down, setDown] = useState(Math.round(Math.max(0, Math.min(top, Math.max(least, l.price * 0.2)))))
  const max = Math.max(0, top)
  const q = homeQuote(life, l, pay, Math.min(down, max), years, use)
  const step = max > 400000 ? 5000 : max > 40000 ? 1000 : 250
  const action: Action = { t: 'buyHome', listing: l.id, pay, down: pay === 'loan' ? q.down : 0, years: pay === 'loan' ? years : 0, use }
  return (
    <Sheet strip="green" title={l.name} onClose={onClose} foot={<button className="go" disabled={pay === 'cash' && !q.approved} onClick={() => { if (act(action)) { onClose(); back() } }}>{pay === 'loan' ? <>Apply for the mortgage<small>{money(q.total)} a month, everything included</small></> : !q.approved ? 'Not enough cash' : `Pay ${money(q.upfront)}`}</button>}>
      <Pick label="What for" value={use} onPick={setUse} options={[
        { id: 'live', label: 'Live in it', detail: life.housing === 'own' ? 'You move here and keep your old place until you sell it or rent it out.' : undefined, off: life.housing === 'barracks' ? 'on base' : undefined },
        { id: 'rent', label: 'Rent it out', detail: `About ${money(yearlyRent({ city: l.city, value: l.price, condition: l.condition }) / 12)} a month from tenants. Lenders want 20% down.` },
        { id: 'empty', label: 'Second home', detail: 'Yours whenever you want it. The garage counts too. Lenders want 20% down.' },
      ]} />
      <Pick label="Payment" value={pay} onPick={setPay} options={[{ id: 'cash', label: 'Pay cash' }, { id: 'loan', label: 'Mortgage' }]} />
      {pay === 'loan' && <>
        <div className="seg" role="radiogroup" aria-label="Mortgage length">{HOMES.mortgageRules.years.map(y => <button key={y} role="radio" aria-checked={y === years} onClick={() => setYears(y)}>{y} years</button>)}</div>
        {max > 0 && <Slide live label="Down payment" value={Math.min(down, max)} max={max} step={1} show={n => `${money(n)}, ${pct(n / l.price)}`} onSet={n => setDown(n >= max * 0.99 ? max : Math.round(n / step) * step)} />}
        <div className="chips">{[q.minDown / l.price, 0.2, 0.4].map((share, i) => { const n = Math.ceil(l.price * share); return <button key={i} disabled={n > max} onClick={() => setDown(n)}>{i === 0 ? `Least, ${pct(share, share < 0.1 ? 1 : 0)}` : pct(share)}</button> })}</div>
      </>}
      <h3>The deal</h3>
      <Row label="Price" value={money(q.price)} />
      <Row label="Closing costs" value={money(q.closing)} />
      <Row label="Out of your pocket today" note={q.upfront <= cash ? `Leaves ${money(cash - q.upfront)}` : `You have ${money(cash)}`} value={money(q.upfront)} tone={q.upfront > cash ? 'bad' : undefined} />
      {pay === 'loan' && <>
        <Row label="Mortgage" note={`${pct(q.rate, 2)} with your ${Math.round(life.credit)} credit score`} value={money(q.financed)} />
        <Row label="Loan payment" note={`Plus ${money(q.extras)} for taxes, insurance${q.financed > l.price * 0.8 ? ', mortgage insurance' : ''}${homeType(l.typeId).hoa || homeType(l.typeId).lot ? ' and dues' : ''}`} value={`${money(q.monthly)} a month`} />
        <Row label="Total interest" note={`Over ${years} years`} value={money(q.interest)} />
        <Row label="All your debts" note={`Lenders stop at ${pct(HOMES.mortgageRules.maxDebtToIncome)} of income`} value={q.share < 9 ? pct(q.share) : 'No income'} tone={q.share > HOMES.mortgageRules.maxDebtToIncome ? 'bad' : 'good'} />
      </>}
      {pay === 'cash' && <Row label="Taxes, insurance and dues" value={`${money(q.total)} a month`} />}
      <FreeAfter life={life} action={action} guess={pay === 'loan' && !q.approved ? freeCash(life) - q.total * 12 - q.upkeep + (use === 'live' ? rentCost(life) : 0) : undefined} />
      {q.reason && <p className="warn">{pay === 'loan' ? 'They will likely say no. ' : ''}{q.reason}</p>}
      {!q.reason && q.warnings.map(w => <p className="warn soft" key={w}>{w}</p>)}
      <MateNote life={life} price={use === 'live' ? l.price * 0.2 : l.price} />
      {!l.inspected && <p className="note">You have not had this one inspected.</p>}
    </Sheet>
  )
}
