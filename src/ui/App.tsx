import { useEffect, useMemo, useState } from 'react'
import { randomSetup, type Life, type Stats } from '../engine'
import { netWorth } from '../engine/util'
import { cityById } from '../engine/data'
import { gradeName } from '../engine/systems/child'
import { CarArt } from './CarArt'
import { Credits } from './Credits'
import { Challenges, PlateWall, platesFrom, weekly } from './Plates'
import { PLATES } from '../engine/plates'
import { PHOTOS } from '../engine/photos'
import { money, short } from './format'
import { icons } from './icons'
import { PendingSheet } from './PendingSheet'
import { Bar, Page as Whole, Sheet, Sure } from './parts'
import { ArtScreen } from './screens/ArtScreen'
import { ActivitiesScreen } from './screens/ActivitiesScreen'
import { EconomyScreen } from './screens/EconomyScreen'
import { AssetsScreen, GarageScreen, HomesScreen } from './screens/AssetsScreen'
import { CareerScreen } from './screens/CareerScreen'
import { CarPage } from './screens/GarageScreen'
import { DealersScreen, ListingPage, LotScreen } from './screens/LotScreen'
import { AgentScreen, AgentsScreen, HomeListingPage } from './screens/AgentScreen'
import { HousePage } from './screens/HouseScreen'
import { HomeScreen } from './screens/HomeScreen'
import { RentScreen } from './screens/RentScreen'
import { LifeLog } from './screens/LifeLog'
import { FunScreen, GiveScreen, MindScreen } from './screens/MindScreen'
import { BankScreen, GoalsScreen, InvestScreen, LoansScreen, NetWorthScreen } from './screens/MoneyScreen'
import { ChildrenScreen, DatingScreen, PeopleScreen, PersonPage, WeddingScreen } from './screens/PeopleScreen'
import { ImportButton, ProfileScreen, exportLife } from './screens/ProfileScreen'
import { CollegesScreen, SchoolScreen } from './screens/SchoolScreen'
import { SetupScreen } from './screens/Setup'
import { SellScreen, ShoppingScreen } from './screens/ShoppingScreen'
import { SummaryScreen } from './screens/Summary'
import { WorkScreen } from './screens/WorkScreen'
import { fullTitle } from '../engine/systems/tracks'
import { TrackScreen } from './screens/TrackScreen'
import { JobsScreen } from './screens/JobsScreen'
import { LadderScreen, LaddersScreen } from './screens/LadderScreen'
import { EducationScreen } from './screens/EducationScreen'
import { BusinessScreen, GigsScreen, MilitaryScreen, PartTimeScreen, RecruiterScreen, SpecialScreen } from './screens/EarnScreens'
import { Outcome, Pop, useRoll } from './Pop'
import { birthSetup } from '../save/format'
import { newsOf } from '../engine/result'
import { useScreen } from './screen'
import { act, back, begin, go, hush, newSeed, open, told, useGame, viewPast, type Page, type PageId } from './store'

