// The only place the engine touches the data files.
import names from '../data/names.json'
import citiesFile from '../data/cities.json'
import taxes from '../data/taxes.json'
import loans from '../data/loans.json'
import schools from '../data/schools.json'
import majorsFile from '../data/majors.json'
import jobs from '../data/jobs.json'
import carsFile from '../data/cars.json'
import paintsFile from '../data/paints.json'
import dealersFile from '../data/dealers.json'
import homesFile from '../data/homes.json'
import people from '../data/people.json'
import family from '../data/family.json'
import loveFile from '../data/love.json'
import meetFile from '../data/meet.json'
import internshipsFile from '../data/internships.json'
import resumeFile from '../data/resume.json'
import interviewsFile from '../data/interviews.json'
import economyFile from '../data/economy.json'
import clubsFile from '../data/clubs.json'
import socialFile from '../data/social.json'
import sportsFile from '../data/sports.json'
import prosFile from '../data/pros.json'
import purseFile from '../data/purse.json'
import rentalsFile from '../data/rentals.json'
import hoodsFile from '../data/hoods.json'
import habitsFile from '../data/habits.json'
import tracksFile from '../data/tracks.json'
import activitiesFile from '../data/activities.json'
import paths from '../data/paths.json'
import normal from '../data/balance/normal.json'
import lifeEvents from '../data/events/life.json'
import workEvents from '../data/events/work.json'
import careerEvents from '../data/events/careers.json'
import moneyEvents from '../data/events/money.json'
import carEvents from '../data/events/cars.json'
import everydayEvents from '../data/events/everyday.json'
import engineeringEvents from '../data/events/engineering.json'
import childhoodEvents from '../data/events/childhood.json'
import collegesFile from '../data/colleges.json'
import teenEvents from '../data/events/teen.json'
import schoolEvents from '../data/events/school.json'
import homeEvents from '../data/events/home.json'
import familyEvents from '../data/events/family.json'
import fieldEvents from '../data/events/fields.json'
import economyEvents from '../data/events/economy.json'
import storyEvents from '../data/events/stories.json'
import placeEvents from '../data/events/place.json'
import causeEvents from '../data/events/cause.json'
import trackEvents from '../data/events/tracks.json'
import officeEvents from '../data/events/office.json'
import commonEvents from '../data/events/common.json'
import legacyEvents from '../data/events/legacy.json'
import sagaEvents from '../data/events/sagas.json'
import ownerEvents from '../data/events/owner.json'
import aeroEvents from '../data/events/aero.json'
import proEvents from '../data/events/pros.json'
import teamEvents from '../data/events/teams.json'
import { catalogModel, catalogRow, isCatalog, type CarKind } from './catalog'
import newsFile from '../data/news.json'
import coachEvents from '../data/events/coaching.json'
import aeroFile from '../data/aero.json'
import coachFile from '../data/coaching.json'
import heirsFile from '../data/heirs.json'
import happenFile from '../data/happen.json'
import firmsFile from '../data/firms.json'
import staffFile from '../data/staff.json'
import contactsFile from '../data/contacts.json'
import chainsFile from '../data/chains.json'
import locksFile from '../data/locks.json'
import partnersFile from '../data/partners.json'
import worldFile from '../data/world.json'
import equityFile from '../data/equity.json'
import formsFile from '../data/forms.json'
import phrasesFile from '../data/phrases.json'
import type { Money, AeroBuild, AeroKind, Cond, Effort, Firm, FormId, Fx, GameEvent, Habit, Kid, League, Life, Phase, SportId, StatKey, TeamRole, TeamWork, Wealth, Pronoun } from './types'

