// Every type the engine works with. A Life is plain JSON so it can be saved, exported and replayed.

export type StatKey = 'health' | 'happiness' | 'smarts' | 'looks' | 'discipline' | 'reputation' | 'stress'
export type Stats = Record<StatKey, number>
export type Wealth = 'poor' | 'working' | 'middle' | 'upper' | 'rich'
/** Everyone new is one of the first two. `they` only lives on in saves from before version 13. */
export type Pronoun = 'she' | 'he' | 'they'
export type Lifestyle = 'frugal' | 'normal' | 'comfortable' | 'lavish' | 'star'
export type Housing = 'parents' | 'campus' | 'roommates' | 'alone' | 'barracks' | 'own' | 'couch' | 'homeless'
export type Study = 'slack' | 'coast' | 'hard'
export type Hours = 'none' | 'few' | 'lots'
export type Stage = 'elementary' | 'middle' | 'high'
export type FreeTime = 'people' | 'fitness' | 'learning' | 'rest'
export type Mix = 'growth' | 'balanced' | 'cautious'
export type Phase = 'boom' | 'normal' | 'recession'
export type EduLevel = 'none' | 'ged' | 'hs' | 'some' | 'associate' | 'bachelor' | 'master' | 'professional'
export type Effort = 'low' | 'mid' | 'high'
export type LogKind = 'good' | 'bad' | 'info' | 'money' | 'work' | 'school' | 'car' | 'home' | 'choice' | 'people' | 'death'

/** A moment big enough to stop for: it pops up first, then stays in the log. */
/** Something worth stopping for. `news` is what happens to you: it waits for a tap, its words are in news.json under `id`, and `more` counts the log lines after it that belong to the same story. */
export interface Big { kind: 'news' | 'promotion' | 'grown' | 'job' | 'graduation' | 'car' | 'home' | 'milestone' | 'sales' | 'honor' | 'license' | 'birth' | 'wedding'; id?: string; more?: number; head: string; sub?: string; art?: string; color?: string; look?: number[]; city?: string; garage?: number; from?: number; to?: number; net?: number
  /** Money on the yearly cards */
  rows?: { label: string; amount: number; flat?: true }[] }
export interface LogEntry { proceeds?: { label: string; amount: number }[]; age: number; kind: LogKind; text: string; title?: string; pick?: string; fx?: string[]; big?: Big; rank?: number
  /** The old choice behind it, without the "Because": "you stopped servicing the car at 31" */
  why?: string }

export interface Setup {
  first: string; last: string; pronoun: Pronoun; city: string; wealth: Wealth
  stats: { happiness: number; health: number; smarts: number; looks: number }
  /** Homes shown on this phone lately, in this life and the ones before it, so agents list something else. */
  homesSeen?: string[]
  /** Events from the last life or two, so this one leans on different ones. */
  eventsSeen?: string[]
  /** The challenge this life was started for, from plates.json */
  challenge?: string
  /** Set when this life picks up a child or grandchild of the last one */
  from?: Heir
}
/** Everyone who came before in the family, oldest first. */
export interface Ancestor { id?: string; net?: number; plate?: string; name: string; pronoun: Pronoun; age: number; score: number; title: string }
/** What a child or grandchild takes along when their life becomes the one you play. */
export interface Heir {
  gen: number; line: Ancestor[]
  role: 'mother' | 'father' | 'grandmother' | 'grandfather'; cause: string // who died, to them
  me: Person
  mate?: Person // who they married, if your last life knew them
  /** Family, already in the roles they have to you. The one who died is in here too */
  people: Person[]
  share: number; estate: number; portfolio?: number
  cars: Car[]; home: Home | null // what you could keep in place of money
  world: World
  /** The family business: already theirs to run, or theirs to keep if they want it */
  firm?: { firm: Firm; loan: number; value: number; how: 'runs' | 'left' | 'offer' }
  /** Any others that were left to them, and the parent company over all of it */
  more?: { firm: Firm; loan: number; perf: number }[]; holding?: string
}

export interface Enrollment {
  programId: string // school type id, or a graduate program id
  level: 'certificate' | 'associate' | 'bachelor' | 'master' | 'professional'
  schoolName: string; major: string | null; year: number; credits: number; needed: number
  gpaSum: number; gpaYears: number; probation: number
  yearlyCost: number; familyShare: number; tuition: number
}
export interface Degree { level: EduLevel | 'certificate'; schoolName: string; schoolType: string; major: string | null; gpa: number; age: number }

/** Kindergarten through high school. */
export interface K12 { stage: Stage; name: string; last: number | null; gpaSum: number; gpaYears: number }
/** A school that said yes. id is "program|name". */
export interface SchoolOffer { id: string; programId: string; schoolName: string; turn: number }
export interface Education {
  level: EduLevel; k12: K12 | null; current: Enrollment | null; degrees: Degree[]; credits: number
  study: Study; tutor: boolean; club: string | null; hours: Hours; clubYears: number; research: number
  hsGpa: number | null; sat: number | null; satTries: number
  internships: string[]; internTarget: string; network: number
  interned?: Interned[] // where you interned. Older saves only have the kinds above
  premed: boolean; mcat: number | null; mcatTries: number; studyMcat: boolean
  path: string | null // the professional school you are working toward, apart from medicine
  tests: Record<string, { best: number; tries: number }>; studyTest: string | null // LSAT, GMAT and DAT
  offers: SchoolOffer[]
  tried: Record<string, number> // school id -> turn of last application
  boards: number | null // medical licensing exam score
  specialty: string | null
  /** 0 to 100, how well known you are at this school. crowd is who you sit with, null for whoever is around */
  pop: number; crowd: string | null
  /** College: your roommate's id, and how well your professors know you */
  mate: string | null; prof: number
}

