import { useState } from 'react'
import type { Car, Life } from '../../engine'
import { CARS, COLORS, LOANS, balance, carModel, type CarModel } from '../../engine/data'
import { carQuote, fuelCost, insuranceCost, upkeepCost } from '../../engine/systems/cars'
import { CarArt } from '../CarArt'
import { Bar, Pick, Row, Section, Sheet, Slide, Sure } from '../parts'
import { money, pct, plural } from '../format'
import { act } from '../store'

const TERMS = [24, 36, 48, 60, 72, 84]
const shape = (n: number) => (n >= 80 ? 'Excellent' : n >= 60 ? 'Good' : n >= 40 ? 'Worn' : n >= 20 ? 'Rough' : 'Barely running')

export function GarageScreen({ life }: { life: Life }) {
  const [buying, setBuying] = useState<CarModel | null>(null)
  return (
    <main className="page">
      {life.garage.map(c => <Owned key={c.id} life={life} car={c} />)}
      {!life.garage.length && <div className="hero small"><small>Your garage</small><strong>Empty</strong><span className="muted">You get around on buses, rides and favors.</span></div>}
      <Section title="For sale" aside={`${money(life.money.cash)} in the bank`}>
        <div className="lot">
          {CARS.map(m => (
            <button key={m.id} onClick={() => setBuying(m)}>
              <CarArt body={m.body} color={{ civic_2005: 'blue', corolla_2012: 'silver', grand_cherokee_2016: 'green', bmw3_2020: 'white', c43_2023: 'black', c8_2021: 'red', z06_2027: 'yellow' }[m.id] ?? 'silver'} />
              <span><b>{m.name}</b><small>{m.isNew ? 'New' : `${Math.round(m.miles / 1000)}k miles`}, {m.hp} hp</small></span>
              <strong>{money(m.price)}</strong>
            </button>
          ))}
        </div>
      </Section>
      {life.pastCars.length > 0 && <Section title="Cars you used to have">{[...life.pastCars].reverse().map((c, i) => <Row key={i} label={carModel(c.modelId).name} note={`${c.from === c.to ? `Age ${c.from}` : `Age ${c.from} to ${c.to}`}. ${c.why}`} value={c.sold ? money(c.sold) : 'Nothing back'} />)}</Section>}
      {buying && <BuySheet life={life} model={buying} onClose={() => setBuying(null)} />}
    </main>
  )
}

function Owned({ life, car }: { life: Life; car: Car }) {
  const [selling, setSelling] = useState(false)
  const m = carModel(car.modelId)
  const loan = life.money.loans.find(l => l.id === car.loanId)
  const insurance = insuranceCost(life, m, car.coverage)
  const running = insurance + fuelCost(life, m) + upkeepCost(life, car)
  const price = car.value * balance(life).carLife.sellShare
  const under = loan ? loan.balance - car.value : 0
  return (
    <>
      <div className="hero small showcase">
        <small>{life.age > car.boughtAge ? `${plural(life.age - car.boughtAge, 'year')} with you` : 'Your car'}</small>
        <strong>{m.name}</strong>
        <CarArt body={m.body} color={car.color} title={`${m.name}, ${COLORS.find(c => c.id === car.color)?.name}`} />
        <span className="muted">{m.feel}</span>
      </div>
      <Section title="This car">
        <Row label="Worth" note={`You paid ${money(car.paid)}`} value={money(car.value)} />
        {loan && <Row label="Owed on it" note={under > 0 ? `${money(under)} more than it is worth` : `${pct(loan.rate, 2)}, ${plural(loan.monthsLeft, 'payment')} left`} value={money(loan.balance)} tone={under > 0 ? 'bad' : undefined} />}
        <div className="meter wide"><span>Condition</span><Bar value={car.condition} tone={car.condition < 35 ? 'low' : 'own'} /><b>{shape(car.condition)}</b></div>
        <Row label="Miles" value={Math.round(car.miles).toLocaleString('en-US')} />
        <Row label="Cost to run" note="Insurance, gas and upkeep in a normal year" value={money(running)} />
        <Pick label="Maintenance" value={car.care} onPick={value => act({ t: 'carCare', carId: car.id, value })} options={[
          { id: 'full', label: 'By the book', detail: 'Every service on time. Holds its value and rarely strands you.' },
          { id: 'basic', label: 'Oil and hope', detail: 'The basics only. It wears faster.' },
          { id: 'skip', label: 'Skip it', detail: 'Free this year. Breakdowns get much more likely.' },
        ]} />
        <Pick label="Insurance" value={car.coverage} onPick={value => act({ t: 'carCoverage', carId: car.id, value })} options={[
          { id: 'full', label: 'Full coverage', detail: `${money(insuranceCost(life, m, 'full'))} a year. Pays for your car too.` },
          { id: 'liability', label: 'Liability only', detail: `${money(insuranceCost(life, m, 'liability'))} a year. If you wreck it, it is gone.`, off: loan ? 'loan' : undefined },
        ]} />
        {loan && <p className="note">The lender requires full coverage until the loan is gone.</p>}
        {car.history.length > 1 && <details><summary>History</summary>{[...car.history].reverse().map((h, i) => <Row key={i} label={h.text} value={`Age ${h.age}`} />)}</details>}
        <button className="link danger" onClick={() => setSelling(true)}>Sell it for about {money(price)}</button>
      </Section>
      {selling && <Sure title={`Sell the ${m.name}?`} yes="Sell it" text={`You would get about ${money(price)}.${loan ? ` ${money(loan.balance)} of that goes to the loan first${loan.balance > price ? ', and you cover the difference' : ''}.` : ''} Trading it in at the dealer is easier and pays less.`} onYes={() => act({ t: 'sellCar', carId: car.id })} onClose={() => setSelling(false)} />}
    </>
  )
}

