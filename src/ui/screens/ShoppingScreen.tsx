import { useState } from 'react'
import type { Car, Life } from '../../engine'
import { DEALERS, carModel, carName } from '../../engine/data'
import { salePrice } from '../../engine/systems/cars'
import { CarArt } from '../CarArt'
import { MenuRow, Page, Section } from '../parts'
import { icons } from '../icons'
import { money, plural } from '../format'
import { open } from '../store'
import { SellSure } from './GarageScreen'

export function ShoppingScreen({ life }: { life: Life }) {
  const things = life.garage.length
  return (
    <Page title="Shopping" aside={`${money(life.money.cash)} cash`}>
      <nav className="menulist">
        <MenuRow icon={icons.car} title="Car dealerships" note={`${DEALERS.length} places, from $1,500 beaters to hypercars`} onClick={() => open('dealers')} />
        <MenuRow icon={icons.sell} title="Sell my stuff" note={things ? plural(things, 'thing') + ' you could sell' : 'Nothing to sell yet'} onClick={() => open('sell')} />
      </nav>
    </Page>
  )
}

export function SellScreen({ life }: { life: Life }) {
  const [car, setCar] = useState<Car | null>(null)
  return (
    <Page title="Sell my stuff">
      {life.garage.length > 0 && <Section title="Cars"><div className="lot">{life.garage.map(c => {
        const owed = life.money.loans.find(l => l.id === c.loanId)?.balance ?? 0
        return <button key={c.id} onClick={() => setCar(c)}><CarArt body={carModel(c.modelId).body} color={c.color} /><span><b>{carName(c.modelId)}</b><small>{owed ? `You owe ${money(owed)} on it` : c.paid ? `You paid ${money(c.paid)}` : 'It was a gift'}</small></span><strong>{money(salePrice(life, c))}</strong></button>
      })}</div></Section>}
      {!life.garage.length && <p className="note pad">You don't own anything worth selling yet.</p>}
      {car && <SellSure life={life} car={car} onClose={() => setCar(null)} />}
    </Page>
  )
}
