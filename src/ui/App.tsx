import { useEffect, useState } from 'react'
import { randomSetup, type Life, type Stats } from '../engine'
import { netWorth } from '../engine/util'
import { cityById } from '../engine/data'
import { gradeName } from '../engine/systems/child'
import { AboutScreen, SettingsScreen, Stand, Title } from './Front'
import { PlateWall } from './Plates'
import { money, short } from './format'
import { icons } from './icons'
import { PendingSheet } from './PendingSheet'
import { Feedback } from './Feedback'
import { Bar, MenuRow, Page as Whole, Sheet } from './parts'
import { DeleteLife, LivesScreen } from './screens/LivesScreen'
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
import { HoodScreen, HoodsScreen } from './screens/HoodScreen'
import { LifeLog } from './screens/LifeLog'
import { FunScreen, GiveScreen, MindScreen } from './screens/MindScreen'
import { BankScreen, GoalsScreen, InvestScreen, LoansScreen, NetWorthScreen } from './screens/MoneyScreen'
import { ChildrenScreen, DatingScreen, PeopleScreen, PersonPage, WeddingScreen } from './screens/PeopleScreen'
import { ProfileScreen, exportLife } from './screens/ProfileScreen'
import { CollegesScreen, SchoolScreen } from './screens/SchoolScreen'
import { SocialScreen } from './screens/SocialScreen'
import { RecruitScreen, TeamScreen } from './screens/TeamScreen'
import { AeroJobs, AeroScreen } from './screens/AeroScreen'
import { CoachScreen } from './screens/CoachScreen'
import { ProScreen, RoadScreen } from './screens/ProScreen'
import { playing } from '../engine/systems/pro'
import { SetupScreen } from './screens/Setup'
import { SellScreen, ShoppingScreen } from './screens/ShoppingScreen'
import { SummaryScreen } from './screens/Summary'
import { FirmScreen } from './screens/FirmScreen'
import { ContactScreen, ContactsScreen, CrewScreen, StaffPlaceScreen, StafferScreen } from './screens/CrewScreen'
import { DealScreen, FundScreen } from './screens/FundScreen'
import { PartnersScreen } from './screens/PartnersScreen'
import { FormScreen } from './screens/FormScreen'
import { HoldingScreen } from './screens/HoldingScreen'
import { BooksScreen, SellFirmScreen } from './screens/BooksScreen'
import { WorkScreen } from './screens/WorkScreen'
import { fullTitle } from '../engine/systems/tracks'
import { ResumeScreen } from './screens/ResumeScreen'
import { InternScreen } from './screens/InternScreen'
import { TrackScreen } from './screens/TrackScreen'
import { JobsScreen } from './screens/JobsScreen'
import { LadderScreen, LaddersScreen } from './screens/LadderScreen'
import { EducationScreen } from './screens/EducationScreen'
import { BusinessScreen, GigsScreen, MilitaryScreen, PartTimeScreen, RecruiterScreen, SpecialScreen } from './screens/EarnScreens'
import { Outcome, Pop, useRoll } from './Pop'
import { Again } from './Family'
import { CrashCard, Guard } from './Crash'
import type { PastLife } from '../save/format'
import { newsOf } from '../engine/result'
import { useScreen } from './screen'
import { TipCard } from './TipCard'
import { refresh, useUpdate } from './update'
import { pointsAt } from './tips'
import { act, back, begin, broke, go, hush, newSeed, open, saveAnd, starPast, tipNow, told, useGame, viewPast, visit, type Page, type PageId } from './store'

