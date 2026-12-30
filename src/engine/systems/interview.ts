// Three questions before a big promotion or an important new job. The work record counts most, and nobody loses a step they clearly earned.
import { INTERVIEWS as I, careerById, type Question } from '../data'
import { heldLevel } from '../standing'
import { employerOf, ruleRow } from '../careers/aero'
import { isAero } from '../cond'
import { stream } from '../rng'
import type { Life, Opening, Pending } from '../types'
import { uid } from '../util'

export const fill = (s: string, words: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? '')
/** What the questions in the room are about: your career first, your field if it has no list of its own, your major when the job goes by that. */
export function topicOf(life: Life, careerId: string): string | null {
  const group = careerById(careerId).group
  if (group === 'field') { const major = life.edu.degrees.map(d => d.major).reverse().find(m => m && m in I.field); return major ?? null }
  return (I.use as Record<string, string>)[careerId] ?? (I.use as Record<string, string>)[group] ?? null
}
const listOf = (topic: string): Question[] => (topic === 'easy' ? I.easy : topic === 'hard' ? I.hard : I.field[topic]) ?? []
export const questionOf = (id: string): Question => { const at = id.lastIndexOf('_'); return listOf(id.slice(3, at))[Number(id.slice(at + 1))] }
/** One they have never been asked. A very long career can run out, and then the general list has more. */
function nextQuestion(life: Life, topic: string): string | null {
  const open = listOf(topic).map((_, i) => `iv_${topic}_${i}`).filter(id => life.memory.seen[id] === undefined)
  return open.length ? stream(life, 'interview', life.count).pick(open) : null
}

export interface Sitting { for: 'up' | 'job'; careerId: string; title: string; who: string; n: number; right: number; q: string; last?: string; opening?: Opening }
/** NASA moves you up its first grades without asking, so an aerospace step goes by the rules row it matches. */
const rowOf = (careerId: string, level: number, employer?: string) => (isAero(careerId) && employer ? ruleRow(employerOf(employer), careerId, level) : level)
export const bigStep = (careerId: string, level: number, employer?: string) => rowOf(careerId, level, employer) >= I.from && !careerById(careerId).selfEmployed
/** Jobs worth sitting down for: a senior seat or serious money, and not one you already held. */
export const bigJob = (life: Life, o: Opening) => !careerById(o.careerId).selfEmployed && (rowOf(o.careerId, o.level, o.employer) >= I.from || o.pay >= I.pay) && heldLevel(life, o.careerId) < rowOf(o.careerId, o.level, o.employer) && !(life.career.job?.careerId === o.careerId && rowOf(o.careerId, life.career.job.level, life.career.job.employer) >= rowOf(o.careerId, o.level, o.employer))

/** Puts the next question on top. False when there is nothing left to ask, so the caller settles it on the record. */
export function askNext(life: Life, s: Omit<Sitting, 'q'>, said?: Pending['said']): boolean {
  life.count++
  const topic = topicOf(life, s.careerId)
  const id = nextQuestion(life, s.n === 0 ? 'easy' : s.n === 1 || !topic ? 'hard' : topic) ?? nextQuestion(life, 'hard') ?? nextQuestion(life, 'easy')
  if (!id) return false
  life.memory.seen[id] = life.turn
  const [question, right, a, b] = questionOf(id)
  const options = stream(life, 'shuffle', life.count).shuffle([{ id: 'yes', label: right }, { id: 'a', label: a }, { id: 'b', label: b }])
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'interview', title: fill(s.for === 'up' ? I.text.up : I.text.job, { title: s.title, employer: s.who }), step: fill(I.text.step, { n: String(s.n + 1) }), text: question,
    options: s.n === 0 ? [...options, { id: 'skip', label: I.text.skip, detail: I.text.skipNote }] : options, ...(said ? { said } : {}), data: { ...s, q: id },
  })
  return true
}
/** What they say when you answer: right or not, and one line of why. */
export function markOf(q: string, option: string): NonNullable<Pending['said']> {
  const [, answer, , , why] = questionOf(q)
  return option === 'yes' ? { ok: true, text: fill(I.text.right, { why }) } : { ok: false, text: fill(I.text.wrong, { answer: answer.replace(/[.?]$/, ''), why }) }
}

/** The rare one: hard work, a sharp mind and luck, and somebody at the top notices. Once in a life at most. */
export function starCard(life: Life) {
  const { career, stats } = life
  const job = career.job!, def = careerById(job.careerId), S = I.star
  if ('star_asked' in life.memory.flags || !S.groups.includes(def.group) || career.effort !== 'high' || job.years < 1) return
  if ((career.hard[def.group] ?? 0) < S.years || career.perf < S.perf || stats.smarts < S.smarts || stats.discipline < S.discipline || stats.reputation < S.reputation || def.levels.length - 1 - job.level < S.left) return
  if (!stream(life, 'star').chance(S.chance)) return
  life.memory.flags.star_asked = life.turn
  const option = (id: 'go' | 'terms' | 'no') => ({ id, label: S[id][0], detail: S[id][1] })
  life.pending.push({ id: uid(life, 'p'), kind: 'star', title: S.title, text: fill(S.text, { boss: job.boss, employer: job.employer }), options: [option('go'), option('terms'), option('no')] })
}