function BuySheet({ life, model, onClose }: { life: Life; model: CarModel; onClose: () => void }) {
  const cash = life.money.cash
  const [color, setColor] = useState({ civic_2005: 'blue', grand_cherokee_2016: 'green', c8_2021: 'red', z06_2027: 'yellow' }[model.id] ?? 'black')
  const [tradeIn, setTrade] = useState<string | null>(life.garage[0]?.id ?? null)
  const [pay, setPay] = useState<'cash' | 'loan'>(cash > model.price * 1.3 ? 'cash' : 'loan')
  const [months, setMonths] = useState(60)
  const need = carQuote(life, model.id, 'loan', 0, months, tradeIn).financed
  const [down, setDown] = useState(Math.min(Math.round(cash * 0.4 / 100) * 100, Math.round(need * 0.2 / 100) * 100))
  const q = carQuote(life, model.id, pay, down, months, tradeIn)
  const maxDown = Math.max(0, Math.floor(Math.min(cash, need)))
  return (
    <Sheet title={model.name} onClose={onClose} foot={<button className="go" disabled={!q.approved} onClick={() => { if (act({ t: 'buyCar', modelId: model.id, color, pay, down: pay === 'loan' ? q.down : 0, months: pay === 'loan' ? months : 0, tradeIn })) onClose() }}>{!q.approved ? 'Not approved' : pay === 'cash' ? `Pay ${money(q.down)}` : `Sign for ${money(q.monthly)} a month`}</button>}>
      <CarArt body={model.body} color={color} title={model.name} />
      <div className="paints" role="radiogroup" aria-label="Paint">{COLORS.map(c => <button key={c.id} role="radio" aria-checked={c.id === color} aria-label={c.name} style={{ background: c.hex }} onClick={() => setColor(c.id)} />)}</div>
      <p>{model.feel} {model.react}</p>
      <Row label={`${model.hp} horsepower`} note={`0 to 60 in ${model.zero60} seconds. ${model.isNew ? 'Brand new' : `${model.miles.toLocaleString('en-US')} miles`}`} value={money(model.price)} />
      {life.garage.length > 0 && <div className="chips">{life.garage.map(c => <button key={c.id} aria-pressed={tradeIn === c.id} onClick={() => setTrade(tradeIn === c.id ? null : c.id)}>Trade in the {carModel(c.modelId).name}</button>)}</div>}
      <Pick label="Payment" value={pay} onPick={setPay} options={[{ id: 'loan', label: 'Finance' }, { id: 'cash', label: 'Pay cash' }]} />
      {pay === 'loan' && <>
        <div className="seg" role="radiogroup" aria-label="Loan length in months">{TERMS.map(t => <button key={t} role="radio" aria-checked={t === months} onClick={() => setMonths(t)}>{t}</button>)}</div>
        <p className="note">Months. Longer is easier to carry and costs more.</p>
        {maxDown > 0 && <Slide live label="Down payment" value={Math.min(down, maxDown)} max={maxDown} step={maxDown > 20000 ? 500 : 100} show={money} onSet={setDown} />}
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
      {q.reason && <p className="warn">{q.reason}</p>}
      {!q.reason && q.warnings.map(w => <p className="warn soft" key={w}>{w}</p>)}
      {life.garage.length > 0 && !tradeIn && <p className="note">You keep your current car and pay to run both.</p>}
      <p className="note">Lenders here stop at {pct(LOANS.autoRules.maxPaymentToIncome)} of your income.</p>
    </Sheet>
  )
}
