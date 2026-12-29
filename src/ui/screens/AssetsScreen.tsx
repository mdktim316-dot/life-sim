import type { Life } from '../../engine'
import { careerById, carName, cityById } from '../../engine/data'
import { carsValue, firmValue, homesValue, invested, netWorth, totalDebt } from '../../engine/util'
import { CarArt } from '../CarArt'
import { HomePic } from '../HomeArt'
import { MenuRow, Page, Row, Section } from '../parts'
import { Lifestyles, YearAhead } from '../Budget'
import { ownsBudget } from '../../engine/systems/budget'
import { icons } from '../icons'
import { money, plural } from '../format'
import { open } from '../store'
import { economyNote } from './EconomyScreen'
import { parking } from './GarageScreen'
import { useWord } from './HouseScreen'

const RENTING = { parents: 'You live with your family.', campus: 'You live on campus.', roommates: 'You rent with roommates.', alone: 'You rent an apartment.', barracks: 'You live on base.', own: '', couch: 'You sleep on a couch.', homeless: 'You have nowhere to live.' }

/** Everything you own and owe, one line each. */
export function AssetsScreen({ life }: { life: Life }) {
  const m = life.money
  const goals = m.goals.filter(g => g.status === 'open').length
  return (
    <Page title="Assets">
      {ownsBudget(life) && <><Lifestyles life={life} /><YearAhead life={life} /></>}
      <nav className="menulist">
        <MenuRow icon={icons.car} title="Cars" note={life.garage.length ? `${plural(life.garage.length, 'car')}, ${money(carsValue(life))}` : 'None yet'} onClick={() => open('garage')} />
        <MenuRow icon={icons.home} title="Homes" note={life.homes.length ? `${plural(life.homes.length, 'home')}, ${money(homesValue(life))}` : RENTING[life.housing].replace(/\.$/, '')} onClick={() => open('homes')} />
        {life.career.job && careerById(life.career.job.careerId).selfEmployed && <MenuRow icon={icons.gavel} title="Business" note={`${life.career.job.employer.replace(/^[a-z]/, c => c.toUpperCase())}, ${money(firmValue(life))}`} onClick={() => open('work')} />}
        <MenuRow icon={icons.bank} title="Bank" note={`${money(m.cash)} in cash${m.card > 0 ? `, ${money(m.card)} on the card` : ''}`} onClick={() => open('bank')} />
        {life.age >= 18 && <MenuRow icon={icons.money} title="Investments" note={invested(life) > 0 ? money(invested(life)) : 'Nothing invested yet'} onClick={() => open('invest')} />}
        {(life.age >= 18 || totalDebt(life) > 0) && <MenuRow icon={icons.loan} title="Loans" note={totalDebt(life) > 0 ? `${money(totalDebt(life))} owed` : 'You owe nothing'} onClick={() => open('loans')} />}
        {life.age >= 9 && <MenuRow icon={icons.chart} title="Net worth" note={money(netWorth(life))} onClick={() => open('networth')} />}
        {life.age >= 12 && <MenuRow icon={icons.trend} title="Economy" note={economyNote(life)} onClick={() => open('economy')} />}
        {life.age >= 16 && <MenuRow icon={icons.goal} title="Goals" note={goals ? `${plural(goals, 'goal')} set` : 'Pick a number and an age'} onClick={() => open('goals')} />}
      </nav>
      {!!m.trust && <Section title="Waiting for you"><Row label="In a trust" note={`Left by your ${life.setup.from?.role ?? 'family'}. Yours when you turn 18`} value={money(m.trust)} /></Section>}
    </Page>
  )
}

export function GarageScreen({ life }: { life: Life }) {
  const old = life.pastCars
  return (
    <Page title="Cars" aside={life.garage.length ? money(carsValue(life)) : undefined}>
      {life.garage.length > 0 && <div className="lot">{life.garage.map(c => {
        return <button key={c.id} onClick={() => open('car', c.id)}><CarArt id={c.modelId} color={c.color} condition={c.condition} accidents={c.accidents} seed={c.id} work={c.work} /><span><b>{carName(c.modelId)}</b><small>{Math.round(c.miles / 1000)}k miles{c.loanId ? ', financed' : ''}</small></span><strong>{money(c.value)}</strong></button>
      })}</div>}
      <p className="note pad">{life.garage.length ? `${parking(life)}. Tap a car to maintain, upgrade, sell or give it away.` : life.age < 16 ? 'You ride in the back seat for now.' : 'No car. You get around on buses, rides and favors.'}</p>
      {life.age >= 16 && <nav className="menulist flat"><MenuRow icon={icons.shopping} title="Browse cars" note="Every dealer in town" onClick={() => open('dealers')} /></nav>}
      {old.length > 0 && <Section title="Cars you used to have">{[...old].reverse().map((c, i) => <Row key={i} label={carName(c.modelId)} note={`${c.from === c.to ? `Age ${c.from}` : `Age ${c.from} to ${c.to}`}. ${c.why}`} value={c.sold ? money(c.sold) : 'Nothing back'} />)}</Section>}
    </Page>
  )
}

export function HomesScreen({ life }: { life: Life }) {
  return (
    <Page title="Homes" aside={life.homes.length ? money(homesValue(life)) : undefined}>
      {life.homes.length > 0 && <div className="lot">{life.homes.map(h => <button key={h.id} onClick={() => open('house', h.id)}><HomePic h={h} /><span><b>{h.name}</b><small>{h.issue ? 'Needs a repair' : useWord(h)}{h.city !== life.city ? `, ${cityById(h.city).name}` : ''}</small></span><strong>{money(h.value)}</strong></button>)}</div>}
      <p className="note pad">{life.homes.length ? 'Tap a home to renovate, refinance, rent out, sell or give it away.' : RENTING[life.housing]}</p>
      {life.age >= 16 && <nav className="menulist flat"><MenuRow icon={icons.shopping} title="Browse homes" note={`Every agent in ${cityById(life.city).name}`} onClick={() => open('agents')} /></nav>}
      {life.age >= 18 && <nav className="menulist flat"><MenuRow icon={icons.tower} title="Where you live" note="Rent, move out or change cities" onClick={() => open('home')} /></nav>}
      {life.pastHomes.length > 0 && <Section title="Homes you used to have">{[...life.pastHomes].reverse().map((h, i) => <Row key={i} label={h.name} note={`${h.from === h.to ? `Age ${h.from}` : `Age ${h.from} to ${h.to}`}. ${h.why}`} value={h.sold ? money(h.sold) : 'Nothing back'} />)}</Section>}
    </Page>
  )
}
