// Shape rules for every data file. Used by the build and the tests, never shipped to the phone.
import { z } from 'zod'

const src = z.string().refine(s => s === 'tuning' || /^https?:\/\//.test(s), 'source must be a URL or "tuning"')
const cited = { source: src.optional(), check: z.string().optional() }
const share = z.number().min(0).max(1)
const pay = z.number().positive()
const range = z.tuple([z.number(), z.number().nullable()])
const stat = z.enum(['health', 'happiness', 'smarts', 'looks', 'discipline', 'reputation', 'stress'])
const byStat = <T extends z.ZodType>(t: T) => z.partialRecord(stat, t)
const strings = z.array(z.string()).min(1)

const sport = z.enum(['football', 'basketball'])
const role = z.enum(['bench', 'rotation', 'starter', 'captain', 'star'])

const aeroKind = z.enum(['defense', 'commercial', 'space', 'gov'])
const aeroStage = z.enum(['concept', 'design', 'detail', 'build', 'flight', 'service'])
const aeroBuild = z.enum(['aircraft', 'engine', 'rocket', 'craft'])
export const cond = z.strictObject({
  degree: strings, clean: z.boolean(), city: strings, age: range, edu: strings, major: strings, gpa: range, network: range, internship: strings, exp: z.record(z.string(), z.number()), hard: z.record(z.string(), z.number()), expYears: z.number(), expYearsMax: z.number(),
  license: strings, notLicense: strings, cash: range, perf: range, group: strings, career: strings, level: range, jobYears: range, employed: z.boolean(), retired: z.boolean(), inSchool: z.boolean(),
  program: strings, resident: z.boolean(), attending: z.boolean(), housing: strings, lifestyle: strings, freeTime: strings, flag: strings, notFlag: strings, economy: z.array(z.enum(['boom', 'normal', 'recession'])),
  netWorth: range, income: range, debt: z.record(z.string(), z.number()), invested: range, k401: range, car: z.boolean(), carLevel: range, carCondition: range, hasFriend: z.boolean(), hasParent: z.boolean(),
  partner: z.array(z.enum(['partner', 'fiance', 'spouse', 'none'])).min(1), partnerRel: range, together: z.boolean(), kids: range, kidAge: range, hasEx: z.boolean(),
  person: z.partialRecord(z.enum(['parent', 'friend', 'sibling', 'partner']), z.enum(['works', 'rises', 'plant', 'retired', 'single'])),
  legacy: z.enum(['any', 'close', 'distant', 'spoiled', 'home']), hasSibling: z.boolean(), parents: range, stage: z.array(z.enum(['elementary', 'middle', 'high'])), club: strings, study: z.array(z.enum(['hard', 'coast', 'slack'])), hours: z.array(z.enum(['none', 'few', 'lots'])), trouble: range,
  stats: byStat(range), credit: range, insured: z.boolean(), wealth: strings, effort: strings, trend: strings, parentAge: range, grandkids: z.boolean(), coverage: strings, ownsHome: z.boolean(), livesInHome: z.boolean(), landlord: z.boolean(), yard: z.boolean(), idle: z.boolean(), homeCondition: range,
  track: strings, trackYears: z.record(z.string(), z.number()), places: range, kin: z.boolean(),
  pop: range, crowd: strings, prof: range, roomie: range, campus: range,
  team: z.array(sport), teamAt: z.array(z.enum(['middle', 'high', 'juco', 'college'])), role: z.array(role), teamWork: z.array(z.enum(['coast', 'practice', 'hard'])), stars: range, athletic: range, tier: range, scholar: z.boolean(),
  pro: range, ball: range, fans: range,
  play: z.strictObject({ at: z.array(z.enum(['team', 'farm', 'abroad', 'free', 'done'])), league: z.array(z.enum(['nfl', 'nba', 'wnba'])), role: z.array(role), pos: strings, season: range, after: range, wear: range, habit: range, kin: range, earned: range, who: z.array(z.enum(['none', 'planner', 'seller', 'friend'])), left: range }).partial(),
  hands: range, aero: z.strictObject({ kind: z.array(aeroKind), stage: z.array(aeroStage), gate: z.boolean(), build: z.array(aeroBuild), clear: z.array(z.enum(['none', 'waiting', 'held', 'review', 'denied', 'lapsed'])), judge: range, health: range, step: range, path: z.enum(['tech', 'lead', 'space']), stock: range }).partial(),
  safety: range, commute: range, placeCondition: range, landlordCare: range, mates: range, carCare: strings, homeCare: strings, habit: z.record(z.string(), range), last: z.record(z.string(), range),
}).partial()
const kidStats = z.partialRecord(z.enum(['health', 'happiness', 'smarts', 'looks', 'discipline']), z.number())
const amount = z.union([z.number(), z.string().regex(/^-?\w+(\*[\d.]+)?$/), range, z.strictObject({ income: z.number(), cash: z.number(), brokerage: z.number(), min: z.number(), max: z.number() }).partial()])
/** What an event does to somebody by name. systems/happen.ts carries it out. */
const happen = z.strictObject({
  who: z.enum(['parent', 'friend', 'sibling', 'partner', 'kid', 'coworker', 'boss', 'found']), did: z.enum(['laidoff', 'back', 'up', 'raise', 'quit', 'job', 'lead', 'retire', 'tried', 'own', 'out', 'left', 'vp', 'mine', 'wed', 'split', 'home', 'car', 'money', 'ill', 'die', 'note']),
  pay: z.number().min(0.2).max(2).optional(), career: z.string().optional(), title: z.string().optional(), why: z.string().optional(), note: z.string().optional(), way: z.enum(['up', 'down', 'gift']).optional(), bad: z.literal(true).optional(), mine: z.literal(true).optional(), mate: z.string().optional(), cash: z.string().optional(), at: z.string().optional(),
}).refine(h => h.did !== 'note' || !!h.note, 'a note needs its words').refine(h => h.did !== 'raise' || !!h.pay, 'a raise needs a number').refine(h => h.did !== 'money' || !!h.cash, 'money needs an amount')
const fx = z.strictObject({
  who: z.array(happen).min(1),
  stats: byStat(z.number()), cash: amount, medical: amount, loan: amount, rel: z.partialRecord(z.enum(['friend', 'parents', 'sibling', 'all', 'partner', 'kid', 'kids', 'ex', 'inlaws', 'found', 'roomie']), z.number()), kid: kidStats, flag: strings, unflag: strings, impact: z.number(), perf: z.number(),
  network: z.number(), credit: z.number(), payPct: z.number(), losejob: z.string(), promote: z.boolean(), carCondition: z.number(), carNote: z.string(), homeCondition: z.number(), homeValuePct: z.number(), brokeragePct: z.number(), endFriend: z.boolean(), win: z.string(),
  regret: z.string(), accident: z.boolean(), toBrokerage: amount, newFriend: z.boolean(), offer: z.boolean(), bankruptcy: z.boolean(), mix: z.enum(['growth', 'balanced', 'cautious']), gpa: z.number(), trouble: z.number(),
  baby: z.boolean(), newSchool: z.boolean(), pop: z.number(), prof: z.number(), club: z.string(), skill: z.number(), fit: z.number(), scout: z.number(),
  pro: z.strictObject({ kin: z.number().min(-1).max(0.3), habit: z.number().min(-0.9).max(1), fans: z.number(), chem: z.number(), wear: z.number(), who: z.enum(['none', 'planner', 'seller', 'friend']), held: z.number().min(0).max(1), points: z.number() }).partial(),
  car: z.strictObject({ condition: z.number().min(20).max(100), note: z.string() }), found: z.boolean(),
  poach: z.number().min(0).max(0.6), track: z.string(), coach: z.strictObject({ craft: z.number().min(-6).max(6), seat: z.number().min(-40).max(40), build: z.number().min(-10).max(10) }).partial(), aero: z.strictObject({ judge: z.number().min(-12).max(12), health: z.number().min(-40).max(40), slip: z.literal(1), cancel: z.boolean(), clear: z.enum(['review', 'held']), stock: z.number().min(-1).max(3), lead: z.boolean(), flew: z.boolean() }).partial(),
  firm: z.strictObject({ rep: z.number(), places: z.number().int(), base: z.number(), fund: amount }).partial(),
  rentPct: z.number(), placeCondition: z.number(), placeSafety: z.number(), out: z.boolean(), neighbor: z.enum(['next', 'upstairs']),
}).partial()
const kind = z.enum(['good', 'bad', 'info', 'money', 'work', 'school', 'car', 'home', 'choice', 'people'])
const outcomes = z.array(z.strictObject({ proceeds: z.record(z.string(), share).refine(o => Math.abs(Object.values(o).reduce((a, b) => a + b, 0) - 1) < 0.00001).optional(), p: share.optional(), text: z.string().min(8), fx: fx.optional(), kind: kind.optional(), follow: z.strictObject({ event: z.string(), in: z.tuple([z.number().int().min(1), z.number().int()]) }).optional() })).min(1)
  .refine(list => list.length === 1 || Math.abs(list.reduce((a, o) => a + (o.p ?? 0), 0) - 1) < 0.011, 'outcome odds must add up to 1')
export const eventFile = z.strictObject({
  source: src,
  events: z.array(z.strictObject({
    id: z.string().regex(/^[a-z0-9_]+$/), title: z.string().max(48), text: z.string(), when: cond, start: z.array(happen).min(1).optional(), weight: z.number().min(0), tone: z.enum(['good', 'bad', 'mixed']), news: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional(), scheduled: z.boolean().optional(), shapes: z.literal(true).optional(), topic: z.string().optional(),
    amounts: z.record(z.string(), amount).optional(), outcomes: outcomes.optional(), story: z.strictObject({ name: z.string(), part: z.number().int().min(1) }).optional(), cars: strings.optional(), gone: z.string().optional(), lives: share.optional(), terms: strings.optional(), cause: z.strictObject({ flag: z.string().optional(), text: z.string().min(8).max(90) }).optional(),
    choices: z.array(z.strictObject({ label: z.string().max(64), detail: z.string().max(64).optional(), when: cond.optional(), cost: amount.optional(), boost: byStat(z.number()).optional(), outcomes })).min(2).max(4).optional(),
  }).refine(e => !!e.choices !== !!e.outcomes, 'an event has choices or outcomes, not both')),
})

const spot = z.strictObject({ safety: z.number(), commute: z.number(), condition: z.number(), landlord: z.number() })
export const rentalsFile = z.looseObject({
  source: src, sizes: z.array(z.strictObject({ id: z.string(), in: strings, housing: z.enum(['roommates', 'alone']), name: z.string(), rent: z.number(), mates: z.number().int() })), hints: z.record(z.string(), strings),
  other: z.record(z.string(), spot), nest: z.looseObject({ source: src }),
})
const crime = z.strictObject({ rate: z.number().min(5).max(9000), year: z.number().int(), ...cited })
const tier3 = z.enum(['cheap', 'middle', 'high'])
const hood = z.strictObject({
  id: z.string().regex(/^[a-z0-9_]+$/), name: z.string(), tier: tier3, out: z.literal(true).optional(), rent: z.number().min(400).max(9000), home: z.number().min(30000).max(9e6), ...cited, kinds: strings.min(1),
  commute: z.strictObject({ source: src, minutes: z.number().min(4).max(75) }), schools: z.strictObject({ source: src, level: z.number().int().min(1).max(5) }), crime: crime.optional(), line: z.string().min(20).max(130), up: z.string().min(20).max(130).optional(),
}).refine(h => h.tier !== 'cheap' || !!h.up, 'a cheap neighborhood needs an upside')
export const hoodsFile = z.looseObject({
  source: src, kinds: z.record(z.string(), z.strictObject({ word: z.string(), types: strings })), generic: z.array(z.looseObject({ id: z.string(), tier: tier3, kinds: strings, line: z.string() })).length(6),
  cities: z.record(z.string(), z.strictObject({ crime, hoods: z.array(hood).min(8).max(10) })),
})
export const habitsFile = z.strictObject({ source: src, note: z.string(), habits: z.array(z.strictObject({ id: z.string().regex(/^[a-z_]+$/), when: cond })).min(5) })

const bracket = z.array(z.object({ upTo: z.number().nullable(), rate: share })).min(1)
const effort = z.strictObject({ id: z.enum(['low', 'mid', 'high']), label: z.string(), detail: z.string(), perf: z.number().min(0).max(100), hours: z.number(), stress: z.number(), happy: z.number(), rel: z.number(), pay: z.number(), health: z.number() })
const level = z.strictObject({
  id: z.string(), title: z.string(), pay: z.tuple([pay, pay, pay]).refine(p => p[0] <= p[1] && p[1] <= p[2], 'pay must go low, mid, high'), bonus: z.tuple([z.number(), z.number()]).optional(), minYears: z.number(), maxYears: z.number().optional(),
  pool: z.string().optional(), sale: z.number().optional(), ready: z.number().min(0).max(80).optional(), stress: z.number().min(0).max(100), needs: cond.optional(), special: z.enum(['apprentice', 'resident', 'specialtyPay', 'partner', 'managing', 'early', 'between', 'mid']).optional(), odds: share.optional(), seat: z.string().optional(), passed: z.string().optional(), summit: z.literal(true).optional(), ...cited,
})
const career = z.strictObject({
  id: z.string(), group: z.string(), name: z.string(), effort: z.string(), blurb: z.string(), pools: z.array(z.strictObject({ pool: z.string(), weight: z.number(), shift: z.number(), stress: z.number() })).min(1),
  cityAdjust: z.number(), onlyCities: strings.optional(), layoff: share, match: z.strictObject({ rate: share, upTo: share }), impact: z.number(), joy: z.number(), pension: z.number().optional(), pensionYears: z.number().optional(), contract: z.number().optional(), selfEmployed: z.boolean().optional(),
  swing: z.number().optional(), startCost: z.number().optional(), startLoan: pay.optional(), sale: z.number().optional(), brand: z.string().optional(), maxAge: z.number().optional(), out: z.string().optional(), payFromMajor: z.boolean().optional(), anywhere: z.literal(true).optional(), entries: z.array(z.strictObject({ level: z.number().int(), when: cond })), levels: z.array(level).min(1), ...cited,
})
const exam = z.strictObject({
  id: z.string(), license: z.string(), name: z.string(), word: z.string(), after: strings.optional(), majors: strings.optional(), when: cond.optional(), tip: z.string(), need: pay, close: pay, base: z.number(), smarts: z.number(), gpa: z.number(), perf: z.number(), retake: pay, fee: pay,
}).refine(e => !!e.after !== !!e.when, 'an exam follows a school or needs experience, not both')
export const jobsFile = z.looseObject({ special: z.array(career).min(1), exams: z.looseObject({ list: z.array(exam) }), groups: z.record(z.string(), z.string()), licenses: z.record(z.string(), z.string()), efforts: z.record(z.string(), z.unknown()), careers: z.array(career).min(1), specialties: z.array(z.strictObject({ id: z.string(), name: z.string(), title: z.string(), pay, years: z.number().int(), bar: z.number(), research: z.number(), stress: z.number(), ...cited })).length(5) })
const track = z.strictObject({
  id: z.string().regex(/^[a-z0-9_]+$/), family: z.string(), careers: strings.min(1), name: z.string().max(34), tag: z.string().max(26), blurb: z.string(), pay: z.number().min(0.8).max(1.4), stress: z.number().min(-15).max(12), hours: z.number().min(-18).max(10), after: z.number().int().min(0), needs: cond, near: z.array(z.string()), layoff: z.number(),
  slump: z.number().optional(), trend: z.record(z.string(), z.number()).optional(), base: strings.optional(), title: z.string().optional(), fellow: z.number().int().optional(), impact: z.number().optional(), joy: z.number().optional(), rel: z.number().optional(), danger: share.optional(), hurt: z.string().optional(),
  boost: z.strictObject({ license: z.string().optional(), degree: z.string().optional(), pay: share }).refine(b => !b.license !== !b.degree, 'a boost comes from a license or a degree').optional(), hide: z.boolean().optional(), exits: z.array(z.strictObject({ to: z.string(), level: z.number().int(), years: z.number().int().min(1), why: z.string(), perf: z.number().optional() })), ...cited,
}).refine(t => !t.danger === !t.hurt, 'danger needs a line for when it goes wrong').refine(t => !t.base === !t.title, 'a fellowship has a base and a title')
export const tracksFile = z.strictObject({
  note: z.string(), source: src, pivot: z.strictObject({ easy: z.number(), late: z.number(), perf: z.number(), nearPerf: z.number(), ramp: z.array(share).min(2), note: z.string().optional(), ...cited }), fellow: z.strictObject({ pay, hours: z.number(), stress: z.number(), ...cited }),
  families: z.array(z.strictObject({ id: z.string(), name: z.string(), group: z.string(), word: z.string(), ask: z.string().max(48), text: z.string(), lines: strings.optional() })), tracks: z.array(track),
})
export const effortGroup = z.looseObject({ title: z.string(), options: z.array(effort).length(3) })
export const carsFile = z.looseObject({
  colors: z.array(z.looseObject({ id: z.string(), hex: z.string().regex(/^#[0-9a-f]{6}$/i) })).min(4),
  models: z.array(z.strictObject({
    id: z.string(), level: z.number().int(), name: z.string(), body: z.enum(['compact', 'suv', 'sedan', 'sport_sedan', 'mid_engine', 'mid_engine_wide']), isNew: z.boolean(), price: pay, miles: z.number().min(0), age: z.number().min(0),
    feel: z.string(), react: z.string(), maintain: pay, fuel: pay, insure: pay, reliability: z.number().min(0).max(100), looks: z.number(), joy: z.number(), drop: share, firstDrop: share, floor: z.number(), hp: pay, zero60: pay, ...cited,
  })).length(7),
})
const KINDS = z.enum(['economy', 'family', 'truck', 'ev', 'sport', 'muscle', 'luxury', 'sportlux', 'supercar', 'exotic', 'ultralux', 'modern_classic', 'classic', 'hyper'])
const BODIES = z.enum(['compact', 'suv', 'sedan', 'sport_sedan', 'mid_engine', 'mid_engine_wide', 'hatch', 'coupe', 'roadster', 'truck', 'van', 'wagon', 'rear_engine', 'hyper', 'classic'])
export const catalogFile = z.looseObject({
  models: z.array(z.strictObject({
    id: z.string().regex(/^[a-z0-9_]+$/), make: z.string(), name: z.string(), body: BODIES, kind: KINDS, years: z.tuple([z.number().int(), z.number().int()]), used: z.record(z.string().regex(/^(19|20)\d\d$/), pay),
    trims: z.array(z.strictObject({ name: z.string(), hp: pay, x: z.number().min(0.4).max(6), msrp: pay.optional(), from: z.number().int().optional(), to: z.number().int().optional() })).min(1),
    rel: z.number().min(0).max(100).optional(), joy: z.number().optional(), looks: z.number().optional(), fuel: pay.optional(), fade: z.number().optional(), lux: z.boolean().optional(), ...cited,
  })).min(120),
})
const paint = z.strictObject({ id: z.string().regex(/^[a-z0-9]+(_[a-z0-9]+)+$/), name: z.string(), hex: z.string().regex(/^#[0-9a-f]{6}$/i) })
export const paintsFile = z.strictObject({ note: z.string(), makes: z.record(z.string(), z.array(paint).min(1)), models: z.record(z.string(), z.array(paint).min(1)), ...cited })
const words = z.record(z.string(), z.string().min(3).max(130))
/** Playing on as a child or grandchild. */
export const heirsFile = z.strictObject({
  will: z.array(z.number().int().min(0).max(100)), close: z.number(), distant: z.number(), spoiled: z.number(), changed: z.string(), invest: z.string(), invested: z.string(),
  source: z.string(), note: z.string(), most: z.number().int().min(30).max(75), start: z.strictObject({ none: z.number(), trade: z.number(), degree: z.number(), graduate: z.number(), stop: z.number() }), majors: z.record(z.string(), z.string()),
  save: z.strictObject({ share: z.number(), luck: z.tuple([z.number(), z.number()]), retire: z.number(), cash: z.number(), credit: z.tuple([z.number(), z.number(), z.number()]) }), loanYears: z.number(), wear: z.strictObject({ from: z.number(), health: z.number() }),
  cars: z.strictObject({ family: z.number(), nice: z.number() }), rel: z.record(z.string(), z.tuple([z.number(), z.number()])), grief: z.strictObject({ parent: z.number(), grand: z.number() }), grandCar: z.number().min(0).max(1), keep: z.number().int(),
  trust: z.strictObject({ note: z.string(), rate: z.number(), stock: z.number() }), lines: words, card: words,
  firm: z.strictObject({ most: z.number(), cover: z.number(), title: z.string(), text: z.string(), run: z.string(), runNote: z.string(), runLoan: z.string(), tooMuch: z.string(), sell: z.string(), sellNote: z.string(), sellIdle: z.string(), sold: z.string() }),
})
const n = z.number(), some = z.array(z.string().min(10).max(150)).min(3)
/** How a business you own grows. */
const dots = z.number().int().min(0).max(5)
export const formsFile = z.strictObject({
  ...cited, note: z.string(),
  list: z.array(z.strictObject({ id: z.enum(['gp', 'lp', 'llc', 's', 'c']), name: z.string().max(24), tag: z.string().max(48), line: z.string().max(140), tax: z.enum(['pass', 's', 'c']), partner: z.enum(['general', 'limited']).optional(), protect: z.number(), raise: pay, meters: z.strictObject({ protect: dots, taxes: dots, paper: dots, raise: dots }), fee: pay, start: z.number().min(0), pros: strings, cons: strings, source: src })).length(5),
  tax: z.strictObject({ corp: share, note: z.string(), source: src }), wage: z.strictObject({ you: share, manager: share, office: share, least: pay, most: pay, note: z.string(), source: src }),
  sTax: z.strictObject({ name: z.string(), fee: pay, start: pay, wait: pay, source: src, note: z.string() }),
  cover: z.array(z.strictObject({ id: z.enum(['none', 'basic', 'full']), label: z.string(), detail: z.string().max(70), pays: share, cost: z.number() })).length(3),
  claims: z.strictObject({ size: z.tuple([pay, pay]), big: share, times: pay, grow: pay, most: share, partner: share, borrow: share, source: src, note: z.string() }),
  risks: z.array(z.strictObject({ kinds: strings, odds: share, word: z.string().max(60), lines: strings })), partnerLine: z.string(),
  split: z.strictObject({ options: z.array(share), close: pay, bill: z.number(), source: src, note: z.string() }), lines: z.record(z.string(), z.string()),
  cpa: z.strictObject({ fee: pay, friend: share, close: pay, good: pay, gap: pay, more: pay, source: src, careers: strings, note: z.string() }), risk: z.strictObject({ words: strings, at: z.array(share) }),
})
const rung = z.strictObject({ t: z.string().max(34), per: n, pay: pay.optional(), c: z.tuple([z.string(), n.int()]).optional() })
/** The people inside a business. */
export const staffFile = z.strictObject({
  source: src, check: z.string(), note: z.string(), kinds: z.record(z.string(), z.strictObject({ rungs: z.array(rung).min(3).max(6), fields: strings.optional() })), same: z.record(z.string(), z.string()),
  desks: z.record(z.string(), z.tuple([z.string(), z.string()])), places: z.array(z.string()).min(12),
  office: z.strictObject({ note: z.string(), from: z.array(n), seats: z.array(z.array(z.tuple([z.string(), pay]))), regional: z.strictObject({ t: z.string(), pay, from: n, each: n, share }) }),
  way: z.strictObject({ note: z.string(), stay: z.tuple([n, n]), age: z.tuple([n, n]), perf: z.tuple([n, n]), lean: n, extra: n, grow: z.tuple([n, n]), slack: share, part: share, fair: share }),
  crew: z.strictObject({ note: z.string(), most: n, boost: share, each: share, share }), raise: z.strictObject({ by: share, happy: n, most: n }), talk: z.strictObject({ happy: n, perf: n }), letgo: z.strictObject({ rep: n, kin: n }),
  years: z.strictObject({ note: z.string(), odds: share, offer: share, star: n, bid: z.tuple([n, n]), beat: n, share, leave: n, passed: n, drift: share, sour: n, wait: share }),
  lines: z.record(z.string(), z.union([z.string(), strings])), cards: z.record(z.string(), z.record(z.string(), z.union([z.string(), strings, z.record(z.string(), z.string())]))),
})
/** Things that show up gray until you can use them. */
export const locksFile = z.strictObject({
  ...cited, note: z.string(), list: z.array(z.strictObject({ id: z.string(), title: z.string().optional(), what: z.string().optional(), need: z.string().optional(), age: n.int().optional() }).refine(l => !!l.need || l.age !== undefined, 'a lock has to say what opens it')),
})
/** Who is above you at work, for every career. */
export const chainsFile = z.strictObject({
  ...cited, note: z.string(), most: n.int(), least: n.int(), rare: share,
  pace: z.strictObject({ note: z.string(), slow: n, skill: n, drive: n, chance: z.strictObject({ boom: share, normal: share, recession: share }), seat: share }),
  crowd: share, stuck: share, arrive: share, refill: share, retire: z.tuple([n, share]),
  leap: z.strictObject({ fast: share, rest: share, perf: n, pay: share, leave: share, hit: z.tuple([n, n]), title: z.string(), text: z.string(), options: z.record(z.enum(['take', 'aside', 'no']), z.tuple([z.string().max(60), z.string().max(64)])), lines: z.record(z.string(), z.string()) }),
  none: z.string(),
  careers: z.record(z.string(), z.strictObject({ leads: n.int(), usual: z.record(z.string(), n).optional(), rungs: z.array(z.strictObject({ c: z.string().optional(), l: n.int(), of: n.int(), from: n.int().optional(), t: z.union([z.string(), z.strictObject({ hs: z.string(), college: z.string(), pro: z.string() }), z.strictObject({ company: z.string(), gov: z.string() })]).optional(), why: z.string().optional(), pay: n.optional(), rare: z.boolean().optional(), over: z.boolean().optional() })).min(2) })),
})
/** The people you work with. */
export const contactsFile = z.strictObject({
  source: src, note: z.string(), team: z.strictObject({ peers: z.tuple([n, n]), under: n, from: n }), rel: z.tuple([n, n]), near: n, fade: n, calm: n, gone: n, keep: n, retire: n, move: share, up: share, news: n,
  catch: z.strictObject({ rel: n, happy: n }), ask: z.strictObject({ rel: n, cost: n, every: n, pay: z.tuple([n, n]) }), leads: z.strictObject({ rel: n, every: n, rep: n }),
  recruit: z.strictObject({ rel: n, pay: n, rep: n, boss: n, raise: n, happy: n, reach: share, close: n }), how: z.record(z.string(), z.string()), exec: z.string(), lines: z.record(z.string(), strings), doing: z.string(), empty: z.string(),
})
export const firmsFile = z.strictObject({
  source: src, check: z.string(), note: z.string(), crowd: share, bend: share, at: z.array(n.int()).length(4), national: n.int(), figures: z.array(pay).min(4),
  rep: z.strictObject({ note: z.string(), start: n, low: n, per: pay, pull: share, noise: n, perf: n, kin: n, size: n, cost: share, effort: z.strictObject({ low: n, mid: n, high: n }) }),
  drift: z.strictObject({ note: z.string(), low: n, high: n, most: n.min(1) }),
  open: z.strictObject({ note: z.string(), down: share, credit: n, cover: n.min(1), calm: share, safe: share, most: pay, odds: share, bill: share, buzz: n, low: share, high: share, fill: share, fillRep: share }),
  brand: z.strictObject({ source: src, note: z.string(), over: n, gain: n, size: n, drop: n, under: n, stages: z.array(z.strictObject({ id: z.string(), name: z.string().max(26), from: n, places: n.int().min(1), customers: share, cost: share, down: share, rate: share, fill: share, safe: share, risk: share, line: z.string().max(90) })).length(5) }),
  habits: z.array(z.strictObject({ id: z.string(), label: z.string().max(28), detail: z.string().max(90), cost: share, rep: pay })).min(5),
  taxes: z.strictObject({ source: src, check: z.string(), note: z.string(), rate: share, wear: share }),
  hot: z.strictObject({ note: z.string(), from: n.int(), over: n, odds: share, most: share, years: n.int(), safe: n.min(1), rep: n, brand: n }),
  shake: z.strictObject({ note: z.string(), from: n.int(), odds: share, low: share, high: share }),
  close: z.strictObject({ note: z.string(), share, lean: pay, extra: pay }), swing: z.strictObject({ note: z.string(), size: share, least: share }),
  sale: z.strictObject({
    source: src, check: z.string(), note: z.string(), small: pay, large: pay, rep: z.tuple([pay, pay]), brand: share, runs: z.strictObject({ you: pay, manager: pay, office: pay }), years: share, yearsMost: n.min(1), growth: share, growthRange: z.tuple([pay, pay]), gear: share, stock: share, fee: z.tuple([share, share]), tax: share,
    seat: z.strictObject({ share, least: pay, most: pay }), push: z.strictObject({ odds: share, up: z.tuple([share, share]), walk: share }), calls: z.strictObject({ from: pay, odds: share, stage: share, gap: n.int() }),
    buyers: z.array(z.strictObject({ id: z.string(), name: z.string().max(30), detail: z.string().max(130), price: z.tuple([pay, pay]), part: share, most: pay.optional(), least: pay.optional(), places: n.int().optional(), boss: z.boolean().optional(), kin: z.boolean().optional() })).min(5),
  }),
  staff: z.array(z.strictObject({ id: z.enum(['lean', 'right', 'extra']), label: z.string().max(20), detail: z.string().max(90), take: pay, people: pay, rep: n, stress: n })).length(3),
  keep: z.array(z.strictObject({ id: z.enum(['home', 'some', 'most']), label: z.string().max(20), detail: z.string().max(110), share })).length(3),
  bosses: z.array(z.strictObject({ id: z.enum(['you', 'manager', 'office']), name: z.string(), need: z.string(), limit: n.int().nullable(), detail: z.string().max(130), share, least: n, people: n, rep: n, stress: n, hours: n })).length(3),
  runs: z.strictObject({ note: z.string(), title: z.string(), words: z.array(z.strictObject({ from: z.number(), word: z.string().max(16) })).min(2), effort: z.record(z.enum(['low', 'mid', 'high']), z.string().max(130)) }),
  several: z.strictObject({ ...cited, note: z.string(), fee: pay, yearly: pay, hours: pay, watch: pay, stress: pay, drag: pay, you: pay, manager: pay, office: pay, least: pay, most: share,
    same: z.strictObject({ customers: z.number().min(0), costs: z.number().min(0), line: z.string() }), links: z.array(z.strictObject({ kinds: z.array(z.string()).min(2), customers: z.number().min(0), costs: z.number().min(0), line: z.string() })).min(3),
    holding: z.strictObject({ name: z.string(), title: z.string(), text: z.string(), made: z.string(), gone: z.string(), moved: z.string(), in: z.string(), out: z.string() }),
    main: z.string(), kept: z.string(), words: z.record(z.enum(['you', 'manager', 'office']), z.string()), flags: z.strictObject({ offer: z.string(), word: z.string(), run: z.string(), slow: z.string(), debt: z.string() }) }),
  keepLeast: z.strictObject({ note: z.string(), amount: pay }), cushion: z.strictObject({ note: z.string(), years: pay }),
  kin: z.strictObject({ ...cited, note: z.string(), close: n, hand: n, years: n, age: n, retire: n, pay: share, least: pay, most: pay, raise: share, cut: share, grow: share, drive: share, slip: share, slump: share, step: share, debt: share }),
  shelves: z.array(z.strictObject({ name: z.string().max(40), kinds: z.array(z.string()).min(1) })),
  kinds: z.record(z.string(), z.strictObject({
    place: z.string(), places: z.string(), verb: z.string().max(34), sales: pay, staff: pay, cost: pay, margin: share, goods: share, other: share, stock: share, times: z.tuple([pay, pay]), market: pay, goodsName: z.string().max(32), national: z.string().max(44), bend: pay.optional(), fall: share.optional(), at: z.array(n.int()).optional(), source: src, check: z.string(),
  })),
  lines: z.strictObject({
    year: z.strictObject({ note: z.string(), slow: some, steady: some, big: some }), boss: z.strictObject({ you: z.string(), manager: z.string(), office: z.string() }),
    opened: z.string(), loan: z.string(), closed: z.string(), slump: z.string(), hot: z.string(), cooled: z.string(), cushion: z.string(), draw: z.string(), shaken: z.string(), record: z.string(), sales: z.string(), level: z.string(), joined: z.string(), back: z.string(), handed: z.string(), cut: z.string(), kinUp: z.string(), kinDown: z.string(), kinGone: z.string(), takeOver: z.string(), bought: z.string(), owes: z.string(),
    rushed: z.string(), reviews: z.string(), stage: z.string(), slipped: z.string(), sold: z.string(), soldPart: z.string(), pushed: z.string(), held: z.string(), walked: z.string(), bids: z.string(), call: z.record(z.string(), z.string()),
  }),
  words: z.record(z.string(), z.union([z.string(), z.array(z.string()).length(2), z.record(z.string(), z.array(z.string()).length(2))])),
})
/** Cards for what happens to you. The words in braces are filled in by the engine. */
export const newsFile = z.strictObject({
  source: z.string(), note: z.string(), ok: z.string(),
  items: z.record(z.string(), z.strictObject({ stamp: z.string().max(14), tone: z.enum(['good', 'bad', 'plain']), title: z.string().max(40), art: z.enum(['car', 'heart', 'broken', 'candle', 'box', 'house', 'letter', 'coin', 'baby', 'rings', 'cap', 'star', 'rocket']), next: z.tuple([z.string(), z.string().max(20)]).optional() })),
})
const plateRule = z.strictObject({ fact: z.string(), min: z.number().optional(), max: z.number().optional() }).refine(r => r.min !== undefined || r.max !== undefined, 'a rule needs a min or a max')
export const guideFile = z.strictObject({
  source: src,
  tips: z.array(z.strictObject({ id: z.string(), from: z.number().int().min(0), when: z.enum(['school', 'career', 'money', 'choice', 'business']).optional(), text: z.string().max(120) })),
  about: z.strictObject({
    pitch: z.string().max(110), different: z.array(z.strictObject({ icon: z.string(), title: z.string().max(34), text: z.string().max(130) })).min(3).max(5), how: z.array(z.string().max(110)).length(3),
    sections: z.array(z.strictObject({ id: z.string(), title: z.string().max(34), text: z.array(z.string().max(320)).min(1).max(3) })),
  }),
})
export const platesFile = z.strictObject({
  source: z.string(), note: z.string(), groups: z.record(z.string(), z.string()),
  plates: z.array(z.strictObject({ id: z.string(), group: z.string(), plate: z.string().min(2).max(8).regex(/^[A-Z0-9 ]+$/), name: z.string().max(26), how: z.string().max(90), rules: z.array(plateRule).min(1) })),
  facts: z.record(z.string(), z.strictObject({ as: z.enum(['money', 'years', 'at', 'count', 'yes']), label: z.string() })),
  challenges: z.array(z.strictObject({ id: z.string(), name: z.string().max(26), text: z.string().max(130), start: z.strictObject({ wealth: z.enum(['poor', 'working', 'middle', 'upper', 'rich']).optional(), stats: z.strictObject({ happiness: z.number(), health: z.number(), smarts: z.number(), looks: z.number() }).optional() }), rules: z.array(plateRule).min(1) })),
})
/** Only licenses that let a game use and edit the photo. */
export const photoLicense = z.string().regex(/^(CC0|Public domain|CC BY(-SA)? \d(\.\d)?( [a-z]{2})?)$/i)
export const carPhotosFile = z.strictObject({
  source: z.string().url(), note: z.string(), changes: z.string(), older: z.record(z.string(), z.string()),
  photos: z.array(z.strictObject({ car: z.string(), to: z.number().int().optional(), trims: z.array(z.string()).min(1).optional(), pic: z.string().optional(), year: z.number().int(), paint: z.string(), by: z.string().min(1), license: photoLicense, licenseUrl: z.string(), page: z.string().startsWith('https://commons.wikimedia.org/wiki/File:') })),
})
const spec = z.looseObject({ d: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(), to: z.number().int().optional(), b: z.string().optional() })
export const carArtFile = z.strictObject({ note: z.string().optional(), bases: z.record(z.string(), spec), trims: z.record(z.string(), spec), older: z.record(z.string(), z.string()), models: z.record(z.string(), z.array(spec).min(1)), ...cited })
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i)
export const homeArtFile = z.strictObject({
  note: z.string(), palettes: z.record(z.string(), z.strictObject({ a: hexColor, b: hexColor, t: hexColor, d: hexColor })), regions: z.record(z.string(), z.strictObject({ back: z.string(), trees: z.array(z.string()).length(2), grass: hexColor })),
  homes: z.record(z.string(), z.strictObject({
    g: z.enum(['side', 'in', 'city', 'none']), yard: z.string(), roofs: z.array(z.strictObject({ k: z.string(), c: hexColor })).length(4), stone: hexColor, gh: z.number().optional(), gm: z.string().optional(), big: z.number().optional(),
    plans: z.array(z.strictObject({ w: z.number(), h: z.number(), terr: z.array(z.number()).length(3).optional(), p: z.array(z.array(z.union([z.string(), z.number()]))).min(4) })).length(4),
  })), ...cited,
})
const pair = z.tuple([z.number(), z.number()])
export const dealersFile = z.looseObject({
  dealers: z.array(z.strictObject({
    id: z.enum(['private', 'budget', 'new', 'luxury', 'autohaus', 'collector']), icon: z.string(), tagline: z.string(), detail: z.string(),
    stock: z.array(z.strictObject({ n: z.number().int().positive(), price: pair, kinds: z.array(KINDS).min(1), isNew: z.boolean().optional(), lux: z.boolean().optional(), maxAge: z.number().optional(), miles: pair.optional() })).min(1),
    limit: pair, asks: z.strictObject({ middle: pay, spread: pay, steal: share, ripoff: share }), condition: z.tuple([z.number(), z.number(), z.number(), z.number()]), miles: pair,
    accident: share, hides: share, issue: share, flex: share, inspect: pay, trade: z.boolean(), rateAdd: z.number(), certified: z.number(), ...cited,
  })).min(6),
})
const spread = z.tuple([z.number().min(0), z.number().min(0)]).refine(p => p[0] <= p[1], 'low before high')
export const homesFile = z.looseObject({
  types: z.array(z.strictObject({
    id: z.string(), name: z.string(), art: z.string(), price: spread, beds: spread, baths: spread, size: spread, garage: spread, age: spread, happy: z.number(), looks: z.number(), flat: z.boolean().optional(), pull: share, noun: z.string().optional(), where: strings.optional(), colors: z.array(z.string()).min(4),
    lot: pay.optional(), hoa: share.optional(), most: z.number(), drive: z.number(), grow: z.boolean(), barn: z.boolean().optional(), area: z.string(), ...cited,
  })).min(9),
  agents: z.array(z.strictObject({
    id: z.enum(['starter', 'city', 'family', 'luxury', 'ultra']), icon: z.string(), tagline: z.string(), detail: z.string(), stock: z.array(z.strictObject({ n: z.number().int().positive(), types: strings, top: z.boolean().optional() })).min(1),
    asks: z.tuple([pay, share]), condition: z.tuple([z.number(), z.number(), z.number(), z.number()]), flex: share, ...cited,
  })).min(4),
  renovations: z.array(z.strictObject({
    id: z.string(), name: z.string(), detail: z.string(), cost: z.number().min(0), share: share.optional(), back: z.number(), condition: z.number(), joy: z.number(), beds: z.number().optional(), baths: z.number().optional(), garage: z.number().optional(),
    house: z.boolean().optional(), land: z.boolean().optional(), every: z.boolean().optional(), below: z.number().optional(), ...cited,
  })).min(6),
})
export const majorsFile = z.looseObject({ majors: z.array(z.strictObject({ id: z.string(), name: z.string(), early: pay, mid: pay, hard: share, field: z.string(), work: z.string().optional(), jobs: z.array(z.string()).length(4), ...cited })).min(10) })
const place = { index: pay, cost: pay, pay, rent: pay, home: pay, propertyTax: share }
export const citiesFile = z.looseObject({
  levels: z.record(z.enum(['very_low', 'low', 'medium', 'high', 'very_high']), z.strictObject({ name: z.string(), ...place, insurance: pay, ...cited })),
  cities: z.array(z.union([
    z.strictObject({ id: z.string(), name: z.string(), state: z.string().length(2), level: z.enum(['very_low', 'low', 'medium', 'high', 'very_high']), transit: z.boolean(), jobOnly: z.literal(true).optional(), ...place, insurance: pay.optional(), ...cited }),
    z.strictObject({ id: z.string(), name: z.string(), state: z.string().length(2), level: z.enum(['very_low', 'low', 'medium', 'high', 'very_high']), transit: z.boolean(), old: z.literal(true) }),
  ])).min(10),
})
const names = z.array(z.string()).min(1)
export const namesFile = z.strictObject({
  note: z.string(), employers: z.record(z.string(), names), local: z.record(z.string(), z.object({ hospital: names, corporate: names, pro_team: names.optional() }).catchall(names)),
  schools: z.strictObject({ ivy: names, private: names, community: z.record(z.string(), z.string()), medical: names, stateMedical: z.record(z.string(), z.string()), k12: z.record(z.string(), names), graduate: z.record(z.string(), z.strictObject({ state: z.record(z.string(), z.string()), national: names, top: z.array(z.string()) })) }),
  realEstate: z.record(z.string(), z.string()), carDealers: z.record(z.string(), z.string()), fictional: names, fictionalHospitals: names,
})
export const collegesFile = z.looseObject({
  tiers: z.record(z.enum(['1', '2', '3']), z.strictObject({ gpa: z.number(), sat: z.number() })), fields: z.record(z.string(), names), private: z.record(z.string(), names),
  list: z.array(z.strictObject({ name: z.string(), state: z.string().length(2), tier: z.number().int().min(1).max(3), known: names, words: z.string(), tuition: pay.optional(), ...cited, source: src.optional() })).min(100),
  kids: z.strictObject({ ...cited, note: z.string(), check: z.string(), grades: z.tuple([pay, pay, pay]), tiers: z.array(z.number()).length(4), known: pay, home: pay, region: pay, far: pay, again: pay, follow: z.number().min(0).max(0.3), alma: pay,
    near: z.record(z.string(), z.number()), money: z.record(z.enum(['poor', 'working', 'middle', 'upper', 'rich']), z.strictObject({ out_state: pay, private: pay, ivy: pay })), grad: z.strictObject({ own: pay, home: pay, top: z.tuple([pay, pay, pay]) }),
    majors: z.array(z.strictObject({ id: z.string(), odds: pay, smarts: pay.optional(), jobs: z.record(z.string(), z.number()) })).min(10), why: z.record(z.enum(['known', 'home', 'far', 'parent', 'sibling', 'plain']), z.string()), regions: z.record(z.string(), names),
    private: z.array(z.strictObject({ name: z.string(), state: z.string().length(2), tier: z.number().int().min(1).max(4), known: names })).min(50) }),
})
export const happenFile = z.looseObject({
  source: src, note: z.string(), notes: z.record(z.string(), z.string()), why: z.record(z.string(), z.string()), lines: z.record(z.string(), strings.min(1)), plant: strings.min(1), frail: z.number().min(1).max(4),
  help: z.strictObject({ network: z.number(), gpa: z.number(), rel: z.number(), note: z.string() }),
  claims: z.array(z.strictObject({ what: z.string(), say: z.string(), did: strings.min(1) })).min(4), spoken: z.record(z.string(), z.string().min(12)),
})
export const familyFile = z.looseObject({ levels: z.record(z.enum(['poor', 'working', 'middle', 'upper', 'rich']), z.looseObject({ name: z.string(), detail: z.string(), homes: strings, area: z.string(), school: z.string(), allowance: z.tuple([z.number(), z.number()]) })) })
export const clubsFile = z.looseObject({ clubs: z.array(z.strictObject({ id: z.string(), name: z.string(), where: z.array(z.enum(['middle', 'high', 'college', 'med'])).min(1), hours: z.number(), cost: z.number(), detail: z.string(), pop: z.number(), needs: cond.optional(), fx: byStat(z.number()), network: z.number().optional(), impact: z.number().optional(), research: z.number().optional(), hands: z.literal(1).optional() })).min(6) })
const scene = z.enum(['middle', 'high', 'college'])
export const socialFile = z.strictObject({
  source: src, note: z.string(), pop: z.record(z.string(), z.number()), words: z.array(z.strictObject({ at: z.number(), name: z.string().max(24) })).min(4),
  moments: z.strictObject({ note: z.string(), k12: share, college: share }),
  crowds: z.array(z.strictObject({
    id: z.string(), name: z.string().max(30), where: z.array(scene).min(1), detail: z.string().max(90), start: z.boolean().optional(), needs: cond.optional(), pop: z.number(), grades: z.number(), joy: z.number(), stress: z.number(),
    network: z.number().optional(), discipline: z.number().optional(), health: z.number().optional(), risk: share.optional(), joined: z.string(),
  })), prof: z.looseObject({ note: z.string() }), roomie: z.looseObject({ note: z.string() }), trouble: strings,
})
const four = z.tuple([z.number(), z.number(), z.number(), z.number()]).refine(b => b[0] < b[1] && b[1] < b[2] && b[2] < b[3], 'bars go up')
const teamLevel = z.strictObject({ bars: four, try: z.strictObject({ athletic: z.number(), skill: z.number(), gpa: z.number() }), gpa: z.number(), games: z.record(sport, z.number().int()), scale: share, power: z.number() })
const teamStat = z.tuple([z.string(), z.number(), z.number(), z.union([z.literal(0), z.literal(1), z.literal(-1), z.literal(-2)])])
export const sportsFile = z.looseObject({
  source: src, moments: z.strictObject({ note: z.string(), odds: z.number().min(0).max(1) }), women: z.array(sport), men: z.array(sport), work: z.array(z.looseObject({ id: z.enum(['coast', 'practice', 'hard']), name: z.string(), detail: z.string(), base: z.number() })).length(3),
  extras: z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string(), skill: z.number(), hours: z.number(), cost: z.number(), stress: z.number(), fit: z.number(), hurt: z.number() })), roles: z.array(z.strictObject({ id: role, name: z.string(), pop: z.number(), happy: z.number(), share })).length(5),
  levels: z.strictObject({ note: z.string(), middle: teamLevel, high: teamLevel, juco: teamLevel }), tiers: z.array(z.looseObject({ tier: z.number().int(), name: z.string(), bars: four, try: z.number() })).length(5),
  styles: z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string(), skill: z.number(), power: z.number(), stress: z.number(), happy: z.number() })).min(3),
  sports: z.record(sport, z.strictObject({ name: z.string(), season: z.string(), word: z.string(), positions: z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string().max(60), needs: z.partialRecord(z.union([stat, z.literal('athletic')]), z.number()), stats: z.array(teamStat).min(2) })).min(5) })),
  colleges: z.looseObject({ list: z.array(z.strictObject({ name: z.string(), state: z.string().length(2), kind: z.enum(['public', 'private']), football: z.number().int().min(0).max(5), men: z.number().int().min(0).max(5), women: z.number().int().min(0).max(5), gpa: z.number().optional() })).min(60) }),
})
const steps = z.array(z.tuple([z.number(), z.number()])).min(2).refine(l => l.every((x, i) => !i || x[0] > l[i - 1][0]), 'goes up from left to right')
const league = z.looseObject({
  name: z.string(), sport, games: z.number().int(), per: z.number().int(), rounds: z.number().int(), bar: z.number(), farmBar: z.number(), bars: four, min: z.array(pay).min(4), farmPay: pay, market: steps, safe: share,
  rookie: z.looseObject({ years: z.literal(4), picks: steps, ...cited }), fee: z.strictObject({ big: share, small: share }), ads: pay, cut: z.boolean(), hurt: share, in: strings.min(4), deep: strings.min(3), wait: z.number().int(), hall: z.string(),
}).refine(l => l.farmBar < l.bar && l.bar < l.bars[0], 'the roster bar sits under the first role')
/** Playing for a living. */
export const prosFile = z.looseObject({
  source: src, note: z.string(), leagues: z.strictObject({ nfl: league, nba: league, wnba: league }), agents: z.array(z.strictObject({ id: z.enum(['big', 'small', 'self']), name: z.string(), detail: z.string(), deal: z.number(), ads: z.number() })).length(3),
  focus: z.strictObject({ note: z.string(), most: z.number().int(), list: z.array(z.strictObject({ id: z.string(), name: z.string().max(26), detail: z.string().max(60), skill: z.number().optional(), wear: z.number().optional(), hurt: z.number().optional(), chem: z.number().optional(), stress: z.number().optional(), happy: z.number().optional(), fans: z.number().optional() })).min(4) }),
  moments: z.strictObject({ play: share, after: share }), teams: z.strictObject({ nfl: names, nba: names, wnba: names }), lines: z.record(z.string(), z.unknown()),
})
/** The good life and who looks after the money, for any career. */
export const purseFile = z.strictObject({
  source: src, note: z.string(), plain: pay, up: share, drop: share, cut: share, cutHappy: z.number().negative(), no: z.number().negative(),
  star: z.strictObject({ ...cited, note: z.string(), income: pay, net: pay, share, worth: share, floor: pay }),
  helpers: z.strictObject({ ...cited, note: z.string(), min: pay, cushion: pay, list: z.array(z.strictObject({ id: z.enum(['none', 'planner', 'seller', 'friend']), name: z.string().max(32), detail: z.string().max(130), take: share.optional(), idle: share.optional(), fee: share.optional(), load: share.optional(), leak: share.optional(), shows: share.optional(), years: z.tuple([z.number().int(), z.number().int()]).optional() })).length(4) }),
  lines: z.strictObject({ fund: z.string(), friend: strings.min(4), broke: z.string(), brokeAgain: strings.min(3) }),
})
export const taxesFile = z.looseObject({ cities: z.record(z.string(), z.strictObject({ name: z.string(), rate: share, outside: share, exempt: z.number(), ...cited })), federal: z.looseObject({ single: z.unknown() }) })
export { bracket, src }

