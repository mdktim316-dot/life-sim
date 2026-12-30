import { planKids } from '../../engine/systems/kids'
import { lockOn } from '../../engine/locks'
import type { Life } from '../../engine'
import { carName, cityById } from '../../engine/data'
import { carsValue, firmValue, homesValue, invested, netWorth, totalDebt } from '../../engine/util'
import { CarArt } from '../CarArt'
import { HomePic } from '../HomeArt'
import { Locked, MenuRow, Page, Row, Section } from '../parts'
import { Lifestyles, YearAhead } from '../Budget'
import { ownsBudget } from '../../engine/systems/budget'
import { icons } from '../icons'
import { money, plural, short } from '../format'
import { allFirms, firmCount } from '../../engine/firms'
import { open } from '../store'
import { parentsNow } from '../../engine/systems/folks'
import { firmRows } from './FirmScreen'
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
        {life.garage.slice(0, 4).map(c => <MenuRow key={c.id} sub title={carName(c.modelId)} note={`${Math.round(c.miles / 1000)}k miles`} right={short(c.value)} onClick={() => open('car', c.id)} />)}
        <MenuRow icon={icons.home} title="Homes" note={life.homes.length ? `${plural(life.homes.length, 'home')}, ${money(homesValue(life))}` : RENTING[life.housing].replace(/\.$/, '')} onClick={() => open('homes')} />
        {!life.homes.length && life.age >= 18 && (life.housing === 'alone' || life.housing === 'roommates') && <MenuRow sub title="The place you rent" note={RENTING[life.housing].replace(/\.$/, '')} onClick={() => open('home')} />}
        {life.homes.slice(0, 5).map(h => <MenuRow key={h.id} sub title={h.name} note={h.issue ? 'Needs a repair' : useWord(h)} right={short(h.value)} onClick={() => open('house', h.id)} />)}
        {firmCount(life) > 0 && <MenuRow icon={icons.gavel} title={firmCount(life) > 1 ? 'Businesses' : 'Business'} note={`${firmCount(life) > 1 ? plural(firmCount(life), 'business', 'businesses') : allFirms(life)[0].job.employer.replace(/^[a-z]/, c => c.toUpperCase())}, ${money(firmValue(life))}`} onClick={() => (firmCount(life) > 1 ? open('holding') : open('firm'))} />}
        {!firmCount(life) && <Locked life={life} id="business" icon={icons.gavel} />}
        {firmCount(life) > 1 && firmRows(life, true)}
        {firmCount(life) > 1 && firmRows(life)}
        <MenuRow icon={icons.bank} title="Bank" note={`${money(m.cash)} in cash${m.card > 0 ? `, ${money(m.card)} on the card` : ''}`} onClick={() => open('bank')} />
        {!ownsBudget(life) && <Locked life={life} id="budget" icon={icons.scales} />}
        {!lockOn(life, 'invest') ? <MenuRow icon={icons.money} title="Investments" note={invested(life) > 0 ? money(invested(life)) : 'Nothing invested yet'} onClick={() => open('invest')} /> : <Locked life={life} id="invest" icon={icons.money} />}
        {!lockOn(life, 'college529') ? <MenuRow icon={icons.school} title="529 college plans" note={`${money(planKids(life).reduce((a, p) => a + p.kid!.fund, 0))} for ${plural(planKids(life).length, 'child', 'children')}`} onClick={() => open('invest', planKids(life)[0].id)} /> : <Locked life={life} id="college529" icon={icons.school} />}
        {!lockOn(life, 'loans') || totalDebt(life) > 0 ? <MenuRow icon={icons.loan} title="Loans" note={totalDebt(life) > 0 ? `${money(totalDebt(life))} owed` : 'You owe nothing'} onClick={() => open('loans')} /> : <Locked life={life} id="loans" icon={icons.loan} />}
        <MenuRow icon={icons.chart} title="Net worth" note={money(netWorth(life))} onClick={() => open('networth')} />
        <MenuRow icon={icons.trend} title="Economy" note={economyNote(life)} onClick={() => open('economy')} />
        {!lockOn(life, 'goals') ? <MenuRow icon={icons.goal} title="Goals" note={goals ? `${plural(goals, 'goal')} set` : 'Pick a number and an age'} onClick={() => open('goals')} /> : <Locked life={life} id="goals" icon={icons.goal} />}
      </nav>
      {!!m.trust && <Section title="Waiting for you"><Row label="In a trust" note={`Left by your ${life.setup.from?.role ?? 'family'}. Yours when you turn 18`} value={money(m.trust)} /></Section>}
    </Page>
  )
}

