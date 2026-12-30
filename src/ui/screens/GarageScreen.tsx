import { useState } from 'react'
import type { Car, Life } from '../../engine'
import { UPGRADES, carModel, carName, colorName } from '../../engine/data'
import { paintShown } from '../../engine/photos'
import { fuelCost, garageSpots, inStorage, insuranceCost, salePrice, upgradeBlock, upgradeCost, upkeepCost } from '../../engine/systems/cars'
import { CarArt } from '../CarArt'
import { Bar, LockItem, Page, Pick, Row, Section, Sheet, Sure } from '../parts'
import { money, pct, plural } from '../format'
import { act, back } from '../store'
import { shape } from './LotScreen'

export function CarPage({ life, id }: { life: Life; id?: string }) {
  const car = life.garage.find(c => c.id === id)
  return <Page title={car ? 'Your car' : 'Gone'}>{car ? <Owned life={life} car={car} /> : <p className="note pad">You don't have this one anymore.</p>}</Page>
}

function Owned({ life, car }: { life: Life; car: Car }) {
  const [asking, setAsking] = useState<'sell' | 'give' | null>(null)
  const m = carModel(car.modelId)
  const name = carName(car.modelId)
  const loan = life.money.loans.find(l => l.id === car.loanId)
  const running = insuranceCost(life, m, car.coverage) + fuelCost(life, m) + upkeepCost(life, car)
  const price = salePrice(life, car)
  const under = loan ? loan.balance - car.value : 0
  const fresh = car.boughtAge === life.age && car.paid > 0
  const heirs = life.people.filter(p => p.alive && p.age >= 16)
  return (
    <>
      <div className="hero small showcase">
        <CarArt id={car.modelId} color={car.color} condition={car.condition} accidents={car.accidents} seed={car.id} work={car.work} title={`${name}, ${colorName(paintShown(car.modelId, car.color))}`} />
        <strong>{name}</strong>
        <span className="muted">{car.age <= 0 ? 'New' : `${plural(car.age, 'year')} old`}{life.age > car.boughtAge ? `, ${plural(life.age - car.boughtAge, 'year')} with you` : ''}. {m.feel}</span>
      </div>
      <Section title="This car">
        <Row label="Worth" note={car.paid ? `You paid ${money(car.paid)}${car.spent ? ` and have put ${money(car.spent)} into it` : ''}` : 'It was a gift'} value={money(car.value)} tone={car.paid && car.value > car.paid * 1.05 ? 'good' : undefined} />
        {loan && <Row label="Owed on it" note={under > 0 ? `${money(under)} more than it is worth` : `${pct(loan.rate, 2)}, ${plural(loan.monthsLeft, 'payment')} left`} value={money(loan.balance)} tone={under > 0 ? 'bad' : undefined} />}
        <Row label="Paint" value={colorName(paintShown(car.modelId, car.color))} />
        <div className="meter wide"><span>Condition</span><Bar value={car.condition} tone={car.condition < 35 ? 'low' : 'own'} /><b>{shape(car.condition)}</b></div>
        <Row label="Miles" value={Math.round(car.miles).toLocaleString('en-US')} />
        {car.accidents > 0 && <Row label="Accidents on record" value={car.accidents} tone="bad" />}
        <Row label="Cost to run" note="Insurance, gas and upkeep in a normal year" value={money(running)} />
      </Section>
      <Section title="Maintain it">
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
      </Section>
      <Section title="Upgrade it">
        <div className="list">{UPGRADES.filter(u => !u.below || car.condition < u.below).map(u => {
          const block = upgradeBlock(life, car, u)
          return <button key={u.id} disabled={!!block} className={block?.startsWith('Done') ? 'done' : ''} onClick={() => act({ t: 'upgradeCar', carId: car.id, upgrade: u.id })}><span>{u.name}<small>{u.detail}</small></span><b>{block?.startsWith('Done') ? block : money(upgradeCost(car, u))}</b></button>
        })}{UPGRADES.filter(u => u.below && car.condition >= u.below).map(u => <LockItem key={u.id} name={u.name} detail={u.detail} need={`Once its condition drops under ${u.below}`} />)}</div>
      </Section>
      <Section title="Let it go">
        <div className="pair">
          <button className="ghost" onClick={() => setAsking('sell')}>Sell it<small>About {money(price)}</small></button>
          <button className="ghost" disabled={!!car.loanId || !heirs.length} onClick={() => setAsking('give')}>Give it away<small>{car.loanId ? 'Not until it is paid off' : 'To family or a friend'}</small></button>
        </div>
        {fresh && <p className="note gapup">Selling it the same year you bought it makes buyers nervous. It will bring more next year.</p>}
      </Section>
      {car.history.length > 0 && <details><summary>History</summary>{[...car.history].reverse().map((h, i) => <Row key={i} label={h.text} value={`Age ${h.age}`} />)}</details>}
      {asking === 'sell' && <SellSure life={life} car={car} onClose={() => setAsking(null)} onDone={back} />}
      {asking === 'give' && <Sheet title="Who gets the keys?" onClose={() => setAsking(null)}><div className="list people">{heirs.map(p => <button key={p.id} onClick={() => { if (act({ t: 'giveCar', carId: car.id, personId: p.id })) back() }}><span>{p.name}<small>Your {p.role}, {p.age}</small><Bar value={p.rel} tone="own" /></span></button>)}</div></Sheet>}
    </>
  )
}
export function SellSure({ life, car, onClose, onDone }: { life: Life; car: Car; onClose: () => void; onDone?: () => void }) {
  const loan = life.money.loans.find(l => l.id === car.loanId)
  const price = salePrice(life, car)
  return <Sure strip="green" title={`Sell the ${carName(car.modelId)}?`} yes="Sell it" text={`You would get ${money(price)}.${loan ? ` ${money(loan.balance)} of that goes to the loan first${loan.balance > price ? ', and you cover the difference' : ''}.` : ''} Trading it in at a dealer pays a little less.`} onYes={() => { if (act({ t: 'sellCar', carId: car.id })) onDone?.() }} onClose={onClose} />
}
export function parking(life: Life) {
  const over = inStorage(life)
  return over ? `${plural(over, 'car')} in paid storage` : `${life.garage.length} of ${plural(garageSpots(life), 'spot')} used`
}