/** Every number has to sit under a `source`. Returns the paths of any that don't, plus every note to check. */
export function walkSources(file: string, node: unknown): { missing: string[]; notes: { path: string; source: string; check: string }[] } {
  const missing: string[] = []
  const notes: { path: string; source: string; check: string }[] = []
  const visit = (value: unknown, path: string, source: string | null) => {
    if (typeof value === 'number') {
      if (!source) missing.push(path)
      return
    }
    if (Array.isArray(value)) return value.forEach((v, i) => visit(v, `${path}[${(v as { id?: string })?.id ?? i}]`, source))
    if (value && typeof value === 'object') {
      const o = value as Record<string, unknown>
      const here = typeof o.source === 'string' ? o.source : source
      if (typeof o.source === 'string' && !src.safeParse(o.source).success) missing.push(`${path}.source`)
      if (typeof o.check === 'string') notes.push({ path, source: here ?? 'none', check: o.check })
      for (const [k, v] of Object.entries(o)) if (k !== 'source' && k !== 'check') visit(v, path ? `${path}.${k}` : k, here)
    }
  }
  visit(node, '', null)
  return { missing: missing.map(p => `${file}: ${p}`), notes }
}

const span3 = z.tuple([pay, pay, pay]).refine(p => p[0] <= p[1] && p[1] <= p[2], 'pay must go low, mid, high')
/** One employer's own steps: a title, the usual years on it and what it pays. The last one has no end. */
const climbs = (l: { years: number; pay: number[] }[]) => l.every((r, i) => (!i || r.pay[1] > l[i - 1].pay[1]) && (r.years === 99) === (i === l.length - 1))
const stepYears = z.union([z.number().int().min(1).max(8), z.literal(99)])
const said = strings.min(2)
/** Aerospace: who hires, what they call you, the programs, the clearance and the words. */
const coachPay = z.array(z.tuple([pay, pay, pay]).refine(p => p[0] <= p[1] && p[1] <= p[2], 'pay must go low, mid, high').nullable()).length(5)
const coachWay = z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string(), edge: z.number(), build: z.number(), swing: z.number(), talent: z.number(), weak: z.number(), seat: z.number() }).partial().required({ id: true, name: true, detail: true })).min(3).max(4)
const coachPath = z.strictObject({ side: z.enum(['offense', 'defense', 'special', 'big']), titles: z.array(z.string().nullable()).length(5) })
export const coachFile = z.looseObject({
  ...cited, paths: z.strictObject({ football: z.record(z.string(), coachPath), basketball: z.record(z.string(), coachPath) }), focus: z.record(z.string(), z.string()),
  pay: z.looseObject({ ...cited, nfl: coachPay, nba: coachPay, wnba: coachPay, hs: coachPay, college: z.record(z.string(), coachPay) }),
  scheme: z.strictObject({ offense: coachWay, defense: coachWay, special: coachWay, basketball: coachWay }), staff: coachWay, star: coachWay, roster: z.strictObject({ hs: coachWay, college: coachWay, pro: coachWay }),
  lines: z.record(z.string(), z.array(z.string()).min(1)),
})
export const aeroFile = z.strictObject({
  note: z.string(), ...cited, majors: strings, moments: z.strictObject({ source: src, odds: share, gate: share }),
  kinds: z.record(aeroKind, z.strictObject({
    name: z.string(), short: z.string(), blurb: z.string(), hours: z.number(), stress: z.number(), layoff: pay, clear: z.number().int().nullable(), clearPay: share, pace: z.array(z.number().int().min(1)).length(6), gpa: z.number().nullable(), hands: z.boolean().optional(),
    ...cited,
  })),
  employers: z.array(z.strictObject({
    id: z.string(), name: z.string(), kind: aeroKind, types: z.array(aeroBuild).min(1), cities: strings.min(1), centers: z.record(z.string(), z.string()).optional(),
    ladder: z.array(z.strictObject({ title: z.string(), years: stepYears, pay: span3 })).min(4).max(8).refine(climbs, 'every step pays more than the last, and only the last one is open ended'),
    lead: z.array(z.strictObject({ rung: z.number().int().min(0).max(8), title: z.union([z.string(), z.tuple([z.string(), z.string()])]), years: stepYears, pay: span3 })).min(4).max(9).refine(climbs, 'every seat pays more than the last, and only the last one is open ended')
      .refine(l => l.every((r, i) => (!i || r.rung > l[i - 1].rung) && Array.isArray(r.title) === (r.rung === 4)) && l.at(-1)!.rung === 8 && l.some(r => r.rung === 4), 'rungs go up, the fourth is two jobs, and the last is the top'),
    more: strings.optional(), unsure: strings.optional(), pace: z.array(z.number().int().min(1)).length(6).optional(), stock: z.strictObject({ share, open: z.boolean() }).optional(), ...cited,
  })).length(10),
  builds: z.record(aeroBuild, z.strictObject({ noun: z.string(), test: z.string(), testPlain: z.string(), fly: z.string(), flew: z.string(), scrub: z.string() })),
  what: z.record(z.string(), z.partialRecord(aeroBuild, strings.min(1))), programs: strings.min(20), suppliers: strings.min(4),
  stages: z.array(z.strictObject({ id: aeroStage, name: z.string(), plain: z.string(), gate: z.string(), short: z.string() })).length(6), lines: z.record(z.string(), said),
  judge: z.looseObject({ source: src }), clear: z.looseObject({ source: src }), moves: z.looseObject({ source: src }), cards: z.record(z.enum(['clear', 'fork', 'chief']), z.record(z.string(), z.string())), say: z.record(z.string(), strings.min(1)), meaning: z.looseObject({ source: src }), intern: z.looseObject({ source: src }),
  schools: z.strictObject({ note: z.string(), ...cited, list: z.array(z.strictObject({ name: z.string(), type: z.enum(['out_state', 'private', 'ivy']), words: z.string() })).min(4) }),
  terms: z.array(z.strictObject({ word: z.string(), match: z.string().optional(), plain: z.string().max(130) })).min(50),
})

