import type { Life } from '../../engine'
import { carModel, carName } from '../../engine/data'
import { carsValue, invested, totalDebt } from '../../engine/util'
import { CarArt } from '../CarArt'
import { MenuRow, Row, Section } from '../parts'
import { money, plural } from '../format'
import { open } from '../store'
import { parking } from './GarageScreen'

/** Everything you own, in one place. */
export function AssetsScreen({ life }: { life: Life }) {
  const m = life.money
  const old = life.pastCars
  return (
    <main className="page">
      <Section title="Cars" aside={life.garage.length ? money(carsValue(life)) : undefined}>
        {life.garage.length > 0 && <div className="lot">{life.garage.map(c => {
          const model = carModel(c.modelId)
          return <button key={c.id} onClick={() => open('car', c.id)}><CarArt body={model.body} color={c.color} /><span><b>{carName(c.modelId)}</b><small>{Math.round(c.miles / 1000)}k miles{c.loanId ? ', financed' : ''}</small></span><strong>{money(c.value)}</strong></button>
        })}</div>}
        {!life.garage.length && <p className="note">{life.age < 16 ? 'You ride in the back seat for now.' : 'No car. You get around on buses, rides and favors.'}</p>}
        {life.garage.length > 0 && <p className="note">{parking(life)}. Tap a car to maintain, upgrade, sell or give it away.</p>}
        {life.age >= 16 && <nav className="menulist flat"><MenuRow title="Browse cars" note="Every dealer in town" onClick={() => open('dealers')} /></nav>}
      </Section>
      <Section title="Money" aside={money(m.cash + invested(life))}>
        <Row label="Cash" value={money(m.cash)} />
        {m.k401 > 0 && <Row label="401(k)" value={money(m.k401)} />}
        {m.roth > 0 && <Row label="Roth IRA" value={money(m.roth)} />}
        {m.brokerage > 0 && <Row label="Brokerage" value={money(m.brokerage)} />}
        {m.firmCapital > 0 && <Row label="Firm capital" value={money(m.firmCapital)} />}
        {totalDebt(life) > 0 && <Row label="Owed" note={`${plural(m.loans.length + (m.card > 0 ? 1 : 0), 'debt')}`} value={`-${money(totalDebt(life))}`} tone="bad" />}
        <nav className="menulist flat"><MenuRow title="Manage money" note="Budget, investments, loans and goals" onClick={() => open('money')} /></nav>
      </Section>
      {old.length > 0 && <Section title="Cars you used to have">{[...old].reverse().map((c, i) => <Row key={i} label={carName(c.modelId)} note={`${c.from === c.to ? `Age ${c.from}` : `Age ${c.from} to ${c.to}`}. ${c.why}`} value={c.sold ? money(c.sold) : 'Nothing back'} />)}</Section>}
    </main>
  )
}