export interface Job {
  careerId: string; level: number; title: string; employer: string; pool: string
  pay: number; yearsAtLevel: number; years: number; startAge: number; boss: string; stressShift: number
  specialty?: string | null
  /** Tries at the top job with this employer, and whether they have said yes */
  seat?: { tries: number; won: boolean }
  /** Your own business, when that is the job. pay is then what a normal year brings you */
  firm?: Firm
  /** Your own private equity firm. Nobody can let you go from it */
  own?: true
}
/** A business and how it is run. firms.json holds the rules. */
export interface Firm {
  /** Its own for life. Actions, pages and loans point at it */
  id: string
  careerId: string; name: string; places: number; years: number
  base: number; first: number // what one place makes its owner in a normal year, now and the day it opened
  rep: number // word of mouth, 0 to 100
  staff: 'lean' | 'right' | 'extra'; boss: 'you' | 'manager' | 'office'; keep: 'home' | 'some' | 'most'
  fund: number // saved inside the business for the next opening
  top: number // best yearly sales
  most: number // most places it ever had
  hot?: number // years left of everybody wanting one
  opened?: { turn: number; n: number }
  last?: { sales: number; take: number; how: 'slow' | 'steady' | 'big' }
  habits?: string[] // what you do every year to build the name
  brand?: number // how far the name has spread, 0 to 100
  mine?: number // the share you own. Missing means all of it
  stock?: number; gear?: number // what is on the shelves and what the equipment is worth
  open?: FirmYear // this year's movements so far
  books?: FirmBook[] // the last few years, oldest first
  bids?: { turn: number; list: FirmBid[] }
  called?: number // the turn somebody last called to buy it
  /** What kind of business it is on paper. Missing is an LLC. asS is an LLC that asked to be taxed as an S-corp */
  form?: FormId; asS?: true
  /** The turn it last changed kind, and the turn it gave up being taxed as an S-corp */
  formed?: number; leftS?: number
  cover?: 'none' | 'basic' | 'full'
  owners?: Owner[]
  /** Sold most of it to a private equity firm: what it earned then, the debt they put on it, bad years in a row, and when they sell */
  pe?: { by: string; since: number; from: number; debt: number; due: number; missed: number }
  /** Your own money put in over the years, and the turn you last fixed it up or advertised */
  put?: { total: number; fix?: number; name?: number }
  /** Who competes with it, for good, and what the people you know do for it */
  rival?: string; help?: { ids: string[]; rate: number; open: number; rep: number }
  crew?: Member[]; crewFx?: { boost: number; extra: number }
  /** Chairs you emptied yourself, and when */
  turned?: Record<string, { n: number; at: number }>
  /** Your managers decide who moves up without asking */
  hands?: true
  /** The turn a CPA last went through it, and the turn they last called */
  advice?: number; nudged?: number
  /** What your other businesses add to this one: extra customers, and costs you share */
  tie?: { customers: number; costs: number }
}
/** Somebody in your business you know by name. seat is place.rung.number, hq for the head office and d for a desk made for them.
 *  over is their pay against what that job pays there. base is only for a desk. */
export interface Member {
  id: string; name: string; pronoun: Pronoun; age: number; seat: string; years: number
  perf: number; pot: number; happy: number; trait: string; over: number; from: 'hired' | 'up' | 'coworker' | 'family'
  field?: string; kin?: string; title?: string; base?: number; share?: number
  steps?: { title: string; at: string; age: number }[]
  /** Years as one of the best with nobody noticing, and the turn you last sat down with them */
  passed?: number; talked?: number; worked?: string
}
/** A company a fund owns, or could buy. luck is what is really in the books, and known is whether you looked. */
export interface FundDeal { id: string; name: string; careerId: string; since: number; equity: number; debt: number; profit: number; was?: number; times: number; luck: number; known?: true; plan: 'steady' | 'grow' | 'fix' | 'cut'; lead?: string; skill?: number; by?: string }
/** The deals you look after at a private equity firm, or a firm of your own. total is every fund raised, put is your money in it, and paid is waiting for this year's paycheck. */
export interface Fund {
  own?: true; at: string; n?: number; size: number; total: number; left: number; since: number; deals: FundDeal[]; done: { name: string; careerId: string; paid: number; got: number; years: number; age: number }[]
  offers?: FundDeal[]; studied?: number; bought?: number; last?: number; asked?: number; put?: number; carried?: number; paid?: number
}
/** A business that is not yours any more. share and worth are only there while you still own a piece. */
export interface Sold { name: string; careerId: string; places: number; to: string; turn: number; price: number; share?: number; worth?: number; due?: number }
/** Somebody you work with or used to. now is only while you share an employer. */
export interface Contact {
  id: string; name: string; pronoun: Pronoun; age: number; rel: number; trait: string; skill: number; happy: number
  careerId: string; level: number; title: string; at: string; pay: number
  /** boss is who you answer to, above is anybody over them, and ahead is a peer who has passed you */
  how: 'boss' | 'above' | 'ahead' | 'peer' | 'under'; met: { at: string; age: number }; now?: true
  /** A title the ladder does not have, like managing partner */
  seat?: string
  /** Your age when they got the job they hold, or the title */
  since?: number
  /** You were given a job over them */
  passed?: true
  /** Every title and employer before this one, with your age when it ended and what it paid */
  was?: { title: string; at: string; to: number; pay?: number }[]
  /** The turn of the last lunch, the last favor and the last time they sent you customers */
  lunch?: number; asked?: number; leads?: number
}
/** A business you own that is not your main job. perf is how well it runs. */
export type FormId = 'gp' | 'lp' | 'llc' | 's' | 'c'
/** Somebody who owns part of it with you. put is the money they paid in. */
export interface Owner { id: string; name: string; share: number; kind: 'general' | 'limited' | 'member'; put: number; since: number
  /** How you know them, whether they work in it and what that adds, what they want, how they feel about you, and what you agreed for the day one of you wants out */
  from?: 'family' | 'friend' | 'coworker' | 'classmate' | 'investor'; runs?: 'you' | 'both'; lift?: number; want?: 'grow' | 'money' | 'calm'; mood?: number; out?: 'fair' | 'slow' | 'shake'
  age?: number; pronoun?: Pronoun; asked?: number }