export type Tier = 'very_low' | 'low' | 'medium' | 'high' | 'very_high'
export interface City { id: string; name: string; state: string; level: Tier; transit: boolean; index: number; cost: number; pay: number; rent: number; home: number; propertyTax: number; insurance: number; old?: boolean; /** You only move there for a job */ jobOnly?: boolean }
export interface Club {
  id: string; name: string; where: string[]; hours: number; cost: number; detail: string; fx: Partial<Record<StatKey, number>>; network?: number; impact?: number; research?: number
  /** What it does for how well known you are, and what it takes to get in */
  pop?: number; needs?: Cond
  /** Counts as hands-on work for an aerospace employer */
  hands?: number
}
/** Who you spend lunch or your weekends with. */
export interface Crowd {
  id: string; name: string; where: string[]; detail: string; start?: boolean; needs?: Cond; joined: string
  pop: number; grades: number; joy: number; stress: number; network?: number; discipline?: number; health?: number; risk?: number
}
export interface LevelDef {
  id: string; title: string; pay: [number, number, number]; bonus?: [number, number]; minYears: number; maxYears?: number
  /** Yearly odds at a top job once everything is met, when it is harder to get than most */
  odds?: number
  ready?: number; stress: number; needs?: Cond; special?: string; seat?: string; passed?: string; source: string
  /** Past the old end of the ladder: one seat, held by few people */
  summit?: true
  /** Employers for this step only, when moving up means moving on */
  pool?: string
  /** What a buyer pays for a business at this size, as a multiple of a normal year */
  sale?: number
}
export interface CareerDef {
  id: string; group: string; name: string; effort: string; blurb: string
  pools: { pool: string; weight: number; shift: number; stress: number }[]
  cityAdjust: number; onlyCities?: string[]; layoff: number; match: { rate: number; upTo: number }; impact: number; joy: number
  pension?: number; pensionYears?: number; contract?: number; selfEmployed?: boolean; /** A special career: it has its own year, contract and page, and it does not tie you to a city */ anywhere?: boolean; swing?: number; startCost?: number; startLoan?: number; sale?: number; brand?: string; maxAge?: number; out?: string; payFromMajor?: boolean
  entries: { level: number; when: Cond }[]; levels: LevelDef[]
}
export interface EffortOption { id: Effort; label: string; detail: string; perf: number; hours: number; stress: number; happy: number; rel: number; pay: number; health: number }
export interface Major { id: string; name: string; early: number; mid: number; hard: number; field: string; jobs: string[]; /** What the catch-all career is called for this major */ work?: string }
export interface Specialty { id: string; name: string; title: string; pay: number; years: number; bar: number; research: number; stress: number }
export interface CarModel {
  id: string; level: number; name: string; short?: string; body: string; isNew: boolean; price: number; miles: number; age: number; feel: string; react: string
  maintain: number; fuel: number; insure: number; reliability: number; looks: number; joy: number; drop: number; firstDrop: number; floor: number; hp: number; zero60?: number
}
export interface SchoolType {
  id: string; name: string; tuition: number; budget: number; net: number; years: number
  needs?: { gpa: number; sat: number; clubs: number }
  tuning: { payBump: number; network: number; gradeEase: number; elite: number }
}
export interface GradProgram {
  id: string; name: string; short: string; years: number; level: string; tuition: number; budget: number; needs: { gpa: number; mcat?: number; test?: number }; majors: string[] | null; loan: string
  /** How it reads in a sentence: "a law degree", "a lawyer" */
  words: string; goal?: string; career?: string
  /** The finished degree, as it reads on a page: "Law degree" */
  degree?: string
  after?: 'diploma' | 'bachelor'; test?: TestId; when?: Cond; major?: string; credits?: boolean; spread?: { gpa: number[]; test: number[]; cost: number[] }
  /** What a funded program pays you a year */
  stipend?: number
}
export type TestId = 'lsat' | 'gmat' | 'dat'
/** A license exam you sit for once the schooling or the experience is there, and again every year until you pass. */
export interface Exam {
  id: string; license: string; name: string; word: string; after?: string[]; majors?: string[]; when?: Cond; tip: string
  need: number; close: number; base: number; smarts: number; gpa: number; perf: number; retake: number; fee: number
}

