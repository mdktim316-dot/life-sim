// Things you choose to do from the Activities tab, once a year each.
import { ACTIVITIES, LOVE, type Activity, type PersonActivity } from '../data'
import type { Cond, Life, Person, StatKey } from '../types'
import { clamp, fresh, money, say } from '../util'
import { meets } from '../cond'
import { stream } from '../rng'
import { applyFx } from './events'
import { freeHours } from './time'
import { condNeeds } from '../standing'
import { judge } from '../req'

const key = (id: string, who?: string) => `did_${id}${who ? `_${who}` : ''}`
export const doneThisYear = (life: Life, id: string, who?: string) => life.memory.flags[key(id, who)] === life.turn
/** Hours a week this year's activities already take. */
export const activityHours = (life: Life) =>
  [...ACTIVITIES.list, ...ACTIVITIES.people].reduce((a, x) => a + (x.hours ? Object.keys(life.memory.flags).filter(f => (f === key(x.id) || f.startsWith(`${key(x.id)}_`)) && life.memory.flags[f] === life.turn).length * x.hours : 0), 0)
export const timeLeft = (life: Life) => Math.max(0, freeHours(life) - activityHours(life))
export const activitiesFor = (life: Life, menu: Activity['menu']) => ACTIVITIES.list.filter(a => a.menu === menu && meets(life, a.when))
export const gigs = (life: Life) => ACTIVITIES.list.filter(a => a.menu === 'gig' && (!a.when.major || meets(life, { major: a.when.major })) && life.age >= a.when.age![0] && (a.when.age![1] === null || life.age <= a.when.age![1])).map(a => ({ gig: a, standing: judge(condNeeds(life, a.when).filter(n => n.label !== 'Age')) }))
export const peopleActions = (life: Life, p: Person) => ACTIVITIES.people.filter(a => life.age >= a.minAge && (!a.roles || a.roles.includes(p.role)) && (a.below === undefined || p.rel < a.below) && (!a.kidAge || !['child', 'grandchild'].includes(p.role) || (p.age >= a.kidAge[0] && p.age <= a.kidAge[1])) && (a.id !== 'argue' || p.age >= 8) && (a.id !== 'ask' || ['mother', 'father'].includes(p.role) || (life.age >= 18 && !!p.work)))
/** What a life is missing for something on a list, in a few words. Null when age has already closed it. */
function waitFor(life: Life, when: Activity['when']): string | null {
  const c = when as Cond
  if (c.age && c.age[1] !== null && life.age > c.age[1]) return null
  const out: string[] = []
  if (c.age && life.age < c.age[0]) out.push(`From age ${c.age[0]}`)
  if (c.stage && !c.stage.includes(life.edu.k12?.stage as never)) { if (!life.edu.k12) return null; out.push(c.stage.includes('middle') ? 'From middle school' : 'In high school') }
  if (c.campus && !meets(life, { campus: c.campus })) out.push('In college')
  if (c.roomie && !meets(life, { roomie: c.roomie })) out.push('With a roommate')
  if (c.hasParent && !meets(life, { hasParent: c.hasParent })) return null
  if (c.housing && !meets(life, { housing: c.housing })) out.push('While you live with your family')
  for (const n of condNeeds(life, { ...c, age: undefined }).filter(n => !n.ok)) out.push(n.need === 'Yes' ? `Needs a ${n.label.toLowerCase()}` : `Needs ${n.label === 'GPA' ? 'a GPA of' : n.label.toLowerCase()} ${n.need}`)
  return out.join('. ') || 'Not right now'
}
/** The rest of a list: things you can't do yet, and what each one waits for. */
export const lockedActivities = (life: Life, menu: Activity['menu']): { a: Activity; need: string }[] => {
  const open = new Set(menu === 'gig' ? gigs(life).map(g => g.gig.id) : activitiesFor(life, menu).map(a => a.id))
  return ACTIVITIES.list.filter(a => a.menu === menu && !open.has(a.id)).flatMap(a => { const need = waitFor(life, a.when); return need ? [{ a, need }] : [] }).sort((x, y) => (x.a.when.age?.[0] ?? 0) - (y.a.when.age?.[0] ?? 0))
}
/** The same for one person. */
export const lockedWith = (life: Life, p: Person): { a: PersonActivity; need: string }[] => {
  const open = new Set(peopleActions(life, p).map(a => a.id))
  const name = p.name.split(' ')[0]
  return ACTIVITIES.people.filter(a => !open.has(a.id) && (!a.roles || a.roles.includes(p.role))).flatMap(a => {
    const young = ['child', 'grandchild'].includes(p.role) && a.kidAge
    if (young && p.age > young[1]) return []
    const from = Math.max(young ? young[0] : 0, a.id === 'argue' ? 8 : 0)
    const kin = a.id !== 'ask' || ['mother', 'father'].includes(p.role)
    const own = kin ? a.minAge : Math.max(18, a.minAge)
    const need = [life.age < own ? `From age ${own}` : '', p.age < from ? `When ${name} is ${from}` : '', !kin && !p.work ? `When ${name} has a job` : '', a.below !== undefined && p.rel >= a.below ? `Only when closeness is under ${a.below}` : ''].filter(Boolean).join('. ')
    return need ? [{ a, need }] : []
  })
}
/** Kids don't pay for shared gifts and outings out of thin air, so prices scale with age. */
export const activityCost = (life: Life, a: Pick<Activity, 'cost'>) => (life.age < 18 && a.cost < 1000 ? Math.round((a.cost * 0.25) / 5) * 5 : a.cost)