/** What went into a year, so the books can say why the next one was different. gross multiplies, less comes off, and luck is the year itself. */
export interface FirmParts { gross: [string, number][]; less: [string, number][]; luck: number }
export interface Owned { job: Job; perf: number }
/** A year of the parent company. moved is cash in from your businesses less cash sent to them. */
export interface HoldYear { age: number; was: number; cash: number; moved: number; putIn: number; out: number; fee: number }
/** The parent company that owns your businesses */
export interface Holding { name: string; since: number; cash: number; open: HoldYear; books: HoldYear[]; gone?: { name: string; books: FirmBook[] }[] }
/** Money that moved between the business, the bank and its owners since the last year ended. */
export interface FirmYear { cash: number; loan: number; built: number; borrowed: number; putIn: number; others: number; lost: number; bill: number; moved?: number }
/** One finished year. Every number here is whole dollars, and the three statements all come from it. */
export interface FirmBook {
  age: number; places: number
  sales: number; goods: number; wages: number; other: number; boss: number; habits: number; bill: number; wear: number; lost: number; interest: number; tax: number
  built: number; borrowed: number; principal: number; putIn: number; others: number
  was: number; cash: number; stock: number; gear: number; loan: number
  /** Profit left inside, before the tax on it. corp is the tax a C-corporation paid */
  kept?: number; corp?: number
  moved?: number // cash in from your other businesses, less cash sent to them
  parts?: FirmParts
}
export interface FirmBid { id: string; price: number; pushed?: boolean; who?: string; by?: string; part?: number; tie?: string }
/** Extra training after residency: which kind, years to go, and what you made before it. */
export interface Training { track: string; left: number; pay: number }
export interface JobRecord { title: string; employer: string; careerId: string; from: number; to: number; lastPay: number; why: string; city?: string; level?: number }
export interface Interned { id: string; kind: string; title: string; company: string; city: string; age: number; pay: number }
export interface PartRecord { id: string; employer: string; city: string; from: number; to: number; pay: number }
export interface Opening {
  id: string; careerId: string; level: number; title: string; employer: string; pool: string
  pay: number; city: string; stressShift: number; status: 'open' | 'rejected'; specialty?: string | null; via?: 'recruiter' | 'referral'; who?: string
}
export interface Career {
  /** Only while a page or an action looks at a business you own on the side of a job. Never saved */
  away?: boolean
  job: Job | null; history: JobRecord[]; exp: Record<string, number>; expYears: number
  hard: Record<string, number> // years spent on Work Harder, by line of work
  /** What you specialize in now, and the years you have put into each one */
  track: string | null; trackYears: Record<string, number>; training: Training | null
  licenses: string[]; tries: Record<string, number>; effort: Effort; perf: number; openings: Opening[]; applied: number
  cpa: { passed: Record<string, number>; sections: string[]; study: string; attempts: number; prep: Record<string, number> }
  extraCover: boolean; retired: boolean; retiredAge: number | null; unemployedYears: number
  peakPay: number; masterTries: number; passedOver: number; earnings: number[] // yearly wages for Social Security
  partProgress?: { employer: string; years: number; extra: number; from?: number }
  parts?: PartRecord[] // part-time jobs you have left
  best?: { sales: number; places: number; name: string } // the most a business of yours ever did
  room?: string // how the last interview went, for the pop-up after it
  part: string | null // part-time job. edu.hours says how many hours, student or not
  /** Aerospace: judgment, the program, the clearance and the stock. Null until the first aerospace job */
  aero: Aero | null
  /** Coaching: your skill, your record and your legacy. Null until the first coaching job */
  coach: Coach | null
}
export type CoachLane = 'hs' | 'college' | 'pro'
export interface CoachPlan { scheme: string; staff: string; roster: string; star: string }
/** One year of coaching. rank is where your unit finished out of the group, pts what the year added to your legacy. */
export interface CoachSeason { age: number; lane: CoachLane; team: string; level: number; title: string; w: number; l: number; post: string; unit: string; rank: number; of: number; awards: string[]; pts: number; champ?: true }
export interface Coach {
  /** What you played, which decides what you coach */ sport: SportId; pos: string
  /** Coaching skill, 0 to 100, and the highest rung reached before or during the record */ craft: number; had: number
  /** How close they are to firing you, and how much better the roster is because of you */ seat: number; build: number
  legacy: number; hall: 'open' | 'in'; plan: CoachPlan
  /** Turns: the last new scheme, the last time you called around, the last time teams called you, and when you stopped */
  changed: number; called: number; poached: number; left: number | null; seasons: CoachSeason[]
}
export type AeroKind = 'defense' | 'commercial' | 'space' | 'gov'
export type AeroBuild = 'aircraft' | 'engine' | 'rocket' | 'craft'
/** What you are building. stage is a row in aero.json, years how long it has been there, health how ready it is from 0 to 100. */
export interface AeroProgram { name: string; what: string; build: AeroBuild; stage: number; years: number; health: number; since: number; own: number }
/** state is where the clearance stands. since and until are turns: when it started, and when the answer comes. */
export interface Clearance { state: 'none' | 'waiting' | 'held' | 'review' | 'denied' | 'lapsed'; since: number; until: number; lied: boolean; issue: string }
export interface AeroStock { employer: string; value: number; window: boolean; flew: boolean }
export interface Aero {
  judge: number // engineering judgment, 0 to 100
  program: AeroProgram | null
  clear: Clearance
  stock: AeroStock[]
  step: number // the highest technical step you have held
  away: number // years since you last did technical work
  school: { id: 'ms' | 'tps'; left: number } | null // on top of the job
  chief: 'chief' | 'director' | null
  flights: number // first flights you were part of
  missions: number // as an astronaut
}

export type LoanKind = 'federal' | 'grad' | 'private' | 'auto' | 'home' | 'personal' | 'medical' | 'practice'
export interface Loan {
  id: string; kind: LoanKind; name: string; original: number; balance: number; rate: number
  months: number; monthsLeft: number; payment: number; interestPaid: number
  status: 'school' | 'repay'; missed: number; carId?: string; firm?: string; whose?: string; years?: number; bestCase?: number
}
export interface Goal { id: string; kind: GoalKind; target: number; byAge: number; status: 'open' | 'met' | 'missed'; metAge?: number; streak?: number; carId?: string; setAge: number }
export type GoalKind = 'networth' | 'maxroth' | 'cash' | 'debtfree' | 'carcash' | 'home' | 'retire' | 'salary'

