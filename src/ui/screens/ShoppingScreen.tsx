import { useState } from 'react'
import type { Car, Home, Life } from '../../engine'
import { AGENTS, DEALERS, carName, homeType } from '../../engine/data'
import { salePrice } from '../../engine/systems/cars'
import { saleOf } from '../../engine/systems/homes'
import { CarArt } from '../CarArt'
import { HomeArt } from '../HomeArt'
import { MenuRow, Page, Section } from '../parts'
import { icons } from '../icons'
import { money, plural } from '../format'
import { open } from '../store'
import { SellSure } from './GarageScreen'
import { SellHomeSure } from './HouseScreen'

export function ShoppingScreen({ life }: { life: Life }) {
  const things = life.garage.length + life.homes.length
  return (
    <Page title="Shopping" aside={`${money(life.money.cash)} cash`}>
      <nav className="menulist">
        <MenuRow icon={icons.car} title="Car dealerships" note={`${DEALERS.length} places, from $1,500 beaters to hypercars`} onClick={() => open('dealers')} />
        <MenuRow icon={icons.home} title="Real estate" note={`${AGENTS.length} agents, from mobile homes to estates`} onClick={() => open('agents')} />
        <MenuRow icon={icons.sell} title="Sell my stuff" note={things ? plural(things, 'thing') + ' you could sell' : 'Nothing to sell yet'} onClick={() => open('sell')} />
      </nav>
    </Page>
  )
}

export function SellScreen({ life }: { life: Life }) {
  const [car, setCar] = useState<Car | null>(null)
  const [home, setHome] = useState<Home | null>(null)
  return (
    <Page title="Sell my stuff">
      {life.garage.length > 0 && <Section title="Cars"><div className="lot">{life.garage.map(c => {
        const owed = life.money.loans.find(l => l.id === c.loanId)?.balance ?? 0
        return <button key={c.id} onClick={() => setCar(c)}><CarArt id={c.modelId} color={c.color} condition={c.condition} accidents={c.accidents} seed={c.id} work={c.work} /><span><b>{carName(c.modelId)}</b><small>{owed ? `You owe ${money(owed)} on it` : c.paid ? `You paid ${money(c.paid)}` : 'It was a gift'}</small></span><strong>{money(salePrice(life, c))}</strong></button>
      })}</div></Section>}
      {life.homes.length > 0 && <Section title="Homes"><div className="lot">{life.homes.map(h => {
        const s = saleOf(life, h)
        return <button key={h.id} onClick={() => setHome(h)}><HomeArt art={homeType(h.typeId).art} color={h.color} /><span><b>{h.name}</b><small>{s.owed ? `You owe ${money(s.owed)} on it` : `You paid ${money(h.paid)}`}. {s.net >= 0 ? `You keep about ${money(s.net)}` : 'You would owe money'}</small></span><strong>{money(s.price)}</strong></button>
      })}</div></Section>}
      {!life.garage.length && !life.homes.length && <p className="note pad">You don't own anything worth selling yet.</p>}
      {home && <SellHomeSure life={life} home={home} onClose={() => setHome(null)} />}
      {car && <SellSure life={life} car={car} onClose={() => setCar(null)} />}
    </Page>
  )
}
