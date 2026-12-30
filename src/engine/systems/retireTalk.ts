// When your husband or wife stops working: they bring it up ahead of time, you settle on a year, and you hear when it comes.
import { LOVE, careerById } from '../data'
import { stream } from '../rng'
import type { Life, Person } from '../types'
import { clamp, fresh, money, news, say, tell, uid } from '../util'
import { freeCash } from './budget'
import { article, doing, firstName, spouseOf, traitOf } from './people'

const R = LOVE.retire
const fill = (s: string, words: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, key) => words[key])
const span = (n: number) => `${n} year${n === 1 ? '' : 's'}`
/** Their ages, kept in flags: the one they have in mind, the one they bring it up at and the one you settled on. */
const keys = (p: Person) => ({ want: `retire_want_${p.id}`, ask: `retire_ask_${p.id}`, at: `retire_at_${p.id}` })
/** Some jobs have an age limit, and nobody works past the last one. */
const lastAge = (p: Person) => Math.min(R.last, careerById(p.work!.careerId).maxAge ?? R.last)

export function retireTalk(life: Life) {
  const mate = spouseOf(life)
  if (!mate?.work || mate.age < R.ask) return
  const flags = life.memory.flags
  const k = keys(mate)
  if (k.at in flags || life.pending.some(c => c.kind === 'retireTalk')) return
  const rng = stream(life, k.want)
  if (!(k.want in flags)) {
    flags[k.want] = Math.min(lastAge(mate), Math.round(rng.range(R.from, R.to) + traitOf(mate).drive * R.drive))
    flags[k.ask] = flags[k.want] - rng.int(0, R.lead)
  }
  if (mate.age < flags[k.ask]) return
  // Married late, or an older save: they are already past the age they had in mind
  const lead = Math.max(0, flags[k.want] - mate.age)
  const top = Math.max(0, lastAge(mate) - mate.age)
  const more = Math.min(top, lead + rng.pick(R.more))
  const home = { ...life, people: life.people.map(p => (p === mate ? { ...p, work: null } : p)) }
  const name = firstName(mate)
  const words = { name, age: String(mate.age), years: span(lead), then: String(mate.age + lead), pay: money(mate.work.pay), now: money(freeCash(life)), free: money(freeCash(home)) }
  const option = (years: number, label: string) => ({ id: String(years), label: fill(label, { at: String(mate.age + years) }), detail: years ? fill(R.details.in, { years: span(years) }) : R.details.now })
  life.pending.push({
    id: uid(life, 'p'), kind: 'retireTalk', title: fill(R.title, words), text: `${fill(fresh(life, rng, lead ? R.ahead : R.soon), words)} ${fill(R.budget, words)}`, data: { who: mate.id, name, age: mate.age, lead },
    options: [
      option(0, R.options.now),
      ...(lead ? [option(lead, R.options.plan)] : []),
      ...(more > lead ? [option(more, R.options.more)] : []),
      { id: 'you', label: R.options.you, detail: R.details.you },
    ],
  })
}

export function decideRetire(life: Life, option: string, data: Record<string, unknown>) {
  const mate = life.people.find(p => p.id === data.who)
  if (!mate?.alive || mate.role !== 'spouse') return
  const lead = Number(data.lead)
  const yours = option === 'you'
  const years = yours ? clamp(lead + stream(life, 'retire_pick').int(-R.drift, R.drift), 0, Math.max(0, mate.work ? lastAge(mate) - mate.age : 0)) : Number(option)
  const at = mate.age + years
  life.memory.flags[keys(mate).at] = at
  mate.rel = clamp(mate.rel + (yours ? R.yours : years === lead ? R.agree : years < lead ? (lead - years) * R.early : (years - lead) * R.late), 0, 100)
  say(life, 'people', fill(yours ? R.said.you : years === lead && lead ? R.said.plan : years ? R.said.more : R.said.now, { name: firstName(mate), at: String(at) }))
  // Left to them, the day comes in its own year
  if (!years && !yours) stop(life, mate)
}

/** The day they stop. Runs at the start of their year, and says whether it was this one. */
export function mateStops(life: Life, p: Person): boolean {
  if (p.kid?.retiredAt) return false
  const at = life.memory.flags[keys(p).at]
  if (p.work ? at === undefined || p.age < at : !p.was || p.age < Math.min(at ?? 64, 64)) return false
  stop(life, p)
  return true
}
function stop(life: Life, p: Person) {
  const words = { name: firstName(p), age: String(p.age), job: article(doing(p)), pay: money(p.work?.pay ?? 0) }
  tell(life, 1, 'good', p.work ? fill(fresh(life, stream(life, 'retire_day'), R.done) + R.gone, words) : fill(R.doneOut, words))
  if (p.kid) {
    if (p.work) p.was = p.work
    p.kid.retiredAt = p.age
  } else delete p.was
  p.work = null
  news(life, 'mateRetired', { name: words.name })
}