export interface YearSheet {
  age: number; salary: number; bonus: number; other: number; k401: number; match: number; matchMissed: number
  fedTax: number; payroll: number; stateTax: number; housing: number; living: number; health: number; cars: number; school: number
  debt: number; interest: number; roth: number; brokerage: number; leak: number; cardPaid: number; left: number; growth: number; borrowed: number
  spouse?: number; kids?: number; college?: number; cityTax?: number
}
export interface Money {
  cash: number; brokerage: number; basis: number; k401: number; roth: number; rothBasis: number
  firmCapital: number; card: number; loans: Loan[]; mix: Mix
  save: { k401: number; roth: number; brokerage: number } // share of gross pay
  studentPlan: 'auto' | 'standard' | 'income'; insured: boolean
  goals: Goal[]; sheet: YearSheet | null; bankruptAge: number | null; benefit: number; pension: number
  trust?: number // left to you before you were 18, and out of reach until then
  /** What the good life costs a year on top of ordinary living, and what you give family a year. Both go on after the pay stops */
  habit: number; kin: number
  /** Who looks after the money and what they cost you last year. held is what the friend says you have with them, lent the turn it started */
  who: 'none' | 'planner' | 'seller' | 'friend'; held: number; lent: number | null; fee: number
}
export interface Car {
  id: string; modelId: string; color: string; boughtAge: number; paid: number; value: number; miles: number
  condition: number; age: number; care: 'full' | 'basic' | 'skip'; coverage: 'full' | 'liability'; loanId: string | null
  history: { age: number; text: string }[]; spent: number
  accidents: number; work: Record<string, number> // upgrade id -> age it was done
  extra: number // what upgrades still add to the price
}
export type HomeUse = 'live' | 'rent' | 'empty'
export interface Home {
  /** The neighborhood it stands in. */
  hood: string
  /** Floor plan, roof, yard, garage and whether it is mirrored. Only the drawing uses it. */
  look: number[]
  id: string; typeId: string; name: string; city: string; color: string; beds: number; baths: number; size: number; age: number; garage: number; condition: number
  core: number // what it would bring in average shape, moved by the market every year
  market?: number // what core would be with only the market behind it. Rent goes by this
  values?: [number, number][] // your age and what it was worth, a row a year
  extra: number // what renovations still add
  value: number; issue: string | null; issueCost: number; boughtAge: number; paid: number; put: number; lived: number; loanId: string | null
  care: 'full' | 'basic' | 'skip'; use: HomeUse; work: Record<string, number>; history: { age: number; text: string }[]
}
/** Where you sleep when you don't own it. rent is by the month, commute is minutes each way, the rest run 0 to 100. */
export interface Place {
  id: string; kind: 'roommates' | 'alone' | 'couch' | 'homeless'; size: string; city: string; hood: string
  rent: number; safety: number; commute: number; condition: number; landlord: number; mates: number; since: number; deposit: number; who?: string
}
/** Living with your parents as an adult. leave is the age they start to mean it, due is the turn you have to be gone. */
export interface Nest { style: 'strict' | 'firm' | 'easy' | 'open'; leave: number; stage: 'home' | 'notice' | 'gone'; due: number | null; rent: number; asked: number }
export interface HomeRecord { name: string; typeId: string; city: string; color?: string; look?: number[]; garage?: number; from: number; to: number; paid: number; sold: number; why: string; lived: number }
/** What you did on the dealer lots this year. The cars themselves are worked out from the seed. */
export interface LotState { turn: number; inspected: string[]; haggled: Record<string, number>; gone: string[] }
export interface CarRecord { modelId: string; color: string; from: number; to: number; paid: number; sold: number; why: string }
export type Role = 'mother' | 'father' | 'friend' | 'sibling' | 'partner' | 'fiance' | 'spouse' | 'ex' | 'child' | 'childlaw' | 'inlaw' | 'grandchild'
/** A job on one of the game's own ladders. title is only set where the ladder does not say it, like a medical specialty. */
export interface PersonWork { careerId: string; level: number; pay: number; title?: string }
/** Years at one employer. steps holds every title, first to last, and ages are theirs. */
/** pay is what a title started at, and end is what they made last. */
export interface Stint { careerId: string; at: string; from: number; to: number | null; steps: { title: string; age: number; pay?: number }[]; end?: number; why?: string }
export interface PastSchool { name: string; what: string; gpa: number; age: number }
/** Where somebody studied and worked. now is a school they are still in. */
export interface Past { hs: number; school: PastSchool[]; work: Stint[]; now?: string }
export type Habit = 'saver' | 'even' | 'spender'
/** Someone you raised. The stats are the same ones you have, so a grown kid could be a life of their own. */
export interface Kid {
  childhoodBond?: number; retiredAt?: number
  other: string | null; from: 'birth' | 'adopted'; raise: 'easy' | 'steady' | 'push'; custody: 'full' | 'mine' | 'half' | 'theirs'; split?: number
  stats: { health: number; happiness: number; smarts: number; looks: number; discipline: number }
  /** Works in your business, or owns it now. since is your age when they came in, before is the job they left */
  firm?: { since: number; at: string; before: PersonWork | null; owns?: Firm; debt?: number; /** They bought it, so they send you nothing */ paid?: boolean }
  /** The 529 plan: what it holds, and what goes in every year */
  fund: number; save?: number; school?: { name: string; left: number; yearly: number; share: number; then?: string }; degree?: string; college?: string; major?: string; short?: boolean; debt?: number; saved?: number
}
export interface Person {
  id: string; role: Role; name: string; pronoun: Pronoun; age: number; rel: number; alive: boolean; note?: string
  trait: string
  work?: PersonWork | null // null is out of work or retired, missing is too young
  atHome?: { job: PersonWork; until: number }
  was?: PersonWork // the job they lost
  out?: number // their age when they lost it
  back?: number // what the next job pays, as a share of the last one, when an event already said
  retired?: number // their age when they stopped for good
  pension?: number // what still comes in after that
  /** What happened to them, a line each, by their age. */
  story?: { age: number; text: string }[]
  frail?: true // an illness that never fully went away
  /** What someone you date brings with them. bar is how much of what they look for you need. */
  own?: { saved: number; debt: number; habit: Habit; kids: 'yes' | 'open' | 'no'; bar: number }
  since?: number; wed?: number // your age when it started and when you married
  gone?: number // your age when they died
  kid?: Kid; of?: string // whose parent or child this is
  mate?: string; little?: string[] // who they married and their kids' names
  past?: Past
  estate?: number // what they were left, and will leave in turn
}
/** Your parents' money, home and cars. stand is what they earn and save, smoothed, and fit lines it up with the level the life started on. */
export interface Folks {
  stand: number; fit: number; saved: number; moved?: number; apart?: true
  home: FolksHome; was: (Omit<FolksHome, 'value'> & { to: number })[]
  cars: { id: string; color: string; from: number }[]
}
/** from is your age, and 0 is before you. */
export interface FolksHome { name: string; hood: string; own: boolean; value: number; from: number }
/** What an event does to somebody by name. */
export interface Happen {
  who: 'parent' | 'friend' | 'sibling' | 'partner' | 'kid' | 'coworker' | 'boss' | 'found'
  did: 'laidoff' | 'back' | 'up' | 'raise' | 'quit' | 'job' | 'lead' | 'retire' | 'tried' | 'own' | 'out' | 'left' | 'vp' | 'mine' | 'wed' | 'split' | 'home' | 'car' | 'money' | 'ill' | 'die' | 'note'
  pay?: number; career?: string; title?: string; why?: string; note?: string; way?: 'up' | 'down' | 'gift'; bad?: true; mine?: true; mate?: string; cash?: string; at?: string
}
/** Your love life, and what you and someone else have agreed on. */
export interface Love {
  hopes: 'no' | 'open' | 'yes'; together: boolean; prenup: boolean
  start: number; brought: number // net worth on the wedding day, yours and theirs
  asked: { turn: number; ids: string[] }; matched: number; weddings: number
  adopt: { kind: 'foster' | 'private'; turn: number } | null
  alimony: { yearly: number; until: number } | null // plus is you paying
  /** Not looking: nobody turns up until you say so. out is how many times you went looking, in which year */
  off?: true; out?: { turn: number; n: number }
}
export interface World { phase: Phase; phaseYears: number; stock: number; bond: number; prevStock: number; recessions: number; homes: number; homeGrowth: number; /** Turn and level the home price trend counts from, in saves from before it rose */ homesFrom?: [number, number]
  /** A longer story running on top of the usual ups and downs: a housing boom, a tech bust, high rates. rest is how long since the last one */
  trend: { id: string; years: number; left: number } | null; rest: number
  /** One row a year, for the charts. stocks and homes start at 100 */
  past: { age: number; phase: Phase; stocks: number; homes: number; trend: string | null }[]
}

