import { useState } from 'react'
import type { Life } from '../../engine'
import { balance, careerById, cityById } from '../../engine/data'
import { liveHome } from '../../engine/systems/homes'
import { rentals } from '../../engine/systems/rentals'
import { CityCompare, cityLine } from '../CityCompare'
import { HomePic } from '../HomeArt'
import { MenuRow, Page, Section, Sheet } from '../parts'
import { icons } from '../icons'
import { money } from '../format'
import { act, open } from '../store'
import { useWord } from './HouseScreen'
import { OtherBeds, WhereNow, seeRentals } from './RentScreen'

export function HomeScreen({ life }: { life: Life }) {
  const [move, setMove] = useState(false)
  const mine = liveHome(life)
  const others = life.homes.filter(h => h !== mine)
  const fixed = life.housing === 'campus' || life.housing === 'barracks'
  const low = fixed ? 0 : rentals(life)[0].rent
  return (
    <Page title="Home and city">
      <Section title="Where you live">
        {mine && <div className="lot"><button onClick={() => open('house', mine.id)}><HomePic h={mine} /><span><b>{mine.name}</b><small>You own it and live here</small></span><strong>{money(mine.value)}</strong></button></div>}
        {life.housing === 'campus' && <p className="note">You live on campus. It is part of the cost of school.</p>}
        {life.housing === 'barracks' && <p className="note">Your housing comes with the uniform. It is free and it is loud.</p>}
        {!fixed && !mine && <WhereNow life={life} />}
        <nav className="menulist flat">
          {!fixed && <MenuRow icon={icons.key} title={mine ? 'Rent somewhere else' : 'Neighborhoods and apartments'} note={mine ? `The ${mine.name.replace(/^The /, '')} stays yours, with its bills` : `Rooms from ${money(low)} a month`} onClick={seeRentals} />}
          <MenuRow icon={icons.home} title={life.homes.length ? 'Look at more homes' : 'Buy a home'} note={`Every agent in ${cityById(life.city).name}`} onClick={() => open('agents')} />
        </nav>
        {!fixed && <div className="list"><OtherBeds life={life} /></div>}
      </Section>
      {others.length > 0 && <Section title="Your other homes"><div className="lot">{others.map(h => <button key={h.id} onClick={() => open('house', h.id)}><HomePic h={h} /><span><b>{h.name}</b><small>{useWord(h)}, {cityById(h.city).name}</small></span><strong>{money(h.value)}</strong></button>)}</div></Section>}
      <Section title={cityById(life.city).name}>
        <p className="note">{cityLine(life.city)}</p>
        <button className="ghost gapup" onClick={() => setMove(true)}>Compare cities and move</button>
      </Section>
      {move && <MoveSheet life={life} onClose={() => setMove(false)} />}
    </Page>
  )
}
function MoveSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const [to, setTo] = useState(life.city)
  const job = life.career.job
  const leaves = job && !careerById(job.careerId).selfEmployed && !careerById(job.careerId).anywhere
  return (
    <Sheet title="Compare cities" onClose={onClose} foot={<button className="go" disabled={to === life.city} onClick={() => { if (act({ t: 'move', city: to })) onClose() }}>{to !== life.city ? `Move to ${cityById(to).name}` : 'Pick a city'}</button>}>
      <CityCompare value={to} onPick={setTo} here={life.city} />
      <p className="note">Moving costs about {money(balance(life).housing.moveCost)}{leaves ? ` and means leaving ${job.employer}. To move with a job in hand, look for one there first` : ''}. You see everyone at home less.{life.homes.length ? ' Any home you own stays yours, and you can sell it or rent it out from anywhere.' : ''}</p>
    </Sheet>
  )
}