const activity = { id: z.string(), name: z.string(), detail: z.string(), hours: z.number().min(0), cost: z.number().min(0), done: z.array(z.string()) }
export const activitiesFile = z.looseObject({
  list: z.array(z.strictObject({ ...activity, menu: z.enum(['mind', 'fun', 'give', 'gig', 'school']), when: cond, fx, done: strings })).min(10),
  people: z.array(z.strictObject({ ...activity, minAge: z.number(), roles: strings.optional(), kidAge: z.tuple([z.number(), z.number()]).optional(), kid: kidStats.optional(), home: strings.optional(), small: strings.optional(), below: z.number().optional(), rel: z.number(), fx: fx.optional() })).min(4),
  ask: z.record(z.string(), z.number()),
})

const step = z.strictObject({ title: z.string(), years: z.number(), here: cond, done: cond })
export const pathsFile = z.looseObject({
  source: src, fields: z.array(z.strictObject({ id: z.string(), name: z.string(), icon: z.string() })),
  ladders: z.record(z.string(), z.strictObject({ field: z.string(), icon: z.string(), direct: z.boolean().optional(), stages: strings.optional(), before: z.array(step).optional(), branches: z.array(z.strictObject({ from: z.number().int(), to: z.string(), level: z.number().int(), why: z.string() })).optional() })),
  education: z.array(z.strictObject({ id: z.string(), name: z.string(), icon: z.string(), programs: z.array(z.string()), careers: z.array(z.string()), detail: z.string(), start: z.string().optional(), later: z.boolean().optional() })),
  special: z.array(z.strictObject({ name: z.string(), icon: z.string(), detail: z.string(), open: z.literal('athlete').optional() })),
  partTime: z.looseObject({ list: z.array(z.strictObject({ id: z.string(), title: z.string(), icon: z.string(), places: strings, rate: pay, when: cond, detail: z.string(), fx: fx.optional() })).min(10) }),
})