export function App() {
  const g = useGame()
  return (
    <div className="app" onPointerDownCapture={g.toast ? hush : undefined}>
      {g.route === 'title' && <Title />}
      {g.route === 'setup' && <SetupScreen />}
      {g.route === 'art' && <ArtScreen />}
      {g.route === 'play' && g.life && <Play />}
      {g.route === 'past' && g.viewing && (
        <div className="screen">
          <header className="top"><button className="icon" aria-label="Back" onClick={() => viewPast(null)}>{icons.back}</button><h1>{g.viewing.name}</h1></header>
          <SummaryScreen name={g.viewing.name} summary={g.viewing.summary} snapshots={g.viewing.snapshots} life={g.viewing.life} past={g.past} actions={<><button className="go" onClick={() => begin(birthSetup(g.viewing!.life.setup))}>New life, same setup</button><button className="ghost" onClick={() => exportLife(g.viewing!.life)}>Export</button></>} />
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
  const [credits, setCredits] = useState(false)
  const [dare, setDare] = useState(false)
  const [wall, setWall] = useState(false)
  const plates = useMemo(() => platesFrom(past).size, [past])
  const playing = life && !life.dead
  return (
    <div className="screen title">
      <main>
        <div className="poster"><Scene /><CarArt id="240z/base/1972" color="dats_orange_918" /></div>
        <h1>Odometer</h1>
        <p>Careers, money and cars, one year at a time.</p>
        <div className="menu">
          {playing && <button className="go" onClick={() => go('play')}>Continue as {life.first}, {life.age}<small>{where(life)}, {money(netWorth(life))}</small></button>}
          <button className={playing ? 'ghost' : 'go'} onClick={() => (playing ? setAsk(true) : go('setup'))}>New life<small>Start at birth. Everything else is up to you</small></button>
          <button className="ghost" onClick={() => setDare(true)}>This week: {weekly().name}<small>{weekly().text}</small></button>
        </div>
        {past.length > 0 && <section className="past"><h2>Past lives</h2><div className="list">{[...past].sort((a, b) => b.score - a.score).map(p => <button key={p.id} onClick={() => viewPast(p)}><span>{p.name}, {p.age}<small>{p.title}, {short(p.netWorth)}</small></span><b>{p.score}</b></button>)}</div></section>}
        <div className="chips center"><button onClick={() => setWall(true)}>Plates {plates} of {PLATES.length}</button><ImportButton /><button onClick={() => go('art')}>Cars and homes</button><button onClick={() => setAbout(true)}>About</button></div>
      </main>
      {ask && <Sure title="Start over?" yes="Start a new life" text={`${life?.first} ${life?.last} is ${life?.age} and still going. Starting a new life replaces this one once you begin.`} onYes={() => go('setup')} onClose={() => setAsk(false)} />}
      {about && <Sheet title="About" onClose={() => setAbout(false)}>
        <p>All money is in 2027 dollars for your whole life, and investment returns are after inflation. Pay, taxes, tuition and loan rates come from published numbers where we could find them. The rest is our best estimate, and the math is simpler than real life.</p>
        <p>This game is fiction and is not affiliated with, or approved by, any company, school, hospital, store or car maker named in it. Their names belong to them. The people, events and storylines are made up, and so is every organization in a story about fraud, crime, lawsuits or malpractice.</p>
        <p>This is a game, not financial advice. Your saves stay on this device.</p>
        {PHOTOS.length > 0 && <button className="ghost" onClick={() => { setAbout(false); setCredits(true) }}>Photo credits<small>Who took each car photo, and its license</small></button>}
      </Sheet>}
      {dare && <Challenges past={past} playing={playing ? life : null} onClose={() => setDare(false)} />}
      {wall && <Sheet title="Plates" onClose={() => setWall(false)}><PlateWall past={past} /></Sheet>}
      {credits && <Sheet title="Photo credits" onClose={() => setCredits(false)}><Credits /></Sheet>}
    </div>
  )
}

const STATS: { key: keyof Stats; label: string; icon: keyof typeof icons }[] = [
  { key: 'happiness', label: 'Happiness', icon: 'happiness' }, { key: 'health', label: 'Health', icon: 'health' }, { key: 'smarts', label: 'Smarts', icon: 'smarts' }, { key: 'looks', label: 'Looks', icon: 'looks' },
]
/** A bar that slides to its new spot, with how far it went. */
function Stat({ s, value, away }: { s: (typeof STATS)[number]; value: number; away: boolean }) {
  const { now, by } = useRoll(Math.round(value), away)
  const n = Math.round(now)
  return <div className={`stat ${s.key}${n < 25 ? ' low' : ''}`} role="img" aria-label={`${s.label} ${n} of 100`}>{icons[s.icon]}<span>{s.label}</span><Bar value={now} /><b>{n}{Math.round(by) !== 0 && <em key={value} className={by > 0 ? 'good' : 'bad'}>{by > 0 ? '+' : ''}{Math.round(by)}</em>}</b></div>
}
function Wallet({ life, away }: { life: Life; away: boolean }) {
  const { now: cash, by } = useRoll(life.money.cash, away)
  const { now: net } = useRoll(netWorth(life), away)
  return (
    <button aria-label="Open your money" className="net" onClick={() => open('assets')}>
      <strong className={Math.abs(by) < 1 ? '' : by > 0 ? 'up' : 'down'}>{cash < 1e6 ? money(cash) : short(cash)}</strong>
      <small>Net worth <span className={net < 0 ? 'bad' : ''}>{Math.abs(net) < 1e5 ? money(net) : short(net)}</span></small>
    </button>
  )
}
/** The main screen: who you are, the log, five things to tap and four bars. Everything else opens on top of it. */
function Play() {
  const { life: maybe, past, stack, pop, result, news, telling } = useGame()
  const { wide } = useScreen()
  const life = maybe!
  // Esc goes back one step, the way it does everywhere else on a laptop. A sheet or a pop-up handles its own
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && stack.length && !document.querySelector('.veil')) back() }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [stack.length])
  if (life.dead) {
    return (
      <div className="screen">
        <SummaryScreen name={`${life.first} ${life.last}`} summary={life.dead} snapshots={life.snapshots} life={life} past={past} actions={<><button className="go" onClick={() => begin(birthSetup(life.setup))}>{life.setup.challenge ? 'Try it again' : 'New life, same setup'}</button><button className="ghost" onClick={() => begin(randomSetup(newSeed()))}>Random life</button><button className="ghost last" onClick={() => go('title')}>Main menu</button></>} />
      </div>
    )
  }
  const page = stack[stack.length - 1]
  const away = (!!page && !wide) || !!result
  const student = !!life.edu.k12 || !!life.edu.current
  const spot = (id: PageId, icon: keyof typeof icons, label: string) => <button aria-current={stack[0]?.id === id || undefined} onClick={() => open(id)}>{icons[icon]}<span>{label}</span></button>
  return (
    <div className="screen play">
      <div className="main" inert={!!page && !wide} onPointerDownCapture={telling ? told : undefined}>
        <header className="who">
          <button aria-label="Open your profile" onClick={() => open('profile')}><strong>{life.first} {life.last}, {life.age}</strong><small>{where(life)}</small><small>{cityById(life.city).name}</small></button>
          <Wallet life={life} away={away} />
        </header>
        <LifeLog life={life} />
        <footer className="deck">
          <nav>
            {student || life.age < 14 ? spot('career', 'school', 'School') : spot('career', 'career', 'Career')}
            {spot('assets', 'assets', 'Assets')}
            <button className="age" aria-label={`Age up to ${life.age + 1}`} onClick={() => act({ t: 'age' })}>{icons.plus}<span>Age</span></button>
            {spot('people', 'people', 'People')}
            {spot('activities', 'activities', 'Activities')}
          </nav>
          <div className="stats" role="group" aria-label="Your stats">
            {STATS.map(s => <Stat key={`${life.id}${s.key}`} s={s} value={life.stats[s.key]} away={away} />)}
          </div>
        </footer>
      </div>
      {page ? <div className="cover" key={stack.length === 1 ? page.id : 'deep'}><Opened life={life} page={page} /></div>
        : wide && <aside className="cover rest" key="rest"><Opened life={life} page={{ id: 'assets' }} /></aside>}
      {result ? <Outcome key={life.history.length} r={result} /> : news !== null ? <Outcome key={`n${news}`} r={newsOf(life, news)} news /> : pop ? <Pop key={`${pop.head}${life.age}`} big={pop} /> : !telling && life.pending.length > 0 && <PendingSheet life={life} />}
    </div>
  )
}

