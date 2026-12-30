import { useState } from 'react'
import { CITY_LEVELS, PICKABLE, TAXES, TIERS, cityById, type City } from '../engine/data'
import { Compare } from './parts'
import { money, pct, short } from './format'

const cityRate = (c: City) => (TAXES.cities as Record<string, { rate: number }>)[c.id]?.rate ?? 0
const tax = (c: City) => (TAXES.states as unknown as Record<string, { rate: number }>)[c.state].rate + cityRate(c)
const SORTS = { tier: 'Cost', rent: 'Rent', home: 'Home prices', tax: 'Taxes', pay: 'Pay' } as const
/** Every city you can pick, next to each other. */
export function CityCompare({ value, onPick, here }: { value: string; onPick: (id: string) => void; here?: string }) {
  const [sort, setSort] = useState<keyof typeof SORTS>('tier')
  const by = { tier: (c: City) => c.index, rent: (c: City) => c.rent, home: (c: City) => c.home, tax, pay: (c: City) => -c.pay }[sort]
  return (
    <>
      <div className="chips tight">{(Object.keys(SORTS) as (keyof typeof SORTS)[]).map(k => <button key={k} aria-pressed={k === sort} onClick={() => setSort(k)}>{SORTS[k]}</button>)}</div>
      <Compare head={['City', 'Rent', 'Home', 'Tax', 'Pay']} rows={[...PICKABLE].sort((a, b) => by(a) - by(b)).map(c => ({
        key: c.id, on: c.id === value, onClick: () => onPick(c.id),
        name: <>{c.name}<small>{c.id === here ? 'You live here' : `${CITY_LEVELS[c.level].name} cost`}</small></>,
        cells: [money(c.rent), short(c.home), tax(c) ? pct(tax(c), 1) : 'None', `${c.pay >= 1 ? '+' : ''}${Math.round((c.pay - 1) * 100)}%`],
      }))} />
      <p className="note">Rent is a one-bedroom for a month. Home is the middle price. Tax is income tax, state and city together. Pay is compared with the national average for the same job.</p>
    </>
  )
}
export const cityLine = (id: string) => {
  const c = cityById(id)
  return `${CITY_LEVELS[c.level].name} cost of living. ${money(c.rent)} a month for a one-bedroom, ${short(c.home)} for a middle-priced home${tax(c) ? '' : ', no state income tax'}${cityRate(c) ? `, and a ${pct(cityRate(c), 1)} city income tax` : ''}.`
}
export { TIERS }