const three = z.tuple([z.number().min(0), z.number().min(0), z.number().min(0)])
const tier = z.enum(['poor', 'working', 'middle', 'upper', 'rich'])
const jobOdds = z.record(z.string(), z.number().positive())
const curve = z.array(z.tuple([z.number(), share])).min(2)
const phases = z.enum(['boom', 'normal', 'recession'])
export const economyFile = z.strictObject({
  ...cited, chance: share, rest: z.number().int(), advice: z.record(phases, z.string()),
  trends: z.array(z.strictObject({
    id: z.string(), name: z.string().max(32), weight: z.number().positive(), phases: z.array(phases).min(1), years: z.tuple([z.number().int().min(1), z.number().int().max(6)]),
    homes: z.number().min(-0.1).max(0.1).optional(), stock: z.number().min(-0.15).max(0.1).optional(), rate: z.number().min(-0.03).max(0.04).optional(), fuel: z.number().min(0.5).max(2.5).optional(), phase: phases.optional(),
    line: strings.min(3), end: strings.min(3), note: z.string(), groups: z.record(z.string(), z.strictObject({ hire: z.number().positive(), raise: z.number().positive(), layoff: z.number().positive() })), next: z.record(z.string(), share).optional(),
  })).min(4),
})
/** Lines that come back every few years */
export const phrasesFile = z.strictObject({ source: src, ...Object.fromEntries(['raise', 'raiseNo', 'recession', 'recessionKid', 'recessionUpper', 'recovery', 'burnedOut', 'kidsNo', 'cutBack', 'missedPayments'].map(k => [k, z.array(z.string().min(12)).min(3)])) })
/** Internships by kind, and the lines on a resume */
export const internshipsFile = z.strictObject({
  source: src, note: z.string(), check: z.string(), keep: share, best: z.number().int(), near: z.number().int(), open: z.number().int(), network: z.number(), again: z.number(), edge: share, known: share,
  groups: z.strictObject({ best: z.string(), near: z.string(), open: z.string() }), empty: z.strictObject({ best: z.string(), near: z.string(), open: z.string() }), say: z.strictObject({ got: z.string(), free: z.string(), none: z.string() }),
  list: z.array(z.strictObject({
    id: z.string(), kind: z.enum(['field', 'open', 'accounting', 'finance', 'banking', 'teaching', 'aerospace', 'coop']), title: z.string().max(40), pool: z.string(), majors: z.array(z.string()), near: z.array(z.string()), open: z.literal(true).optional(),
    pay: z.tuple([z.number().min(0), z.number().max(80)]), hours: z.number().int().max(80), weeks: z.number().int().max(30), gpa: z.number().max(4), network: z.number().max(70), helps: strings.min(1), cities: strings.optional(), did: z.string().max(90),
  })).min(40),
})
export const resumeFile = z.strictObject({ source: src, note: z.string(), jobs: z.record(z.string(), z.tuple([z.string().max(90), z.string().max(90)])), parts: z.record(z.string(), z.string().max(90)), extra: z.record(z.string(), z.string().max(90)), old: z.strictObject({ intern: z.string(), none: z.string() }) })
/** Interview questions: question, right answer, two wrong ones, one line of why */
const question = z.tuple([z.string().max(110).endsWith('?'), z.string().max(54), z.string().max(64), z.string().max(64), z.string().max(110)])
export const interviewsFile = z.strictObject({
  source: src, note: z.string(), from: z.number().int(), pay: z.number(), edge: z.number(), ask: z.literal(3), floor: share, bigFloor: share,
  marks: z.array(z.strictObject({ odds: z.number(), seat: z.number(), pay: share, raise: share })).length(4), record: z.strictObject({ over: z.number(), pay: share }),
  text: z.record(z.string(), z.string()), say: z.record(z.string(), z.string()),
  offer: z.strictObject({ chance: share, wait: z.number().int(), more: z.tuple([share, share]), odds: share, titles: strings.min(3), texts: strings.min(3), take: z.tuple([z.string(), z.string()]), ask: z.tuple([z.string(), z.string()]), no: z.tuple([z.string(), z.string()]), won: z.string(), held: z.string(), stay: z.string() }),
  star: z.looseObject({ chance: share, groups: strings }),
  use: z.record(z.string(), z.string()), easy: z.array(question).min(20), hard: z.array(question).min(20), field: z.record(z.string(), z.array(question).min(8)),
})
/** How people meet: fifty scenes, each used once in a life */
export const meetFile = z.strictObject({
  source: src, note: z.string(), auto: z.strictObject({ most: z.number().int().max(3), gap: z.number().int(), odds: z.array(z.tuple([z.number(), share])), last: z.number() }), looks: z.number().int().max(3),
  ask: z.strictObject({ base: share, fit: share, match: share, short: share, low: share, high: share }),
  start: z.strictObject({ range: z.tuple([z.number(), z.number()]), fit: z.number(), friend: z.tuple([z.number(), z.number()]) }),
  put: z.record(z.string(), z.string()), places: z.array(z.strictObject({ id: z.string(), name: z.string().max(28), note: z.string().max(60), icon: z.string() })),
  lines: z.record(z.string(), strings.min(3)),
  scenes: z.array(z.strictObject({
    id: z.string(), place: z.string(), alone: z.literal(true).optional(), when: cond, who: strings.min(2), title: z.string().max(34), text: z.string().includes('{name}').max(330),
    choices: z.array(z.strictObject({ label: z.string().max(76), as: z.enum(['ask', 'friend', 'pass']), likes: strings.min(1).optional(), text: z.string().max(260), no: z.string().max(260).optional() })).length(3),
  })).min(40),
})
export const loveFile = z.strictObject({
  source: src, note: z.string(),
  retire: z.strictObject({ note: z.string(), ask: z.number(), from: z.number(), to: z.number(), drive: z.number(), last: z.number(), lead: z.number().int().max(5), more: z.array(z.number().int()).min(1), agree: z.number(), early: z.number(), late: z.number(), yours: z.number(), drift: z.number().int(),
    title: z.string(), soon: z.array(z.string()).min(2), ahead: z.array(z.string()).min(2), budget: z.string(), options: z.record(z.enum(['now', 'plan', 'more', 'you']), z.string()), details: z.record(z.enum(['now', 'in', 'you']), z.string()), said: z.record(z.enum(['now', 'plan', 'more', 'you']), z.string()), done: z.array(z.string()).min(2), doneOut: z.string(), gone: z.string() }),
  career: z.looseObject({ raiseChance: share, slumpChance: share, raiseLow: share, raiseHigh: share, talkChance: share, schoolAge: z.number(), relief: z.number(), bond: z.number() }),
  traits: z.array(z.strictObject({ id: z.string(), name: z.string(), line: z.string(), likes: z.enum(['happiness', 'discipline', 'smarts', 'health', 'reputation', 'looks']), habit: three, kids: three, drive: share, calm: z.number() })).min(8),
  likes: z.record(z.string(), z.string()), wants: z.strictObject({ yes: z.string(), open: z.string(), no: z.string() }),
  inLaw: z.strictObject({ rel: z.tuple([z.number(), z.number()]), apart: z.number().int() }),
  habits: z.record(z.enum(['saver', 'even', 'spender']), z.strictObject({ name: z.string(), line: z.string(), spend: pay, save: share, react: z.number() })),
  work: z.array(z.strictObject({ tier, careers: jobOdds })).length(5),
  cards: z.record(z.enum(['split', 'warn', 'asked', 'where', 'kids']), strings.min(3)),
  dating: z.strictObject({ ...cited, minAge: z.number().min(18), around: z.number().int(), matchmaker: pay, date: pay, close: pay }),
  stages: z.strictObject({ ...cited, moveIn: pay, propose: pay, maybe: pay, minYears: pay, warn: pay, leave: pay }),
  rings: z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string(), cost: z.number().min(0), joy: z.number(), family: z.boolean().optional(), ...cited })).min(3).refine(l => l.some(r => !r.cost), 'one ring has to be free'),
  weddings: z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string(), cost: pay, guests: z.number().int(), joy: z.number(), rel: z.number(), local: z.boolean(), ...cited })).min(4),
  wedding: z.strictObject({ ...cited, note: z.string(), parents: z.record(tier, z.tuple([share, z.number()])), close: pay, gift: pay }),
  prenup: z.strictObject({ ...cited, cost: pay, hurt: z.number() }),
  divorce: z.strictObject({ ...cited, ways: z.array(z.strictObject({ id: z.string(), name: z.string(), detail: z.string(), cost: pay, share, swing: share.optional(), stress: z.number(), rel: z.number(), kids: z.number() })).length(3) }),
  alimony: z.strictObject({ ...cited, years: pay, gap: pay, share, length: share }),
  support: z.strictObject({ ...cited, share: z.array(share).min(3), cap: pay }),
  custody: z.strictObject({ mine: share, half: share, theirs: share, close: pay }),
  widow: z.strictObject({ ...cited, insurance: pay }),
  kids: z.strictObject({ ...cited, base: pay, teen: pay, style: z.record(z.enum(['frugal', 'normal', 'comfortable', 'lavish', 'star']), pay), most: z.number().int() }),
  care: z.strictObject({ ...cited, under5: pay, after: share }),
  credit: z.strictObject({ ...cited, perChild: pay, single: pay, married: pay, off: share }),
  birth: z.strictObject({ ...cited, insured: pay, uninsured: pay, odds: curve, open: share, twins: share }),
  clinic: z.strictObject({ ...cited, round: pay, odds: curve, surrogate: pay, surrogateOdds: share, mostAge: pay }),
  adopt: z.strictObject({ ...cited, minAge: pay, minIncome: pay, private: pay, foster: pay, wait: z.tuple([z.number().int(), z.number().int()]), credit: pay, clean: z.boolean() }),
  raise: z.array(z.strictObject({ id: z.enum(['easy', 'steady', 'push']), name: z.string(), detail: z.string(), rel: z.number(), happy: z.number(), smarts: z.number(), discipline: z.number() })).length(3),
  plan: z.strictObject({ ...cited, rate: share, stock: share, expect: share, knows: z.number().int(), most: z.number().int() }),
  kidHours: z.strictObject({ ...cited, note: z.string(), under5: pay, under12: pay, under18: pay, more: share, withPartner: share }),
  past: z.strictObject({ ...cited, note: z.string(), stay: pay, most: z.number().int().min(1), college: share, common: share, enroll: share, feeders: z.record(z.string(), z.tuple([z.string(), z.number().int()])),
    why: z.strictObject({ moved: strings.min(3), cut: z.string(), retired: z.string(), home: z.string(), family: z.string(), back: z.string(), other: z.string(), trained: z.string() }),
    words: z.strictObject({ hs: z.string(), diploma: z.string(), associate: z.string(), now: z.string(), left: z.string(), none: z.string() }) }),
  kidJobs: z.strictObject({ ...cited, note: z.string(), degree: jobOdds, trade: jobOdds, none: jobOdds, grades: z.strictObject({ note: z.string(), trade: pay, college: pay, state: pay, top: pay }), grad: z.array(z.strictObject({ program: z.string(), career: z.string(), majors: z.array(z.string()), smarts: pay, discipline: pay, odds: share })) }),
  starts: z.looseObject({ ...cited, note: z.string() }),
  ask: z.strictObject({ ...cited, note: z.string(), share, most: pay }),
  lines: z.record(z.enum(['firstDate', 'saidNo', 'together', 'yes', 'no', 'drift', 'you', 'argue', 'aired', 'leave', 'grad', 'news', 'childWed', 'bank', 'joy']), z.array(z.string()).min(1)),
})
const swing2 = z.tuple([z.string().max(60), z.string().max(60)])
const txt = z.string().max(220)
export const worldFile = z.strictObject({
  ...cited, note: z.string(), rivals: z.record(z.string(), z.string()), town: txt, years: pay, close: pay, customer: pay,
  help: z.array(z.strictObject({ id: z.enum(['cpa', 'lawyer', 'banker', 'realtor', 'customer']), label: z.string().max(24), careers: strings.min(1), save: share.optional(), most: pay.optional(), rate: share.optional(), open: share.optional(), rep: z.number().optional(), line: txt, you: txt })).length(5),
  saves: txt, roles: z.record(z.string(), txt),
  sold: z.strictObject({ odds: share, years: pay, grow: share, up: strings.min(2), same: strings.min(2), down: strings.min(1) }),
  slow: z.strictObject({ odds: share, happy: pay, lines: strings.min(2) }), back: z.strictObject({ odds: share, lines: strings.min(2) }), deal: share,
})
export const equityFile = z.strictObject({
  ...cited, note: z.string(),
  deal: z.strictObject({ times: z.tuple([pay, pay]), debt: share, grow: z.number(), luck: z.number(), noise: share, eco: z.record(z.string(), z.number()), pays: share, bust: share, least: pay, most: pay, sell: z.tuple([z.number(), z.number()]), hold: pay, offers: pay, studies: pay }),
  plans: z.array(z.strictObject({ id: z.enum(['steady', 'grow', 'fix', 'cut']), label: z.string().max(24), detail: z.string().max(120), grow: z.number(), noise: z.number(), times: z.number(), after: z.number().optional() })).length(4),
  signs: z.strictObject({ good: strings.min(2), fine: strings.min(2), bad: strings.min(2), unknown: z.string() }),
  work: z.strictObject({ size: z.array(pay).length(4), carry: z.array(share).length(4), bonus: z.tuple([z.number(), z.number()]), usual: z.number(), quiet: pay }),
  sale: z.strictObject({ firms: pay, parts: z.array(share).min(2), debt: z.number(), rate: share, back: share }),
  after: z.strictObject({ target: share, slack: share, miss: pay, years: z.tuple([pay, pay]), hit: z.number(), near: z.number(), short: z.number(), wait: pay, mood: z.number() }),
  own: z.strictObject({ years: pay, sold: pay, rep: pay, put: share, first: z.tuple([pay, pay]), perSale: z.number(), perYear: pay, fee: share, yours: share, pay: z.tuple([pay, pay]), carry: share, team: share, hurdle: z.number(), deals: pay, again: share, grade: z.array(z.tuple([z.number(), z.number()])), leave: share, tax: share }),
  names: strings.min(3), titles: z.strictObject({ own: z.string() }), lines: z.record(z.string(), txt),
  cards: z.strictObject({ pick: z.strictObject({ title: z.string(), text: txt, none: z.string() }), exit: z.record(z.string(), txt) }),
  tie: z.strictObject({ you: z.string(), them: z.string() }),
})
const outCard = z.strictObject({ title: z.string().max(40), text: z.string().max(260) })
export const partnersFile = z.strictObject({
  ...cited, note: z.string(), shares: z.array(share).min(2), close: pay, least: share, most: pay, lift: z.strictObject({ same: share, other: share }),
  investor: z.strictObject({ ages: z.tuple([pay, pay]), saved: z.tuple([pay, pay]), size: z.number(), rep: pay, years: pay, count: pay }),
  mood: z.record(z.string(), z.number()), card: z.record(z.string(), z.number()),
  terms: z.array(z.strictObject({ id: z.enum(['fair', 'slow', 'shake']), label: z.string().max(30), detail: z.string().max(140), price: z.number().min(1), down: share })).length(3),
  roles: z.array(z.strictObject({ id: z.enum(['you', 'both']), label: z.string().max(30), detail: z.string().max(120) })).length(2),
  wants: z.record(z.enum(['grow', 'money', 'calm']), z.strictObject({ name: z.string(), line: z.string(), card: z.string().max(200), yes: z.string().max(44), no: z.string().max(44) })),
  how: z.record(z.string(), z.string()), know: z.record(z.string(), z.string().max(90)),
  spend: z.record(z.enum(['fix', 'name', 'loan', 'save']), z.strictObject({ label: z.string(), detail: z.string().max(170), back: share.optional(), brand: pay.optional(), rep: pay.optional(), most: share.optional(), every: pay.optional() })),
  cards: z.strictObject({ ask: z.strictObject({ title: z.string() }), retire: outCard, divorce: outCard, died: outCard, leave: outCard, buy: z.string(), buyLoan: z.string(), sell: z.string(), sellNote: z.string(), short: z.string(), terms: z.record(z.enum(['fair', 'slow', 'shake']), z.string()) }),
  lines: z.record(z.string(), z.string().max(160)), words: z.record(z.string(), z.string()), why: z.record(z.string(), swing2), year: z.record(z.string(), z.string()),
})
const answer = z.strictObject({ stamp: z.string().min(2).max(18), title: z.string().min(2), why: z.string().optional(), stay: z.string().optional(), lead: z.boolean().optional(), next: z.array(z.string()).length(2).optional() })
export const resultsFile = z.looseObject({
  source: src, done: z.string(), stay: z.string(), missing: z.string(), refused: answer,
  actions: z.record(z.string(), z.record(z.string(), answer)), cards: z.record(z.string(), z.union([answer, z.record(z.string(), answer)])),
  cushion: z.strictObject({ none: z.string(), thin: z.string(), fine: z.string() }), settings: z.record(z.string(), z.string().min(4).max(120)),
})