export function App() {
  const g = useGame()
  return (
    <div className="app" onPointerDownCapture={g.toast ? hush : undefined}>
      <UpdateBar busy={!g.crash && g.route === 'play' && (g.telling || !!g.result || !!g.pop || g.news !== null || g.due.length > 0 || !!g.life?.pending.length)} />
      {g.crash ? <CrashCard crash={g.crash} /> : <Guard onBreak={broke}>
      {g.route === 'title' && <Title />}
      {g.route === 'setup' && <SetupScreen />}
      {g.route === 'about' && <AboutScreen />}
      {g.route === 'settings' && <SettingsScreen />}
      {g.route === 'plates' && <Stand title="Plates"><PlateWall past={g.past} /></Stand>}
      {g.route === 'lives' && <LivesScreen />}
      {g.route === 'art' && <ArtScreen />}
      {g.route === 'play' && g.life && <Play />}
      {g.route === 'past' && g.viewing && <Finished p={g.past.find(p => p.id === g.viewing!.id) ?? g.viewing} past={g.past} />}
      </Guard>}
      {g.toast && <div className="toast" role="status">{g.toast}</div>}
    </div>
  )
}

/** A new version is on the phone. It sits above the page, so a choice or a pop-up always covers it, and it never does anything until it is tapped. */
function UpdateBar({ busy }: { busy: boolean }) {
  const [going, setGoing] = useState(false)
  if (!useUpdate()) return null
  return <aside className="update" role="status"><span>Update ready</span><button disabled={busy || going} onClick={() => { setGoing(true); refresh() }}>{going ? 'Saving' : 'Refresh'}</button></aside>
}

/** One finished life, opened from the record book. */
function Finished({ p, past }: { p: PastLife; past: PastLife[] }) {
  const [ask, setAsk] = useState(false)
  return (
    <div className="screen">
      <header className="top"><button className="icon" aria-label="Back" onClick={() => viewPast(null)}>{icons.back}</button><h1>{p.name}</h1><button className="icon star" aria-pressed={!!p.fav} aria-label={p.fav ? 'Unstar this life' : 'Star this life'} onClick={() => starPast(p.id)}>{icons.star}</button></header>
      <SummaryScreen name={p.name} summary={p.summary} snapshots={p.snapshots} life={p.life} past={past} actions={<><Again life={p.life} /><button className="ghost" onClick={() => exportLife(p.life)}>Export</button></>} end={<div className="exits"><button className="link danger" onClick={() => setAsk(true)}>Delete this life</button></div>} />
      {ask && <DeleteLife r={p} onClose={() => setAsk(false)} onGone={() => viewPast(null)} />}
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
  const { life: maybe, past, stack, pop, result, news, telling, held } = useGame()
  const [menu, setMenu] = useState(false)
  const [tell, setTell] = useState(false)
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
        <SummaryScreen name={`${life.first} ${life.last}`} summary={life.dead} snapshots={life.snapshots} life={life} past={past} actions={<><Again life={life} /><button className="ghost" onClick={() => begin(randomSetup(newSeed()))}>Random life</button><button className="ghost last" onClick={() => go('title')}>Stop here</button></>} />
      </div>
    )
  }
  const page = stack[stack.length - 1]
  const away = (!!page && !wide) || !!result
  const tip = tipNow()
  const student = !!life.edu.k12 || !!life.edu.current
  const spot = (id: PageId, icon: keyof typeof icons, label: string) => <button aria-current={stack[0]?.id === id || undefined} onClick={() => open(id)}>{icons[icon]}<span>{label}</span></button>
  return (
    <div className="screen play">
      <div className="main" data-tip={tip ? pointsAt(tip.id) : undefined} inert={!!page && !wide} onPointerDownCapture={telling ? told : undefined}>
        <header className="who">
          <button className="icon" aria-label="Menu" onClick={() => setMenu(true)}>{icons.menu}</button>
          <button aria-label="Open your profile" onClick={() => open('profile')}><strong>{life.first} {life.last}, {life.age}</strong><small>{where(life)}</small><small>{cityById(life.city).name}</small></button>
          <Wallet life={life} away={away} />
        </header>
        <LifeLog life={life} tip={tip?.id} />
        {tip && <TipCard key={tip.id} tip={tip} />}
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
      {result ? <Outcome key={life.history.length} r={result} /> : news !== null ? <Outcome key={`n${news}`} r={newsOf(life, news)} news /> : pop ? <Pop key={`${pop.head}${life.age}`} big={pop} /> : !telling && life.pending.length > held && <PendingSheet life={life} />}
      {menu && <MainMenu onTell={() => { setMenu(false); setTell(true) }} onClose={() => setMenu(false)} />}
      {tell && <Feedback life={life} onClose={() => setTell(false)} />}
    </div>
  )
}