export const NAMES = names
/** Public universities, what they are known for and how hard they are to get into. */
export interface StateSchool { name: string; state: string; tier: number; known: string[]; words: string; /** What a year of classes costs someone from the state, when we know it */ tuition?: number }
export const STATE_SCHOOLS = collegesFile.list as StateSchool[]
export const SCHOOL_TIERS = collegesFile.tiers as Record<string, { gpa: number; sat: number }>
export const SCHOOL_EDGE = collegesFile.edge
export const stateSchool = (name: string) => STATE_SCHOOLS.find(s => s.name === name)
export interface KidMajor { id: string; odds: number; smarts?: number; jobs: Record<string, number> }
export const KID_COLLEGE = collegesFile.kids as unknown as {
  grades: number[]; tiers: number[]; known: number; home: number; region: number; far: number; again: number; follow: number; alma: number; near: Record<string, number>
  money: Record<Wealth, Record<string, number>>; grad: { own: number; home: number; top: [number, number, number] }; majors: KidMajor[]; why: Record<string, string>
  regions: Record<string, string[]>; private: { name: string; state: string; tier: number; known: string[] }[]
}
/** Every group of majors a major belongs to. */
export const fieldsOf = (major: string) => Object.entries(collegesFile.fields as Record<string, string[]>).filter(([, list]) => list.includes(major)).map(([k]) => k)
/** True when a major is what the school is known for. */
export const knownFor = (name: string, major: string | null | undefined) => !!major && !!(stateSchool(name)?.known ?? (collegesFile.private as Record<string, string[]>)[name])?.some(k => (collegesFile.fields as Record<string, string[]>)[k].includes(major))
export const CITY_LEVELS = citiesFile.levels
export const TIERS = Object.keys(CITY_LEVELS) as Tier[]
/** Every city, with its tier's numbers filling in anything it doesn't set itself. */
export const CITIES = citiesFile.cities.map(c => ({ ...CITY_LEVELS[c.level as Tier], ...c })) as City[]
/** The ten you can pick. A few more are only for a job, and the rest only exist for older saves. */
export const PICKABLE = CITIES.filter(c => !c.old && !c.jobOnly)
export const FAMILY = family
export const CLUBS = clubsFile.clubs as unknown as Club[]
export const SOCIAL = socialFile
export interface SportsCollege { name: string; state: string; kind: string; football: number; men: number; women: number; gpa?: number }
export interface Tier5 { tier: number; name: string; bars: number[]; power: number; win: number; reach: Record<SportId, number>; try: number; full: number; part: number; walk: number; nil: number; stock: number }
export interface Position { id: string; name: string; detail: string; needs: { athletic?: number } & Partial<Record<StatKey, number>>; stats: [string, number, number, number][] }
export const SPORTS = sportsFile as unknown as Omit<typeof sportsFile, 'sports' | 'tiers' | 'work' | 'roles' | 'hurt'> & {
  tiers: Tier5[]; sports: Record<SportId, { name: string; season: string; word: string; positions: Position[] }>; roles: { id: TeamRole; name: string; pop: number; happy: number; share: number }[]
  work: { id: TeamWork; name: string; detail: string; base: number; hours: number; stress: number; health: number; happy: number; grades: number; hurt: number; fit: number }[]
  hurt: { football: number; basketball: number; health: number; list: { name: string; miss: number; skill: number; health: number; odds: number; from?: number }[] }
}
export interface LeagueRules {
  name: string; sport: SportId; games: number; per: number; rounds: number; final: string; ring: string; allstar: string; best: string; mvp: string; best1: string; rookie: { years: number; picks: number[][]; bonus?: number[][]; safeTo?: number; option?: number; steps?: number[]; safeYears?: number }
  deep: string[]; in: string[]; farm: string; farmWord: string; farmBar: number; bar: number; bars: number[]; hall: string; wait: number; min: number[]; farmPay: number
  twoWay?: { bar: number; pay: number }; star?: Record<string, number>; cap?: number; max?: number[]; market: number[][]; safe: number; fee: { big: number; small: number }; ads: number; cut: boolean; hurt: number
  winter?: { name: string; detail: string; starter: number; other: number; wear: number; stress: number }
}
export interface Focus { id: string; name: string; detail: string; skill?: number; wear?: number; hurt?: number; chem?: number; stress?: number; happy?: number; fans?: number }
/** The good life and who looks after the money, for any career. See the notes in purse.json. */
export const PURSE = purseFile as unknown as Omit<typeof purseFile, 'helpers'> & { helpers: { min: number; cushion: number; list: { id: Money['who']; name: string; detail: string; take?: number; idle?: number; fee?: number; load?: number; leak?: number; shows?: number; years?: number[] }[] } }
/** Pro football and basketball. See the notes in pros.json. */
export const PROS = prosFile as unknown as Omit<typeof prosFile, 'leagues' | 'focus' | 'prime'> & { leagues: Record<League, LeagueRules>; focus: { most: number; list: Focus[] }; prime: Record<string, [number, number]> & { grow: number; fall: number; wear: number } }
export const sportPos = (sport: SportId, id: string) => SPORTS.sports[sport].positions.find(p => p.id === id) ?? SPORTS.sports[sport].positions[0]
export const CROWDS = socialFile.crowds as unknown as Crowd[]
export const RENTALS = rentalsFile
export const HOODS = hoodsFile
export const HABITS = habitsFile.habits as { id: string; when: Cond }[]
export interface Activity { id: string; menu: 'mind' | 'fun' | 'give' | 'gig' | 'school'; name: string; detail: string; when: Cond; hours: number; cost: number; fx: Fx; done: string[] }
export interface PersonActivity { id: string; name: string; detail: string; minAge: number; roles?: string[]; kidAge?: [number, number]; kid?: Partial<Kid['stats']>; home?: string[]; small?: string[]; below?: number; hours: number; cost: number; rel: number; fx?: Fx; done: string[] }
export interface Trait { id: string; name: string; line: string; likes: 'happiness' | 'discipline' | 'smarts' | 'health' | 'reputation' | 'looks'; habit: number[]; kids: number[]; drive: number; calm: number }
export type KidRaise = Kid['raise']
type LoveFile = Omit<typeof loveFile, 'traits' | 'work' | 'rings' | 'weddings' | 'wedding' | 'habits'> & {
  traits: Trait[]; work: { tier: string; careers: Record<string, number> }[]; rings: { id: string; name: string; detail: string; cost: number; joy: number; family?: boolean }[]
  weddings: { id: string; name: string; detail: string; cost: number; guests: number; joy: number; rel: number; local: boolean }[]
  wedding: { parents: Record<Wealth, [number, number]>; close: number; gift: number }; habits: Record<Habit, { name: string; line: string; spend: number; save: number; react: number }>
}
export const LOVE = loveFile as unknown as LoveFile
export interface MeetChoice { label: string; as: 'ask' | 'friend' | 'pass'; likes?: string[]; text: string; no?: string }
export interface MeetScene { id: string; place: string; alone?: true; when: Cond; who: string[]; title: string; text: string; choices: MeetChoice[] }
export interface InternKind { id: string; kind: string; title: string; pool: string; majors: string[]; near: string[]; open?: boolean; pay: [number, number]; hours: number; weeks: number; gpa: number; network: number; helps: string[]; cities?: string[]; did: string }
export const INTERNSHIPS = internshipsFile as unknown as Omit<typeof internshipsFile, 'list'> & { list: InternKind[] }
export const RESUME = resumeFile
/** Question, the right answer, two wrong ones, and one line of why */
export type Question = [string, string, string, string, string]
export const INTERVIEWS = interviewsFile as unknown as Omit<typeof interviewsFile, 'easy' | 'hard' | 'field'> & { easy: Question[]; hard: Question[]; field: Record<string, Question[]> }
export const MEET = meetFile as unknown as Omit<typeof meetFile, 'scenes' | 'put' | 'lines'> & { scenes: MeetScene[]; put: Record<string, string>; lines: Record<string, string[]> }
export interface FieldMood { hire: number; raise: number; layoff: number }
export interface Trend {
  id: string; name: string; weight: number; phases: Phase[]; years: [number, number]; homes?: number; stock?: number; rate?: number; fuel?: number; phase?: Phase
  line: string[]; end: string[]; note: string; groups: Record<string, FieldMood>; next?: Record<string, number>
}
export const ECONOMY = economyFile as unknown as { chance: number; rest: number; advice: Record<Phase, string>; trends: Trend[] }
export const ACTIVITIES = activitiesFile as unknown as { list: Activity[]; people: PersonActivity[]; ask: Record<Wealth, number> }
export const TAXES = taxes
export const LOANS = loans
export const SCHOOLS = schools
export const SCHOOL_TYPES = schools.types as SchoolType[]
export const GRAD_PROGRAMS = schools.graduate as GradProgram[]
export const MAJORS = majorsFile.majors as Major[]
export const CAREERS = jobs.careers as unknown as CareerDef[]
/** Careers nobody applies for, like playing for a living. Each has its own way in. */
export const SPECIAL = jobs.special as unknown as CareerDef[]
export const BUSINESSES = CAREERS.filter(c => c.selfEmployed)
/** How one kind of business grows. extra is what each further place adds for you, as a share of the first. fall is how much safer size makes it. */
export interface FirmKind { place: string; places: string; verb: string; sales: number; staff: number; cost: number; margin: number; goods: number; other: number; stock: number; times: [number, number]; market: number; goodsName: string; national: string; bend?: number; fall?: number; at?: number[] }
export interface FirmStage { id: string; name: string; from: number; places: number; customers: number; cost: number; down: number; rate: number; fill: number; safe: number; risk: number; line: string }
export interface FirmBuyer { id: string; name: string; detail: string; price: [number, number]; part: number; most?: number; least?: number; places?: number; boss?: boolean; kin?: boolean }
export interface FirmBoss { id: Firm['boss']; name: string; need: string; limit: number | null; detail: string; share: number; least: number; people: number; rep: number; stress: number; hours: number }
export interface FormRow { id: FormId; name: string; tag: string; line: string; tax: 'pass' | 's' | 'c'; partner?: 'general' | 'limited'; protect: number; raise: number; meters: { protect: number; taxes: number; paper: number; raise: number }; fee: number; start: number; pros: string[]; cons: string[] }
export interface StaffRung { t: string; per: number; c?: [string, number]; pay?: number }
export const STAFF = staffFile as unknown as Omit<typeof staffFile, 'kinds' | 'same' | 'desks' | 'office' | 'way'> & {
  kinds: Record<string, { rungs: StaffRung[]; fields?: string[] }>; same: Record<string, string>; desks: Record<string, [string, string]>
  office: Omit<typeof staffFile.office, 'seats'> & { seats: [string, number][][] }; way: Omit<typeof staffFile.way, 'stay' | 'age' | 'perf'> & { stay: [number, number]; age: [number, number]; perf: [number, number] }
}
export const CONTACTS = contactsFile
/** A seat over your level. l is a level on ladder c, or on your own. of is the highest level of yours it outranks. */
export interface ChainRung { c?: string; l: number; of: number; from?: number; t?: string | Record<string, string>; /** Why this seat is not a step on the ladder */ why?: string; pay?: number; rare?: boolean; over?: boolean }
/** How far most careers go. The seats past it are for one person at a time, so nobody around you is counted on to reach them. */
export const plainTop = (def: CareerDef) => def.levels.findLastIndex(l => !l.summit)
export interface Lock { id: string; title?: string; what?: string; need?: string; age?: number }
export const LOCKS = locksFile.list as Lock[]
export const CHAINS = chainsFile as unknown as Omit<typeof chainsFile, 'careers'> & { careers: Record<string, { leads: number; usual?: Record<string, number>; rungs: ChainRung[] }> }
export const PARTNERS = partnersFile
export interface HelpRow { id: string; label: string; careers: string[]; save?: number; most?: number; rate?: number; open?: number; rep?: number; line: string; you: string }
export const WORLD = worldFile as Omit<typeof worldFile, 'help'> & { help: HelpRow[] }
export const EQUITY = equityFile
export const FORMS = formsFile as unknown as Omit<typeof formsFile, 'list' | 'cover'> & { list: FormRow[]; cover: { id: NonNullable<Firm['cover']>; label: string; detail: string; pays: number; cost: number }[] }
export const FIRMS = firmsFile as unknown as Omit<typeof firmsFile, 'kinds' | 'bosses' | 'staff' | 'keep' | 'brand' | 'sale' | 'habits'> & {
  brand: Omit<typeof firmsFile.brand, 'stages'> & { stages: FirmStage[] }; sale: Omit<typeof firmsFile.sale, 'buyers' | 'rep' | 'fee' | 'growthRange'> & { buyers: FirmBuyer[]; rep: [number, number]; fee: [number, number]; growthRange: [number, number] }
  habits: { id: string; label: string; detail: string; cost: number; rep: number }[]
  kinds: Record<string, FirmKind>; bosses: FirmBoss[]
  staff: { id: Firm['staff']; label: string; detail: string; take: number; people: number; rep: number; stress: number }[]
  keep: { id: Firm['keep']; label: string; detail: string; share: number }[]
}
export const EFFORTS = jobs.efforts as unknown as Record<string, { title: string; options: EffortOption[] }>
/** A specialty inside a career. See the note in tracks.json for what each number does. */
export interface Track {
  id: string; family: string; careers: string[]; name: string; tag: string; blurb: string; pay: number; stress: number; hours: number; after: number; needs: Cond; near: string[]; layoff: number
  slump?: number; trend?: Record<string, number>; base?: string[]; title?: string; fellow?: number; impact?: number; joy?: number; rel?: number; danger?: number; hurt?: string; boost?: { license?: string; degree?: string; pay: number }
  /** Only shown to somebody who already has it */
  hide?: boolean
  exits: { to: string; level: number; years: number; why: string; perf?: number }[]
}
export interface Family { id: string; name: string; group: string; word: string; ask: string; text: string; lines?: string[] }
export const TRACKING = tracksFile as unknown as Omit<typeof tracksFile, 'families' | 'tracks'> & { families: Family[] }
export const TRACKS = tracksFile.tracks as unknown as Track[]
export const SPECIALTIES = jobs.specialties as Specialty[]
export const RESIDENT_PAY = jobs.residentPay.byYear
export const APPRENTICE = jobs.apprenticeship
export const CPA = jobs.cpa
export const BUSINESS = jobs.business
export const EXAMS = jobs.exams.list as unknown as Exam[]
/** What a line of work and a license are called in a sentence. */
export const GROUPS = jobs.groups as Record<string, string>
export const LICENSES = jobs.licenses as Record<string, string>
export const BOARDS = jobs.boards
export const PROMOTION = jobs.promotion
export const PARTNERSHIP = jobs.partnership
export const MALPRACTICE = jobs.malpractice
export const CARS = carsFile.models as CarModel[]
export const COLORS = carsFile.colors
export interface Paint { id: string; name: string; hex: string }
const PAINTS = new Map<string, Paint>([...COLORS, ...Object.values(paintsFile.makes).flat(), ...Object.values(paintsFile.models).flat()].map(p => [p.id, p]))
export const paintHex = (id: string) => PAINTS.get(id)?.hex ?? (id.startsWith('#') ? id : '#aab4bd')
export const colorName = (id: string) => PAINTS.get(id)?.name ?? id
/** What the factory offered: the model's own list if it had one, otherwise the maker's. */
export function paintsFor(modelId: string): Paint[] {
  const row = catalogRow(modelId)
  return (row && ((paintsFile.models as Record<string, Paint[]>)[row.id] ?? (paintsFile.makes as Record<string, Paint[]>)[row.make])) || COLORS
}
export interface Stock { n: number; price: [number, number]; kinds: CarKind[]; isNew?: boolean; lux?: boolean; maxAge?: number; miles?: [number, number] }
export interface Dealer {
  id: DealerId; icon: string; tagline: string; detail: string; stock: Stock[]; limit: [number, number]; asks: { middle: number; spread: number; steal: number; ripoff: number }
  condition: number[]; miles: number[]; accident: number; hides: number; issue: number; flex: number; inspect: number; trade: boolean; rateAdd: number; certified: number
}
export type DealerId = 'private' | 'budget' | 'new' | 'luxury' | 'autohaus' | 'collector'
export interface Upgrade { id: string; name: string; detail: string; base: number; share: number; condition?: number; joy?: number; looks?: number; reliability?: number; value?: number; safe?: boolean; every?: boolean; below?: number }
export const DEALERS = dealersFile.dealers as unknown as Dealer[]
export const DEALING = dealersFile
export const UPGRADES = dealersFile.upgrades.list as Upgrade[]
export type AgentId = 'starter' | 'city' | 'family' | 'luxury' | 'ultra'
export interface HomeType {
  /** noun is how the name reads in a sentence when lower case would be wrong. where limits it to some parts of the country. */
  noun?: string; where?: string[]; colors: string[]
  id: string; name: string; art: string; price: [number, number]; beds: number[]; baths: number[]; size: number[]; garage: number[]; age: number[]; happy: number; looks: number
  flat?: boolean; pull: number; lot?: number; hoa?: number; most: number; drive: number; grow: boolean; barn?: boolean; area: string
}
export interface Agent { id: AgentId; icon: string; tagline: string; detail: string; stock: { n: number; types: string[]; top?: boolean }[]; asks: number[]; condition: number[]; flex: number }
export interface Renovation { id: string; name: string; detail: string; cost: number; share?: number; back: number; condition: number; joy: number; beds?: number; baths?: number; garage?: number; house?: boolean; land?: boolean; every?: boolean; below?: number }
export const HOMES = homesFile as Omit<typeof homesFile, 'types' | 'agents' | 'renovations' | 'issues'> & { renovations: Renovation[]; issues: { odds: number; list: { id: string; name: string; line: string; share: number; house?: boolean }[] } }
export const HOME_TYPES = homesFile.types as unknown as HomeType[]
export const AGENTS = homesFile.agents as unknown as Agent[]
export const PEOPLE = people
export interface LadderInfo {
  field: string; icon: string; direct?: boolean; stages?: string[]
  before?: { title: string; years: number; here: Cond; done: Cond }[]
  branches?: { from: number; to: string; level: number; why: string }[]
}
export interface EducationKind { id: string; name: string; icon: string; programs: string[]; careers: string[]; detail: string; start?: string; later?: boolean }
export interface PartTime { id: string; title: string; icon: string; places: string[]; rate: number; when: Cond; detail: string; fx?: Fx }
export const PATHS = paths
export const FIELDS = paths.fields as { id: string; name: string; icon: string }[]
export const LADDERS = paths.ladders as unknown as Record<string, LadderInfo>
export const EDUCATION = paths.education as EducationKind[]
export const PART_TIME = paths.partTime.list as unknown as PartTime[]
const eventFiles = [coachEvents, engineeringEvents, aeroEvents, proEvents, teamEvents, lifeEvents, workEvents, careerEvents, moneyEvents, carEvents, everydayEvents, childhoodEvents, teenEvents, schoolEvents, homeEvents, familyEvents, fieldEvents, economyEvents, storyEvents, placeEvents, causeEvents, trackEvents, officeEvents, commonEvents, sagaEvents, legacyEvents, ownerEvents] as unknown as { events: GameEvent[] }[]
/** Lines that come back every few years, so each one has several ways of being said */
export interface NewsItem { stamp: string; tone: 'good' | 'bad' | 'plain'; title: string; art: string; next?: string[] }
export const HEIRS = heirsFile
/** What an event does to a person by name, and the words for it. */
export const HAPPEN = happenFile
export const NEWS = newsFile as unknown as { ok: string; items: Record<string, NewsItem> }
export const PHRASES = phrasesFile as Record<'raise' | 'raiseNo' | 'recession' | 'recessionKid' | 'recessionUpper' | 'recovery' | 'burnedOut' | 'kidsNo' | 'cutBack' | 'missedPayments', string[]> & { source: string }
export const EVENTS = eventFiles.flatMap(file => file.events)