/** One line on where you are right now. */
export function where(life: Life): string {
  const { edu, career, age } = life
  if (edu.k12) return `${gradeName(age)}, ${edu.k12.name}`
  if (age < 5) return age < 1 ? 'Newborn' : age < 3 ? 'Toddler' : 'Too young for school'
  if (edu.current) return edu.current.schoolName
  return career.job ? fullTitle(life) : career.retired ? 'Retired' : age < 18 ? 'Left school' : 'Out of work'
}
const PlatesPage = () => <Whole title="Plates"><PlateWall past={useGame().past} /></Whole>
function Opened({ life, page }: { life: Life; page: Page }) {
  switch (page.id) {
    case 'career': return <CareerScreen life={life} />
    case 'assets': return <AssetsScreen life={life} />
    case 'people': return <PeopleScreen life={life} />
    case 'person': return <PersonPage life={life} id={page.arg} />
    case 'dating': return <DatingScreen life={life} />
    case 'wedding': return <WeddingScreen life={life} />
    case 'children': return <ChildrenScreen life={life} />
    case 'activities': return <ActivitiesScreen life={life} />
    case 'plates': return <PlatesPage />
    case 'profile': return <ProfileScreen life={life} />
    case 'school': return <SchoolScreen life={life} />
    case 'education': return <EducationScreen life={life} />
    case 'colleges': return <CollegesScreen life={life} kind={page.arg} />
    case 'work': return <WorkScreen life={life} />
    case 'track': return <TrackScreen life={life} />
    case 'jobs': return <JobsScreen life={life} />
    case 'ladders': return <LaddersScreen life={life} />
    case 'ladder': return <LadderScreen life={life} id={page.arg!} />
    case 'parttime': return <PartTimeScreen life={life} />
    case 'gigs': return <GigsScreen life={life} />
    case 'recruiter': return <RecruiterScreen life={life} />
    case 'military': return <MilitaryScreen life={life} />
    case 'business': return <BusinessScreen life={life} id={page.arg} />
    case 'special': return <SpecialScreen />
    case 'garage': return <GarageScreen life={life} />
    case 'homes': return <HomesScreen life={life} />
    case 'networth': return <NetWorthScreen life={life} />
    case 'economy': return <EconomyScreen life={life} />
    case 'bank': return <BankScreen life={life} />
    case 'invest': return <InvestScreen life={life} />
    case 'loans': return <LoansScreen life={life} />
    case 'goals': return <GoalsScreen life={life} />
    case 'shopping': return <ShoppingScreen life={life} />
    case 'dealers': return <DealersScreen life={life} />
    case 'dealer': return <LotScreen life={life} id={page.arg} />
    case 'listing': return <ListingPage life={life} id={page.arg} />
    case 'rent': return <RentScreen life={life} />
    case 'agents': return <AgentsScreen life={life} />
    case 'agent': return <AgentScreen life={life} id={page.arg} />
    case 'homelisting': return <HomeListingPage life={life} id={page.arg} />
    case 'house': return <HousePage life={life} id={page.arg} />
    case 'sell': return <SellScreen life={life} />
    case 'car': return <CarPage life={life} id={page.arg} />
    case 'home': return <HomeScreen life={life} />
    case 'mind': return <MindScreen life={life} />
    case 'fun': return <FunScreen life={life} />
    case 'give': return <GiveScreen life={life} />
  }
}
