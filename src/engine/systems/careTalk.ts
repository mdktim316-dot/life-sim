// Keep the two household budgets on the same rules as the bank screen.
import { LOVE } from '../data'
import { stream } from '../rng'
import type { Life } from '../types'
import { bump, clamp, money, say, uid } from '../util'
import { afford } from './afford'
import { freeCash } from './budget'
import { custodyShare, firstName, kidsBill, littleOnes, spouseOf } from './people'

const C = LOVE.career
const fill = (s: string, words: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, key) => words[key])
export function careTalk(life: Life) {
  const mate = spouseOf(life)
  if (!mate?.work || !life.love.together || !life.career.job || life.pending.length || mate.age >= 62) return
  const kid = littleOnes(life).filter(k => custodyShare(k) > 0).sort((a, b) => a.age - b.age)[0]
  if (!kid) return
  const key = `care_${mate.id}_${kid.id}`
  const again = life.memory.flags[key]
  if (again === -1 || (again === undefined ? kid.age >= C.schoolAge || !stream(life, key).chance(C.talkChance) : life.turn < again)) return
  const home = { ...life, people: life.people.map(p => p === mate ? { ...p, work: null } : p) }
  const years = C.schoolAge - kid.age
  const words = { name: firstName(mate), kid: firstName(kid), pay: money(mate.work.pay), care: money(kidsBill(life).care - kidsBill(home).care), now: money(freeCash(life)), then: money(freeCash(home)) }
  const data = { key, years, name: words.name, kid: words.kid, budget: fill(C.budget, words), short: ['some', 'soon'].includes(afford(home).level) }
  life.pending.push({
    id: uid(life, 'p'), kind: 'careTalk', title: C.title,
    text: fill(again ? C.again : C.ask, words), data,
    options: [
      { id: 'listen', label: C.listen },
      { id: 'numbers', label: C.numbers },
      ...(again === undefined ? [{ id: 'later', label: C.later }] : []),
    ],
  })
}

function plan(life: Life, data: Record<string, unknown>, listen: boolean) {
  const years = Number(data.years)
  const answer = listen ? C.reply : data.short ? C.tight : C.afford
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'careTalk', title: C.plan, data,
    text: answer + ' ' + data.budget,
    options: [
      { id: 'year', label: C.year },
      ...(years > 1 ? [{ id: 'school', label: C.school, detail: `${years} years at home` }] : []),
      { id: 'work', label: C.work },
    ],
  })
}

export function decideCare(life: Life, option: string, data: Record<string, unknown>) {
  const mate = spouseOf(life)!
  const { key, years, name, kid } = data as { key: string; years: number; name: string; kid: string }
  if (option === 'listen' || option === 'numbers') {
    if (option === 'listen') mate.rel = clamp(mate.rel + C.bond, 0, 100)
    else bump(life, 'stress', -C.relief)
    say(life, 'people', option === 'listen' ? C.listenLine : C.numbersLine)
    return plan(life, data, option === 'listen')
  }
  life.memory.flags[key] = option === 'later' ? life.turn + 1 : -1
  if (option !== 'later') mate.rel = clamp(mate.rel + C.bond, 0, 100)
  if (option === 'work' || option === 'later') return say(life, 'people', option === 'work' ? C.workLine : C.laterLine)
  mate.atHome = { job: mate.work!, until: mate.age + (option === 'year' ? 1 : years) }
  mate.work = null
  bump(life, 'stress', -C.relief)
  say(life, 'people', fill(C.homeLine, { name, kid, duration: option === 'year' ? 'for one year' : 'until kindergarten' }))
}