const PROFILES: Record<string, typeof normal> = { normal }
export const balance = (life: Pick<Life, 'difficulty'>) => PROFILES[life.difficulty] ?? normal

const index = <T extends { id: string }>(list: T[]) => {
  const map = new Map(list.map(item => [item.id, item]))
  return (id: string): T => {
    const found = map.get(id)
    if (!found) throw new Error(`Unknown id: ${id}`)
    return found
  }
}
/** Aerospace: who hires, what they call you, the programs, the clearance and the words. */
export interface AeroEmployer {
  check?: string; more?: string[]; unsure?: string[]; source: string
  id: string; name: string; kind: AeroKind; types: AeroBuild[]; cities: string[]; centers?: Record<string, string>
  ladder: { title: string; years: number; pay: number[] }[]
  /** rung is the matching row of aerospace_mgmt. A company can skip one. */
  lead: { rung: number; title: string | string[]; years: number; pay: number[] }[]
  pace?: number[]; stock?: { share: number; open: boolean }
}
export interface AeroKindDef { check?: string; name: string; short: string; blurb: string; hours: number; stress: number; layoff: number; clear: number | null; clearPay: number; pace: number[]; gpa: number | null; hands?: boolean }
/** One way to coach. edge is how much better you do, build lasts, swing makes years wilder, talent pays off with a strong roster and weak with a thin one. */
export interface CoachOption { id: string; name: string; detail: string; edge?: number; build?: number; swing?: number; talent?: number; weak?: number; seat?: number }
export interface CoachPath { side: 'offense' | 'defense' | 'special' | 'big'; titles: (string | null)[] }
interface CoachLaneDef { name: string; craft: (number | null)[]; games?: Record<string, number>; of?: number; group?: string; rounds: number | Record<string, number>; base?: number; title?: string; final?: string; awards: (string | null)[]; unitAward: string; weight: number; noise: number; tier: Record<string, number> }
type Rows = (number[] | null)[]
export const COACHING = coachFile as unknown as Omit<typeof coachFile, 'lanes' | 'paths' | 'focus' | 'pay' | 'scheme' | 'staff' | 'roster' | 'star'> & {
  lanes: Record<'hs' | 'college' | 'pro', CoachLaneDef>; paths: Record<'football' | 'basketball', Record<string, CoachPath>>; focus: Record<string, string>
  pay: Omit<typeof coachFile.pay, 'nfl' | 'nba' | 'wnba' | 'hs' | 'college' | 'scale'> & Record<'nfl' | 'nba' | 'wnba' | 'hs', Rows> & { college: Record<string, Rows>; scale: Record<string, number[]> }
  scheme: Record<'offense' | 'defense' | 'special' | 'basketball', CoachOption[]>; staff: CoachOption[]; roster: Record<string, CoachOption[]>; star: CoachOption[]
}
export const AERO = aeroFile as unknown as Omit<typeof aeroFile, 'employers' | 'kinds' | 'what'> & { employers: AeroEmployer[]; kinds: Record<AeroKind, AeroKindDef>; what: Record<string, Partial<Record<AeroBuild, string[]>>> }
export const cityById = index(CITIES)
const career = index([...CAREERS, ...SPECIAL])
/** Engineering used to be one career. A finished life can still say so */
export const careerById = (id: string): CareerDef => career(id === 'engineering' ? 'mechanical_engineer' : id)
export const majorById = index(MAJORS)
const oldCar = index(CARS)
/** Any car by id: one from the catalog, or one of the seven from older saves. */
export const carModel = (id: string): CarModel => (isCatalog(id) ? catalogModel(id) : undefined) ?? oldCar(isCatalog(id) ? CARS[2].id : id)
/** What you call it once it is yours. */
export const carName = (id: string) => carModel(id).short ?? carModel(id).name
export const schoolType = index(SCHOOL_TYPES)
export const clubById = index(CLUBS)
export const crowdById = index(CROWDS)
export const dealerById = index(DEALERS)
export const dealerName = (id: DealerId) => names.carDealers[id]
export const upgradeById = index(UPGRADES)
export const homeType = index(HOME_TYPES)
export const homeNoun = (t: HomeType) => t.noun ?? t.name.toLowerCase()
export const regionOf = (city: string) => (homesFile.regions as Record<string, string>)[city] ?? 'midwest'
export const agentById = index(AGENTS)
export const renovationById = index(HOMES.renovations)
export const specialtyById = index(SPECIALTIES)
export const trackById = index(TRACKS)
export const eventById = index(EVENTS)
const eventIds = new Set(EVENTS.map(e => e.id))
/** The same, for ids out of a save. An event may have been cut since it was written. */
export const findEvent = (id: string | undefined) => (id !== undefined && eventIds.has(id) ? eventById(id) : undefined)
export const gradProgram = (id: string) => GRAD_PROGRAMS.find(p => p.id === id)
export const programName = (id: string) => gradProgram(id)?.name ?? schoolType(id).name

/** Names for somebody new. */
export const firstNames = (p: Pronoun): string[] => (p === 'they' ? [...PEOPLE.first.she, ...PEOPLE.first.he] : PEOPLE.first[p])
