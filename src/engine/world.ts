// How one life connects: who competes with you, and who you know that can help. Reads only.
import { NAMES, WORLD, type HelpRow } from './data'
import { hash } from './rng'
import type { Firm, Life } from './types'
import { fillIn } from './util'

const first = (name: string) => name.split(' ')[0]
/** The one that wants your managers. A business you sold in the same line comes first, then somewhere you worked, then a real company. It never changes. */
export function rivalFor(life: Life, f: Firm, place: string): string {
  if (f.rival) return f.rival
  const sold = (life.sold ?? []).find(s => s.careerId === f.careerId && !s.share && s.name !== f.name)
  const pool = (NAMES.employers as Record<string, string[]>)[(WORLD.rivals as Record<string, string>)[f.careerId]] ?? []
  const old = life.career.history.find(h => pool.includes(h.employer))
  return sold?.name ?? old?.employer ?? (pool.length ? pool[hash(`${life.seed}|rival|${f.careerId}`) % pool.length] : fillIn(WORLD.town, { place }))
}
export interface Helper { id: string; you?: true; who?: string; name: string; line: string }
/** Somebody you know, or your own old job, for each kind of help. One each, the closest person first. You count when nobody else does it. */
export function helpersFor(life: Life, f: Firm): Helper[] {
  const used = new Set<string>()
  const people = [
    ...life.people.filter(p => p.alive && p.age >= 22 && p.role !== 'ex' && p.kid?.firm?.at !== f.name).map(p => ({ id: p.id, name: p.name, rel: p.rel, careerId: p.work?.careerId, as: p.role as string, at: '', pronoun: p.pronoun })),
    ...life.contacts.filter(c => !c.now).map(c => ({ id: c.id, name: c.name, rel: c.rel, careerId: c.careerId, as: 'contact', at: c.met.at, pronoun: c.pronoun })),
  ].sort((a, b) => b.rel - a.rel)
  return WORLD.help.flatMap((h): Helper[] => {
    const did = [...life.career.history, ...(life.career.job && !life.career.job.firm ? [{ careerId: life.career.job.careerId, from: life.age - life.career.job.years, to: life.age }] : [])]
      .filter(j => h.careers.includes(j.careerId) && j.careerId !== f.careerId).reduce((n, j) => n + j.to - j.from, 0)
    if (did >= WORLD.years) return [{ id: h.id, you: true, name: 'You', line: h.you }]
    const p = people.find(x => !used.has(x.id) && x.careerId && (h.careers.includes(x.careerId) ? x.rel >= WORLD.close : h.id === 'customer' && x.rel >= WORLD.customer))
    if (!p) return []
    used.add(p.id)
    const roles = WORLD.roles as Record<string, string>
    const who = fillIn(roles[p.as] ?? roles.friend, { name: first(p.name), at: p.at, kin: p.pronoun === 'she' ? 'sister' : 'brother' })
    return [{ id: h.id, who: p.id, name: p.name, line: fillIn(h.line, { who }) }]
  })
}
/** What all that help is worth, small enough to be a favor. */
export const helpFx = (list: Helper[]) => {
  const rows = list.map(x => WORLD.help.find(h => h.id === x.id)!)
  const sum = (k: keyof Pick<HelpRow, 'rate' | 'open' | 'rep'>) => rows.reduce((n, r) => n + (r[k] ?? 0), 0)
  return { ids: list.map(x => x.id), rate: sum('rate'), open: sum('open'), rep: sum('rep') }
}
export const helpSave = (id: string, sales: number) => { const h = WORLD.help.find(x => x.id === id); return h?.save ? Math.min(h.most!, Math.round(sales * h.save)) : 0 }
