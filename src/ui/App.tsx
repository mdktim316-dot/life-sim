import { useState } from 'react'
import type { Life } from '../engine'
import { netWorth } from '../engine/util'
import { gradeName } from '../engine/systems/child'
import { CarArt } from './CarArt'
import { money, short } from './format'
import { icons } from './icons'
import { PendingSheet } from './PendingSheet'
import { Sheet, Sure } from './parts'
import { ActionsScreen } from './screens/ActionsScreen'
import { AssetsScreen } from './screens/AssetsScreen'
import { CarPage } from './screens/GarageScreen'
import { DealersScreen, ListingPage, LotScreen } from './screens/LotScreen'
import { AgentScreen, AgentsScreen, HomeListingPage } from './screens/AgentScreen'
import { HousePage } from './screens/HouseScreen'
import { HomeScreen } from './screens/HomeScreen'
import { LifeScreen } from './screens/LifeScreen'
import { GiveScreen, MindScreen } from './screens/MindScreen'
import { MoneyScreen } from './screens/MoneyScreen'
import { PeopleScreen } from './screens/PeopleScreen'
import { ImportButton, ProfileScreen, exportLife } from './screens/ProfileScreen'
import { CollegesScreen, SchoolScreen } from './screens/SchoolScreen'
import { SetupScreen } from './screens/Setup'
import { SellScreen, ShoppingScreen } from './screens/ShoppingScreen'
import { SummaryScreen } from './screens/Summary'
import { CareersScreen, JobsScreen, WorkScreen } from './screens/WorkScreen'
import { birthSetup } from '../save/format'
import { begin, go, hush, open, showTab, useGame, viewPast, type Page, type Tab } from './store'

export function App() {
  const g = useGame()
  return (
    <div className="app" onPointerDownCapture={g.toast ? hush : undefined}>
      {g.route === 'title' && <Title />}
      {g.route === 'setup' && <SetupScreen />}
      {g.route === 'play' && g.life && <Play />}
      {g.route === 'past' && g.viewing && (
        <div className="screen">
          <header className="top"><button className="icon" aria-label="Back" onClick={() => viewPast(null)}>{icons.back}</button><h1>{g.viewing.name}</h1></header>
          <SummaryScreen name={g.viewing.name} summary={g.viewing.summary} snapshots={g.viewing.snapshots} actions={<><button className="go" onClick={() => begin(birthSetup(g.viewing!.life.setup))}>New life, same setup</button><button className="ghost" onClick={() => exportLife(g.viewing!.life)}>Export</button></>} />
        </div>
      )}
      {g.toast && <div className="toast" role="status">{g.toast}</div>}
    </div>
  )
}

/** Hills at dusk behind the title. The road stays pinned to the bottom however tall the screen is. */
const Scene = () => (
  <svg className="scene" viewBox="0 0 390 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12302a" /><stop offset=".75" stopColor="#3f7a5c" /></linearGradient></defs>
    <rect x="-200" y="-400" width="800" height="720" fill="url(#dusk)" />
    <circle cx="292" cy="128" r="46" fill="#ffd34d" />
    <path d="M-200 236C-120 176-60 170 10 196c50-54 96-66 150-22 40-34 80-34 124 6 44-24 90-24 146 12l170 40v90h-800Z" fill="#2c5d49" />
    <path d="M-200 262c90-50 170-52 250-18 70-36 140-30 200 2 60-26 130-24 200 6l150 20v50h-800Z" fill="#1d4437" />
    <rect x="-200" y="262" width="800" height="60" fill="#0b0f0e" />
    <path d="M-190 306h790" stroke="#ffd34d" strokeWidth="5" strokeDasharray="46 38" />
  </svg>
)

function Title() {
  const { life, past } = useGame()
  const [ask, setAsk] = useState(false)
  const [about, setAbout] = useState(false)
  const playing = life && !life.dead
  return (
    <div className="screen title">
      <main>
        <div className="poster"><Scene /><CarArt body="mid_engine" color="yellow" /></div>
        <h1>Odometer</h1>
        <p>Careers, money and cars, one year at a time.</p>
        <div className="menu">
          {playing && <button className="go" onClick={() => go('play')}>Continue as {life.first}, {life.age}<small>{where(life)}, {money(netWorth(life))}</small></button>}
          <button className={playing ? 'ghost' : 'go'} onClick={() => (playing ? setAsk(true) : go('setup'))}>New life<small>Start at birth. Everything else is up to you</small></button>
        </div>
        {past.length > 0 && <section className="past"><h2>Past lives</h2><div className="list">{[...past].sort((a, b) => b.score - a.score).map(p => <button key={p.id} onClick={() => viewPast(p)}><span>{p.name}, {p.age}<small>{p.title}, {short(p.netWorth)}</small></span><b>{p.score}</b></button>)}</div></section>}
        <div className="chips center"><ImportButton /><button onClick={() => setAbout(true)}>About</button></div>
      </main>
      {ask && <Sure title="Start over?" yes="Start a new life" text={`${life?.first} ${life?.last} is ${life?.age} and still going. Starting a new life replaces this one once you begin.`} onYes={() => go('setup')} onClose={() => setAsk(false)} />}
      {about && <Sheet title="About" onClose={() => setAbout(false)}>
        <p>All money is in 2027 dollars for your whole life, and investment returns are after inflation. Pay, taxes, tuition and loan rates come from published numbers where we could find them. The rest is our best estimate, and the math is simpler than real life.</p>
        <p>Employers and schools are parodies. People, events and storylines are made up. Car names belong to their makers, who have nothing to do with this game.</p>
        <p>This is a game, not financial advice. Your saves stay on this device.</p>
      </Sheet>}
    </div>
  )
}