/** One tap from the main screen. The life is saved before anything leaves it. */
function MainMenu({ onTell, onClose }: { onTell: () => void; onClose: () => void }) {
  const { storage } = useGame()
  return (
    <Sheet title="Menu" onClose={onClose}>
      <nav className="menulist flat">
        <MenuRow icon={icons.home} title="Main menu" note={storage ? 'This life is saved first' : 'This browser is not saving. Export a copy first'} onClick={() => saveAnd(() => go('title'))} />
        <MenuRow icon={icons.gear} title="Settings" note="Saves, tips and import" onClick={() => saveAnd(() => visit('settings'))} />
        <MenuRow icon={icons.book} title="Send feedback" note="Something wrong, confusing or boring" onClick={onTell} />
      </nav>
    </Sheet>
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
    case 'social': return <SocialScreen life={life} />
    case 'team': return <TeamScreen life={life} />
    case 'pro': return <ProScreen life={life} />
    case 'aero': return <AeroScreen life={life} />
    case 'aerojobs': return <AeroJobs life={life} path={page.arg!} />
    case 'coach': return <CoachScreen life={life} />
    case 'road': return <RoadScreen life={life} />
    case 'recruit': return <RecruitScreen life={life} />
    case 'education': return <EducationScreen life={life} />
    case 'colleges': return <CollegesScreen life={life} kind={page.arg} />
    case 'work': return playing(life) ? <ProScreen life={life} /> : <WorkScreen life={life} />
    case 'resume': return <ResumeScreen life={life} />
    case 'interns': return <InternScreen life={life} />
    case 'track': return <TrackScreen life={life} />
    case 'jobs': return <JobsScreen life={life} />
    case 'ladders': return <LaddersScreen life={life} />
    case 'ladder': return <LadderScreen life={life} id={page.arg!} />
    case 'parttime': return <PartTimeScreen life={life} />
    case 'gigs': return <GigsScreen life={life} />
    case 'recruiter': return <RecruiterScreen life={life} />
    case 'military': return <MilitaryScreen life={life} />
    case 'business': return <BusinessScreen life={life} id={page.arg} />
    case 'firm': return <FirmScreen life={life} id={page.arg} />
    case 'fund': return <FundScreen life={life} at={page.arg} />
    case 'deal': return <DealScreen life={life} id={page.arg} />
    case 'partners': return <PartnersScreen life={life} id={page.arg} />
    case 'crew': return <CrewScreen life={life} id={page.arg} />
    case 'staffplace': return <StaffPlaceScreen life={life} arg={page.arg} />
    case 'staffer': return <StafferScreen life={life} arg={page.arg} />
    case 'contacts': return <ContactsScreen life={life} />
    case 'contact': return <ContactScreen life={life} id={page.arg} />
    case 'bizform': return <FormScreen life={life} id={page.arg} />
    case 'holding': return <HoldingScreen life={life} />
    case 'books': return <BooksScreen life={life} id={page.arg} />
    case 'sellfirm': return <SellFirmScreen life={life} id={page.arg} />
    case 'special': return <SpecialScreen life={life} />
    case 'garage': return <GarageScreen life={life} />
    case 'homes': return <HomesScreen life={life} />
    case 'networth': return <NetWorthScreen life={life} />
    case 'economy': return <EconomyScreen life={life} />
    case 'bank': return <BankScreen life={life} />
    case 'invest': return <InvestScreen life={life} kid={page.arg} />
    case 'loans': return <LoansScreen life={life} />
    case 'goals': return <GoalsScreen life={life} />
    case 'shopping': return <ShoppingScreen life={life} />
    case 'dealers': return <DealersScreen life={life} />
    case 'dealer': return <LotScreen life={life} id={page.arg} />
    case 'listing': return <ListingPage life={life} id={page.arg} />
    case 'rent': return <HoodsScreen life={life} />
    case 'hood': return <HoodScreen life={life} id={page.arg} />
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