export interface Memory {
  flags: Record<string, number>; seen: Record<string, number>
  scheduled: { event: string; turn: number; ctx: Record<string, string> }[]
}
export interface PendingOption { id: string; label: string; detail?: string; disabled?: string }
export interface Pending {
  id: string; why?: string; kind: 'strain' | 'interview' | 'bossOffer' | 'leap' | 'star' | 'careTalk' | 'retireTalk' | 'nest' | 'track' | 'event' | 'offer' | 'graduate' | 'school' | 'rank' | 'partner' | 'master' | 'attending' | 'path' | 'major' | 'firstcar' | 'keepsake' | 'firm' | 'firmCall' | 'staff' | 'owner' | 'deal' | 'peExit' | 'draft' | 'market' | 'afterball' | 'meet' | 'commit' | 'warn' | 'kids' | 'split' | 'baby' | 'college' | 'aero' | 'coach'
  title: string; text: string; options: PendingOption[]; eventId?: string; step?: string; said?: { ok: boolean; text: string }; ctx?: Record<string, string>; data?: Record<string, unknown>
}
export interface Snapshot {
  age: number; netWorth: number; cash: number; invested: number; debt: number; cars: number; homes?: number; income: number
  happiness: number; health: number; stress: number; rel: number; phase: Phase
}
export interface Tally {
  impact: number; interestPaid: number; matchMissed: number; accidentUntil: number; earned: number; startNet: number
  bestDeal: { text: string; size: number }[]; regrets: { text: string; size: number }[]; missedPayments: number; rothYears: number; trouble: number
}
export interface ScorePart { key: string; label: string; points: number; max: number; why: string }
export interface Summary {
  age: number; cause: string; obituary: string[]; score: number; parts: ScorePart[]; peakNet: number; peakAge: number; finalNet: number
  estate: number; wins: string[]; regrets: string[]; careerPath: JobRecord[]; carsOwned: CarRecord[]; homesOwned?: HomeRecord[]; topTitle: string
  /** Everyone who inherits, whole, so a grown kid could be picked up as a life of their own */
  heirs?: { person: Person; share: number; firm?: number }[]
}
export type SportId = 'football' | 'basketball'
export type TeamWork = 'coast' | 'practice' | 'hard'
export type TeamRole = 'bench' | 'rotation' | 'starter' | 'captain' | 'star'
export interface Team {
  sport: SportId; pos: string; at: 'middle' | 'high' | 'juco' | 'college'; name: string; /** 1 to 5 in college, 0 before it */ tier: number
  role: TeamRole; years: number; coach: string; style: string; /** How much of the bill the scholarship pays, 0 to 1 */ share: number
}
export type League = 'nfl' | 'nba' | 'wnba'
/** A contract. pays is every year of it, n is the one you are in, safe is what they owe you even if they let you go. */
export interface Deal { kind: 'rookie' | 'min' | 'market' | 'farm' | 'twoWay' | 'abroad'; pays: number[]; n: number; safe: number }
/** A pro career, from draft night to whatever you do with the money. pros.json holds the rules. */
export interface Pro {
  league: League; sport: SportId; pos: string
  at: 'team' | 'farm' | 'abroad' | 'free' | 'done'; team: string; role: TeamRole; deal: Deal | null
  /** Age you turned pro, the pick that got you there, seasons on a roster, and seasons in a row with this team */
  since: number; pick: number | null; seasons: number; here: number; idle: number
  agent: 'big' | 'small' | 'self'; focus: string[]; tough: boolean; winter: boolean; asked: boolean
  chem: number; wear: number; fans: number
  earned: number; ads: number; points: number; rings: number; mvps: number; stars: number; hall: 'open' | 'in' | 'out'; left: number | null
}
export interface Season { age: number; at: Team['at'] | 'pro'; team: string; sport: SportId; pos: string; role: TeamRole; line: string; record: string; awards: string[]; title?: true }
/** Everything about playing. What you were born with is worked out from the seed, so it is not in here. */
export interface Athlete {
  /** Training you have put in, 0 to 100 */ fit: number; work: TeamWork; extras: string[]; skill: Partial<Record<SportId, number>>
  team: Team | null; seasons: Season[]; /** What scouts think, 0 to 100, and why it last moved */ rating: number; why: string; commit: string | null
  /** The turn of the last tryout and the last year of training alone */ tried: number | null; drilled: number | null
  /** College seasons used */ used: number; stay: boolean; /** Name-and-likeness pay this year */ nil: number
  pro: Pro | null
}