const why = (life: Life, a: Activity | PersonActivity, who?: string): string | null => {
  if (doneThisYear(life, a.id, who)) return 'You already did that this year.'
  if (life.money.cash < activityCost(life, a)) return `That costs ${money(activityCost(life, a))}. You have ${money(life.money.cash)}.`
  if (a.hours > timeLeft(life)) return `You don't have the time. That takes ${a.hours} hours a week and you have ${timeLeft(life)} left.`
  return null
}
export const activityBlock = why

export function doActivity(life: Life, id: string): string | null {
  const a = ACTIVITIES.list.find(x => x.id === id)
  if (!a || !meets(life, a.when)) return 'You can\'t do that right now.'
  const no = why(life, a)
  if (no) return no
  life.memory.flags[key(id)] = life.turn
  life.money.cash -= activityCost(life, a)
  const rng = stream(life, `do-${id}`)
  say(life, 'choice', fresh(life, rng, a.done))
  // The higher a stat already is, the less one more year of trying adds
  const stats = Object.fromEntries(Object.entries(a.fx.stats ?? {}).map(([k, by]) => [k, k !== 'stress' && (by as number) > 0 ? (by as number) * clamp((100 - life.stats[k as StatKey]) / 45, 0.1, 1) : by]))
  const line = life.log[life.log.length - 1]
  const cash = life.money.cash
  applyFx(life, { ...a.fx, stats }, rng, {})
  if (a.menu === 'gig') line.fx = [`${life.money.cash >= cash ? '+' : '-'}${money(Math.abs(life.money.cash - cash))}`]
  return null
}
export function doWith(life: Life, id: string, who: string): string | null {
  const a = ACTIVITIES.people.find(x => x.id === id)
  const p = life.people.find(x => x.id === who && x.alive)
  if (!a || !p || !peopleActions(life, p).includes(a)) return 'You can\'t do that right now.'
  const no = why(life, a, who)
  if (no) return no
  life.memory.flags[key(id, who)] = life.turn
  life.money.cash -= activityCost(life, a)
  const name = p.name.split(' ')[0]
  const rng = stream(life, `with-${id}-${who}`)
  if (id === 'argue') {
    // Now and then it clears the air instead of filling the room
    const aired = rng.chance(p.rel >= 60 ? 0.6 : 0.35)
    p.rel = clamp(p.rel + (aired ? 3 : a.rel), 0, 100)
    life.stats.stress = clamp(life.stats.stress + (aired ? -5 : 3), 0, 100)
    if (p.kid) p.kid.stats.happiness = clamp(p.kid.stats.happiness - (aired ? 0 : 5), 0, 100)
    say(life, 'people', fresh(life, rng, LOVE.lines[aired ? 'aired' : 'argue']).replaceAll('{name}', name))
    if (aired && p.own && p.own.habit !== 'even' && rng.chance(0.3)) {
      p.own.habit = 'even'
      say(life, 'people', `You and ${name} agreed on a budget we can both live with.`)
    }
    return null
  }
  if (id === 'ask' && !['mother', 'father'].includes(p.role)) {
    const asked = life.memory.flags[`owed_${p.id}`]
    const yes = p.rel >= 60 || (p.rel >= 42 && rng.chance(0.5))
    const got = Math.round(Math.min(LOVE.ask.most, (p.work?.pay ?? 0) * LOVE.ask.share * (asked === undefined ? 1 : 0.4)) / 10) * 10
    p.rel = clamp(p.rel + (yes ? -4 : -6), 0, 100)
    if (yes && got >= 50) {
      life.memory.flags[`owed_${p.id}`] = life.turn
      life.money.cash += got
      say(life, 'choice', `You asked ${name} for money and got ${money(got)}${asked === undefined ? ', no questions asked' : ', after a look'}.`)
    } else say(life, 'choice', `You asked ${name} for money. The answer was no, and you both studied the menu.`)
    return null
  }
  if (id === 'ask') {
    const asked = life.memory.flags.asked_money ?? 0
    const most = ACTIVITIES.ask[life.wealth] * (life.age < 13 ? 0.2 : life.age < 18 ? 0.5 : life.age > 30 ? 0.6 : 1)
    const yes = rng.chance(clamp((p.rel - 15) / 70 - asked * 0.08, 0.02, 0.95))
    life.memory.flags.asked_money = asked + 1
    p.rel = clamp(p.rel + (yes ? -2 : -4), 0, 100)
    if (!yes) say(life, 'choice', `You asked ${name} for money. ${life.wealth === 'poor' ? 'There was nothing to give, and it hurt them to say so.' : 'The answer was no, and it was a short conversation.'}`)
    else {
      const got = Math.max(10, Math.round((most * rng.range(0.5, 1)) / 10) * 10)
      life.money.cash += got
      say(life, 'choice', `You asked ${name} for money and got ${money(got)}.`)
    }
    return null
  }
  p.rel = clamp(p.rel + a.rel * (p.rel > 85 ? 0.4 : 1), 0, 100)
  if (a.kid && p.kid) for (const [k, by] of Object.entries(a.kid)) p.kid.stats[k as keyof typeof p.kid.stats] = clamp(p.kid.stats[k as keyof typeof p.kid.stats] + by, 0, 100)
  // People you live with get different words from people you call
  const under = p.kid ? p.age < 18 && p.kid.custody !== 'theirs' : life.love.together && ['partner', 'fiance', 'spouse'].includes(p.role)
  const words = p.kid && p.age < 4 ? a.small ?? a.done : under ? a.home ?? a.done : a.done
  if (words.length) say(life, 'people', fresh(life, rng, words).replaceAll('{name}', name))
  if (a.fx) applyFx(life, a.fx, rng, {})
  if (id === 'drift') life.people = life.people.filter(x => x !== p)
  return null
}