/** Your parents' home and cars. They are theirs, so nothing here counts as yours. */
function FamilyCars({ life }: { life: Life }) {
  if (!life.folks || !parentsNow(life).length) return null
  return <Section title="Your family's cars"><div className="lot">{life.folks.cars.map((c, i) => <div className="theirs" key={i}><CarArt id={c.id} color={c.color} condition={80} accidents={0} seed={`folks${i}`} /><span><b>{carName(c.id)}</b><small>{c.from ? `Since you were ${c.from}` : 'Since before you were born'}</small></span></div>)}</div></Section>
}
function FamilyHome({ life }: { life: Life }) {
  const f = life.folks
  if (!f || !parentsNow(life).length) return null
  const years = (from: number, to: number) => (from === to ? `Age ${from}` : from ? `Age ${from} to ${to}` : `Until you were ${to}`)
  return (
    <Section title="Your family's home">
      <Row label={f.home.name} note={`${f.home.hood}, ${cityById(life.setup.city).name}. ${f.home.from ? `Since you were ${f.home.from}` : 'Since before you were born'}`} value={f.home.own ? money(Math.round(f.home.value / 1000) * 1000) : 'Rented'} />
      {[...f.was].reverse().map((h, i) => <Row key={i} label={h.name} note={`${h.hood}. ${years(h.from, h.to)}`} value={h.own ? 'Owned' : 'Rented'} />)}
    </Section>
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
      <FamilyCars life={life} />
      <nav className="menulist flat">{!lockOn(life, 'browsecars') ? <MenuRow icon={icons.shopping} title="Browse cars" note="Every dealer in town" onClick={() => open('dealers')} /> : <Locked life={life} id="browsecars" icon={icons.shopping} />}</nav>
      {old.length > 0 && <Section title="Cars you used to have">{[...old].reverse().map((c, i) => <Row key={i} label={carName(c.modelId)} note={`${c.from === c.to ? `Age ${c.from}` : `Age ${c.from} to ${c.to}`}. ${c.why}`} value={c.sold ? money(c.sold) : 'Nothing back'} />)}</Section>}
    </Page>
  )
}

export function HomesScreen({ life }: { life: Life }) {
  return (
    <Page title="Homes" aside={life.homes.length ? money(homesValue(life)) : undefined}>
      {life.homes.length > 0 && <div className="lot">{life.homes.map(h => <button key={h.id} onClick={() => open('house', h.id)}><HomePic h={h} /><span><b>{h.name}</b><small>{h.issue ? 'Needs a repair' : useWord(h)}{h.city !== life.city ? `, ${cityById(h.city).name}` : ''}</small></span><strong>{money(h.value)}</strong></button>)}</div>}
      <p className="note pad">{life.homes.length ? 'Tap a home to renovate, refinance, rent out, sell or give it away.' : RENTING[life.housing]}</p>
      <FamilyHome life={life} />
      <nav className="menulist flat">{!lockOn(life, 'browsehomes') ? <MenuRow icon={icons.shopping} title="Browse homes" note={`Every agent in ${cityById(life.city).name}`} onClick={() => open('agents')} /> : <Locked life={life} id="browsehomes" icon={icons.shopping} />}</nav>
      <nav className="menulist flat">{!lockOn(life, 'home') ? <MenuRow icon={icons.tower} title="Where you live" note="Rent, move out or change cities" onClick={() => open('home')} /> : <Locked life={life} id="home" icon={icons.tower} />}</nav>
      {life.pastHomes.length > 0 && <Section title="Homes you used to have">{[...life.pastHomes].reverse().map((h, i) => <Row key={i} label={h.name} note={`${h.from === h.to ? `Age ${h.from}` : `Age ${h.from} to ${h.to}`}. ${h.why}`} value={h.sold ? money(h.sold) : 'Nothing back'} />)}</Section>}
    </Page>
  )
}