export interface Life {
  spousePercent: number; saveVersion: number; id: string; seed: number; difficulty: string; setup: Setup
  turn: number; startAge: number; age: number; city: string; wealth: Wealth
  first: string; last: string; pronoun: Pronoun; stats: Stats; credit: number
  housing: Housing; lifestyle: Lifestyle; freeTime: FreeTime
  edu: Education; career: Career; money: Money; garage: Car[]; pastCars: CarRecord[]; homes: Home[]; pastHomes: HomeRecord[]; lot: LotState; place: Place | null; nest: Nest | null
  people: Person[]; love: Love; world: World; memory: Memory; pending: Pending[]; log: LogEntry[]; snapshots: Snapshot[]
  /** Businesses you own besides the one that is your job */
  firms: Owned[]; holding?: Holding; fund?: Fund; sold?: Sold[]
  /** People you work with or used to */
  contacts: Contact[]
  /** Kinds of business a CPA has gone through with you before opening one, by turn */
  advice?: Record<string, number>
  /** Your parents' money, home and cars */
  folks?: Folks
  sport: Athlete; tally: Tally; dead: Summary | null; count: number; history: Action[]
  /** The last three cards you answered, for a feedback report */
  picks: { age: number; title: string; choice: string }[]
}

export type Action =
  | { t: 'age' }
  | { t: 'choose'; option: string }
  | { t: 'effort'; value: Effort }
  | { t: 'enterDraft' }
  | { t: 'proFocus'; id: string; on: boolean }
  | { t: 'playHurt'; value: boolean }
  | { t: 'winter'; value: boolean }
  | { t: 'agent'; id: Pro['agent'] }
  | { t: 'adviser'; id: Money['who'] }
  | { t: 'cutBack' }
  | { t: 'stopKin' }
  | { t: 'askTrade' }
  | { t: 'hangUp' }
  | { t: 'track'; id: string | null }
  | { t: 'aero'; id: string }
  | { t: 'coach'; what: 'scheme' | 'staff' | 'roster' | 'star' | 'call'; id: string }
  | { t: 'line'; careerId: string }
  | { t: 'study'; value: Study }
  | { t: 'tutor'; value: boolean }
  | { t: 'club'; value: string | null }
  | { t: 'crowd'; value: string }
  | { t: 'tryout'; sport: SportId; pos: string }
  | { t: 'drill'; sport: SportId }
  | { t: 'teamWork'; value: TeamWork }
  | { t: 'teamExtra'; id: string; on: boolean }
  | { t: 'quitTeam' }
  | { t: 'sign'; school: string }
  | { t: 'stayOn'; value: boolean }
  | { t: 'hours'; value: Hours }
  | { t: 'partJob'; id: string | null; hours: Hours }
  | { t: 'startCareer'; careerId: string; keep?: boolean; holding?: string; form?: FormId; asS?: boolean; partner?: string; share?: number }
  | { t: 'firmForm'; form: FormId; asS?: boolean; partner?: string; share?: number; firm?: string }
  | { t: 'firmCover'; value: 'none' | 'basic' | 'full'; firm?: string }
  | { t: 'hireCpa'; careerId?: string; firm?: string }
  | { t: 'contact'; act: 'lunch' | 'refer' | 'leads'; who: string }
  | { t: 'recruit'; who: string; as: 'staff' | 'partner'; firm?: string }
  | { t: 'staffer'; act: 'raise' | 'promote' | 'move' | 'talk' | 'letgo'; who: string; firm?: string }
  | { t: 'firmHands'; on: boolean; firm?: string }
  | { t: 'recruiter'; want: 'pay' | 'step' | 'hours' | 'city' }
  | { t: 'sat' }
  | { t: 'do'; id: string }
  | { t: 'with'; id: string; who: string }
  | { t: 'internTarget'; value: string }
  | { t: 'askOut'; who: string }
  | { t: 'matchmaker' }
  | { t: 'goOut'; place: string }
  | { t: 'dating'; on: boolean }
  | { t: 'moveIn' }
  | { t: 'propose'; ring: string }
  | { t: 'prenup' }
  | { t: 'wed'; wedding: string }
  | { t: 'breakUp' }
  | { t: 'divorce'; way: string; custody: 'mine' | 'half' | 'theirs' }
  | { t: 'hopes'; value: Love['hopes'] }
  | { t: 'clinic'; kind: 'round' | 'surrogate' }
  | { t: 'adopt'; kind: 'foster' | 'private' }
  | { t: 'raise'; who: string; value: Kid['raise'] }
  | { t: 'fund'; who: string; amount: number; every?: boolean }
  | { t: 'premed'; value: boolean }
  | { t: 'path'; value: string | null }
  | { t: 'studyTest'; value: string | null }
  | { t: 'studyMcat'; value: boolean }
  | { t: 'cpaPlan'; sections: string[]; study: string }
  | { t: 'extraCover'; value: boolean }
  | { t: 'applyCollege'; id: string }
  | { t: 'enroll'; id: string }
  | { t: 'ged' }
  | { t: 'changeMajor'; major: string }
  | { t: 'leaveSchool' }
  | { t: 'applyJob'; openingId: string }
  | { t: 'quitJob'; firm?: string }
  | { t: 'firmMain'; firm: string }
  | { t: 'firmMove'; from: string; to: string; amount: number }
  | { t: 'grow'; n: number; pay: 'cash' | 'loan'; firm?: string }
  | { t: 'firmBoss'; value: Firm['boss']; firm?: string }
  | { t: 'deal'; act: 'study' | 'buy' | 'plan' | 'lead' | 'sell'; id: string; value?: string }
  | { t: 'startFund'; name?: string }
  | { t: 'raiseFund' }
  | { t: 'partnerIn'; who: string; share: number; runs: 'you' | 'both'; out: 'fair' | 'slow' | 'shake'; firm?: string }
  | { t: 'partnerOut'; who: string; firm?: string }
  | { t: 'putIn'; how: 'fix' | 'name' | 'loan' | 'save'; amount: number; firm?: string }
  | { t: 'firmStaff'; value: Firm['staff']; firm?: string }
  | { t: 'firmKeep'; value: Firm['keep']; firm?: string }
  | { t: 'firmDraw'; amount: number; firm?: string }
  | { t: 'firmHabit'; id: string; on: boolean; firm?: string }
  | { t: 'firmBids'; firm?: string }
  | { t: 'firmPush'; id: string; firm?: string }
  | { t: 'firmSell'; id: string; firm?: string }
  | { t: 'bringIn'; who: string; firm?: string }
  | { t: 'handOver'; who: string; firm?: string }
  | { t: 'askRaise' }
  | { t: 'askPromotion' }
  | { t: 'moreClasses' }
  | { t: 'retire' }
  | { t: 'lifestyle'; value: Lifestyle }
  | { t: 'housing'; value: Housing }
  | { t: 'rent'; id: string }
  | { t: 'couch'; who: string }
  | { t: 'sleep'; at: 'shelter' | 'car' }
  | { t: 'freeTime'; value: FreeTime }
  | { t: 'move'; city: string }
  | { t: 'save'; key: 'k401' | 'roth' | 'brokerage'; value: number }
  | { t: 'mix'; value: Mix }
  | { t: 'studentPlan'; value: Money['studentPlan'] }
  | { t: 'insured'; value: boolean }
  | { t: 'prepay'; loanId: string; amount: number }
  | { t: 'payCard'; amount: number }
  | { t: 'refinance'; loanId: string }
  | { t: 'will'; percent: number }
  | { t: 'invest'; amount: number } // cash to brokerage, negative sells
  | { t: 'withdraw401k'; amount: number }
  | { t: 'withdrawRoth'; amount: number }
  | { t: 'bankruptcy' }
  | { t: 'addGoal'; kind: GoalKind; target: number; byAge: number; carId?: string }
  | { t: 'dropGoal'; id: string }
  | { t: 'inspect'; listing: string }
  | { t: 'haggle'; listing: string; ask: string }
  | { t: 'buyCar'; listing: string; pay: 'cash' | 'loan'; down: number; months: number; tradeIn: string | null }
  | { t: 'buyHome'; listing: string; pay: 'cash' | 'loan'; down: number; years: number; use: HomeUse }
  | { t: 'homeUse'; homeId: string; value: HomeUse }
  | { t: 'homeCare'; homeId: string; value: Home['care'] }
  | { t: 'renovate'; homeId: string; work: string }
  | { t: 'fixHome'; homeId: string }
  | { t: 'refiHome'; homeId: string; years: number; cashOut: number }
  | { t: 'sellHome'; homeId: string }
  | { t: 'giveHome'; homeId: string; personId: string }
  | { t: 'upgradeCar'; carId: string; upgrade: string }
  | { t: 'giveCar'; carId: string; personId: string }
  | { t: 'sellCar'; carId: string }
  | { t: 'carCare'; carId: string; value: Car['care'] }
  | { t: 'carCoverage'; carId: string; value: Car['coverage'] }

