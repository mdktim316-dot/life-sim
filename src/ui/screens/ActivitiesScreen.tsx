import { lockOn } from '../../engine/locks'
import type { Life } from '../../engine'
import { cityById } from '../../engine/data'
import { timeLeft } from '../../engine/systems/activities'
import { Locked, MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { open } from '../store'

export const HOUSING = { parents: 'With your family', campus: 'On campus', roommates: 'With roommates', alone: 'Your own apartment', barracks: 'On base', own: 'Your own place', couch: 'On a couch', homeless: 'Nowhere to live' }

/** Shopping, looking after yourself, fun and everything else. What you are too young for is gray, with the age it opens. */
export function ActivitiesScreen({ life }: { life: Life }) {
  const { age } = life
  return (
    <Page title="Activities" aside={age >= 4 ? `${timeLeft(life)} free hours` : undefined}>
      <nav className="menulist">
        {lockOn(life, 'shopping') ? <Locked life={life} id="shopping" icon={icons.shopping} /> : <MenuRow icon={icons.shopping} title="Shopping" note="Cars, homes, sell what you own" onClick={() => open('shopping')} />}
        {lockOn(life, 'mind') ? <Locked life={life} id="mind" icon={icons.mind} /> : <MenuRow icon={icons.mind} title="Mind and Body" note={age < 13 ? 'Read and play' : 'Gym, sleep, therapy, checkups'} onClick={() => open('mind')} />}
        {lockOn(life, 'fun') ? <Locked life={life} id="fun" icon={icons.fun} /> : <MenuRow icon={icons.fun} title="Fun" note={age < 13 ? 'Outside, movies, games' : 'Trips, concerts, movies, games'} onClick={() => open('fun')} />}
        {lockOn(life, 'home') ? <Locked life={life} id="home" icon={icons.home} /> : <MenuRow icon={icons.home} title="Home and city" note={`${HOUSING[life.housing]}, ${cityById(life.city).name}`} onClick={() => open('home')} />}
        {lockOn(life, 'give') ? <Locked life={life} id="give" icon={icons.give} /> : <MenuRow icon={icons.give} title="Give back" note="Volunteer, coach, mentor, donate" onClick={() => open('give')} />}
      </nav>
      {age < 18 && <p className="note pad">{age < 3 ? 'You are a baby. Nap, eat, get carried around. Age up and there will be more to do.' : 'The gray ones say what opens them.'}</p>}
    </Page>
  )
}