function Play() {
  const { life: maybe, tab, stack } = useGame()
  const life = maybe!
  if (life.dead) {
    return (
      <div className="screen">
        <SummaryScreen name={`${life.first} ${life.last}`} summary={life.dead} snapshots={life.snapshots} actions={<><button className="go" onClick={() => begin(birthSetup(life.setup))}>New life, same setup</button><button className="ghost" onClick={() => go('title')}>Main menu</button></>} />
      </div>
    )
  }
  const net = netWorth(life)
  const page = stack[stack.length - 1]
  return (
    <div className="screen">
      {!page && (
        <header className="who">
          <button onClick={() => showTab('you')}><strong>{life.first} {life.last}</strong><small>{where(life)}</small></button>
          <button onClick={() => (life.age >= 9 ? open('money') : showTab('assets'))} className="net"><strong className={net < 0 ? 'bad' : ''}>{Math.abs(net) < 1e6 ? money(net) : short(net)}</strong><small>Net worth</small></button>
        </header>
      )}
      {page ? <Opened life={life} page={page} /> : tab === 'life' ? <LifeScreen life={life} /> : tab === 'assets' ? <AssetsScreen life={life} /> : tab === 'people' ? <PeopleScreen life={life} /> : <ProfileScreen life={life} />}
      <nav className="tabs">
        {TABS.slice(0, 2).map(tabButton)}
        <button className="act" aria-current={page ? 'page' : undefined} onClick={() => open('actions')}><i>{icons.actions}</i><span>Actions</span></button>
        {TABS.slice(2).map(tabButton)}
      </nav>
      {life.pending.length > 0 && <PendingSheet life={life} />}
    </div>
  )
  function tabButton([id, label]: [Tab, string]) {
    return <button key={id} aria-current={!page && tab === id ? 'page' : undefined} onClick={() => showTab(id)}>{icons[id]}<span>{label}</span></button>
  }
}

const TABS: [Tab, string][] = [['life', 'Life'], ['assets', 'Assets'], ['people', 'People'], ['you', 'Profile']]
/** One line on where you are right now. */
export function where(life: Life): string {
  const { edu, career, age } = life
  if (edu.k12) return `${gradeName(age)}, ${edu.k12.name}`
  if (age < 5) return age < 1 ? 'Newborn' : age < 3 ? 'Toddler' : 'Too young for school'
  if (edu.current) return edu.current.schoolName
  return career.job ? career.job.title : career.retired ? 'Retired' : age < 18 ? 'Left school' : 'Out of work'
}
function Opened({ life, page }: { life: Life; page: Page }) {
  switch (page.id) {
    case 'actions': return <ActionsScreen life={life} />
    case 'school': return <SchoolScreen life={life} />
    case 'colleges': return <CollegesScreen life={life} />
    case 'work': return <WorkScreen life={life} />
    case 'jobs': return <JobsScreen life={life} />
    case 'careers': return <CareersScreen life={life} />
    case 'shopping': return <ShoppingScreen life={life} />
    case 'dealers': return <DealersScreen life={life} />
    case 'dealer': return <LotScreen life={life} id={page.arg} />
    case 'listing': return <ListingPage life={life} id={page.arg} />
    case 'agents': return <AgentsScreen life={life} />
    case 'agent': return <AgentScreen life={life} id={page.arg} />
    case 'homelisting': return <HomeListingPage life={life} id={page.arg} />
    case 'house': return <HousePage life={life} id={page.arg} />
    case 'sell': return <SellScreen life={life} />
    case 'car': return <CarPage life={life} id={page.arg} />
    case 'money': return <MoneyScreen life={life} />
    case 'home': return <HomeScreen life={life} />
    case 'mind': return <MindScreen life={life} />
    case 'give': return <GiveScreen life={life} />
    default: return <ActionsScreen life={life} />
  }
}