export interface StepResult { state: Life; events: LogEntry[]; error?: string }

// ---- Conditions and effects shared by jobs and events ----
export type Range = [number, number | null]
export interface Cond {
  /** A degree from one of these programs, and no criminal record */
  degree?: string[]; clean?: boolean
  age?: Range; edu?: string[]; major?: string[]; gpa?: Range; network?: Range; internship?: string[]; exp?: Record<string, number>; hard?: Record<string, number>
  expYears?: number; expYearsMax?: number; license?: string[]; notLicense?: string[]; cash?: Range; perf?: Range; group?: string[]; career?: string[]
  level?: Range; jobYears?: Range; employed?: boolean; retired?: boolean; inSchool?: boolean; program?: string[]; resident?: boolean; attending?: boolean
  housing?: string[]; lifestyle?: string[]; freeTime?: string[]; flag?: string[]; notFlag?: string[]; economy?: string[]
  netWorth?: Range; income?: Range; debt?: Record<string, number>; invested?: Range; k401?: Range; car?: boolean; city?: string[]; carLevel?: Range; carCondition?: Range; hasFriend?: boolean
  /** Who you are with: any of partner, fiance, spouse, or none. kids is how many you have, kidAge that one of them is in this range */
  partner?: string[]; partnerRel?: Range; together?: boolean; kids?: Range; kidAge?: Range; hasEx?: boolean
  /** Who it is about has to be in this spot: working, about to move up, out of work, retired or single */
  person?: Partial<Record<'parent' | 'friend' | 'sibling' | 'partner', 'works' | 'rises' | 'plant' | 'retired' | 'single'>>
  hasParent?: boolean; legacy?: 'any' | 'close' | 'distant' | 'spoiled' | 'home'; hasSibling?: boolean; parents?: Range; stage?: string[]; club?: string[]; study?: string[]; hours?: string[]; trouble?: Range; stats?: Partial<Record<StatKey, Range>>; credit?: Range; insured?: boolean; wealth?: string[]; effort?: string[]; trend?: string[]; parentAge?: Range; grandkids?: boolean; coverage?: string[]; ownsHome?: boolean; livesInHome?: boolean; landlord?: boolean; yard?: boolean; idle?: boolean; homeCondition?: Range
  /** Where you live, whoever owns it: 0 to 100, and minutes each way to work */
  safety?: Range; commute?: Range; placeCondition?: Range; landlordCare?: Range; mates?: Range; carCare?: string[]; homeCare?: string[]
  /** Years you have kept a habit from habits.json, and years since you last did something */
  habit?: Record<string, Range>; last?: Record<string, Range>
  /** What you specialize in now, and years put into specialties */
  track?: string[]; trackYears?: Record<string, number>
  /** School: how well known you are, who you sit with, how well professors know you, how it is going with your roommate, and which year of college */
  pop?: Range; crowd?: string[]; prof?: Range; roomie?: Range; campus?: Range
  /** On a team in one of these sports, and where, in what role, with which plan */
  team?: SportId[]; teamAt?: Team['at'][]; role?: TeamRole[]; teamWork?: TeamWork[]; stars?: Range; athletic?: Range; tier?: Range; scholar?: boolean
  /** Seasons on a pro roster, seasons of college ball, and how many people know your name */
  pro?: Range; ball?: Range; fans?: Range
  /** A pro career: where it is now, and everything a pro has to live with. after is years since the last game */
  play?: { at?: Pro['at'][]; league?: League[]; role?: TeamRole[]; pos?: string[]; season?: Range; after?: Range; wear?: Range; habit?: Range; kin?: Range; earned?: Range; who?: Money['who'][]; left?: Range }
  /** Your own business: how many places it has, and whether a grown child works in it */
  places?: Range; kin?: boolean
  /** Years on a student rocket, airplane or wind tunnel */
  hands?: Range
  /** An aerospace job: what sort of employer, where the program is, whether a review comes next year, and where the clearance stands */
  aero?: { kind?: AeroKind[]; stage?: string[]; gate?: boolean; build?: AeroBuild[]; clear?: Clearance['state'][]; judge?: Range; health?: Range; step?: Range; path?: 'tech' | 'lead' | 'space'; stock?: Range }
}
/** A fixed number, a random range, a share of something you have, or a named amount like "-cost" or "cost*0.5". */
export type Amount = number | string | Range | { income?: number; cash?: number; brokerage?: number; min?: number; max?: number }
export interface Fx {
  stats?: Partial<Record<StatKey, number>>; cash?: Amount; medical?: Amount; loan?: Amount; rel?: Partial<Record<'friend' | 'parents' | 'sibling' | 'all' | 'partner' | 'kid' | 'kids' | 'ex' | 'inlaws' | 'found' | 'roomie', number>>; kid?: Partial<Kid['stats']>
  flag?: string[]; unflag?: string[]; impact?: number; perf?: number; network?: number; credit?: number; payPct?: number; losejob?: string; promote?: boolean
  carCondition?: number; carNote?: string; homeCondition?: number; homeValuePct?: number; brokeragePct?: number; endFriend?: boolean; win?: string; regret?: string; accident?: boolean
  toBrokerage?: Amount; newFriend?: boolean; offer?: boolean; bankruptcy?: boolean; mix?: Mix; gpa?: number; trouble?: number
  /** Growing up: a baby arrives, or you change schools */
  baby?: boolean; newSchool?: boolean
  /** What happened to somebody by name. Their page, job and history change to match */
  who?: Happen[]
  /** How well known you are at school, how well your professors know you, and a club that takes you in */
  pop?: number; prof?: number; club?: string; /** On a team: skill, training and what scouts think */ skill?: number; fit?: number; scout?: number
  /** Playing for a living: kin is a share of this year's pay you give family every year (-1 ends it), habit moves what the good life costs, held is a share pulled out of the friend's fund */
  pro?: { kin?: number; habit?: number; fans?: number; chem?: number; wear?: number; who?: Money['who']; held?: number; points?: number }
  /** The car or the person a storyline has been about becomes yours */
  car?: { condition: number; note: string }; found?: boolean
  /** The place you rent: what it costs, what shape it is in, how safe the block is. out means you have to leave it, neighbor turns the one next door into a friend */
  /** Another employer makes you an offer this much over what you make. track moves you into a specialty for free */
  poach?: number; track?: string
  /** Aerospace: judgment, how ready the program is, a lost year, a canceled program, the clearance, the stock, a job at the startup in the event, or a move into management */
  aero?: { judge?: number; health?: number; slip?: 1; cancel?: boolean; clear?: 'review' | 'held'; stock?: number; lead?: boolean; flew?: boolean }
  /** Coaching: skill, how close you are to being fired, and how good the roster is */
  coach?: { craft?: number; seat?: number; build?: number }
  /** Your business: word of mouth, places opened or lost, what one place makes, and money left inside it */
  firm?: { rep?: number; places?: number; base?: number; fund?: Amount }
  rentPct?: number; placeCondition?: number; placeSafety?: number; out?: boolean; neighbor?: 'next' | 'upstairs'
}
export interface Outcome { proceeds?: Record<string, number>; p?: number; text: string; fx?: Fx; follow?: { event: string; in: [number, number] }; kind?: LogKind }
export interface EventChoice { id?: string; label: string; detail?: string; when?: Cond; cost?: Amount; boost?: Partial<Record<StatKey, number>>; outcomes: Outcome[] }
export interface GameEvent {
  id: string; title: string; text: string; when: Cond; weight: number; tone: 'good' | 'bad' | 'mixed'; news?: 1 | 2 | 4; scheduled?: boolean; /** Big enough to stop the years before 11 for */ shapes?: true
  /** A situation people land in more than once, like stress. Each topic has at least eight events, and each one happens once in a life */
  topic?: string
  choices?: EventChoice[]; outcomes?: Outcome[]; amounts?: Record<string, Amount>
  /** What has already happened to somebody by the time you read the card */
  start?: Happen[]
  /** Part of a story that plays out over years. cars is what might be under the tarp */
  /** Real words the card explains under itself */
  terms?: string[]
  story?: { name: string; part: number }; cars?: string[]
  /** Which part happens instead if the person it is about has died */
  gone?: string
  /** The share of lives this can ever happen in. Missing means all of them */
  lives?: number
  /** The old choice this comes from. flag says when it was made, {then} is how old you were */
  cause?: { flag?: string; text: string }
}
