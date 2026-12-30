import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { heirSetup, heirsFor, newLife, step, type Life } from '../src/engine'
import { jobTitle, k12Of, worksAt } from '../src/engine/systems/past'
import { resume } from '../src/engine/resume'
import { pack, unpack } from '../src/save/format'

const load = (f: string) => unpack(readFileSync(`tests/fixtures/${f}.json`, 'utf8'))
const files = ['phase7-owner', 'phase7-family', 'phase7-investors', 'save-v30']
/** Every page has to read like one life: in order, no gaps that go backwards, and the last line is today. */
function check(life: Life) {
  for (const p of life.people.filter(x => x.alive && x.age >= 18)) {
    const h = p.past!
    expect(h, p.name).toBeTruthy()
    expect(h.hs).toBeGreaterThanOrEqual(1.2)
    for (const s of h.school) { expect(s.gpa).toBeLessThanOrEqual(4); expect(s.age).toBeLessThanOrEqual(p.age); expect(s.name && s.what).toBeTruthy() }
    let end = 0
    for (const w of h.work) {
      expect(w.from, `${p.name} ${w.at}`).toBeGreaterThanOrEqual(end)
      expect(w.at).toBeTruthy()
      if (w.to !== null) { expect(w.to).toBeGreaterThanOrEqual(w.from); expect(w.why).toBeTruthy(); end = w.to } else expect(w).toBe(h.work.at(-1))
    }
    const last = h.work.at(-1)
    if (p.work) { expect(last?.to).toBe(null); expect(last!.steps.at(-1)!.title).toBe(jobTitle(p.work)); expect(worksAt(p)).toBeTruthy() } else if (last) expect(last.to).not.toBe(null)
  }
}
describe('where your family studied and worked', () => {
  it.each(files)('fills in %s once and keeps it', f => {
    const a = load(f)
    check(a)
    expect(load(f).people.map(p => p.past)).toEqual(a.people.map(p => p.past))
    expect(unpack(pack(a)).people.map(p => p.past)).toEqual(a.people.map(p => p.past))
  })
  it('adds to the page as the years go by and never rewrites it', () => {
    for (const f of files) {
      let life = load(f)
      const before = new Map(life.people.map(p => [p.id, structuredClone(p.past)]))
      for (let i = 0; i < 12 && !life.dead; i++) {
        while (life.pending.length) life = step(life, { t: 'choose', option: life.pending[0].options.at(-1)!.id }).state
        life = step(life, { t: 'age' }).state
        if (!life.dead) check(life)
      }
      for (const p of life.people) {
        const was = before.get(p.id)
        if (!was) continue
        expect(p.past!.school.slice(0, was.school.length)).toEqual(was.school)
        was.work.forEach((w, n) => { expect(p.past!.work[n].at).toBe(w.at); expect(p.past!.work[n].from).toBe(w.from); expect(p.past!.work[n].steps.slice(0, w.steps.length)).toEqual(w.steps) })
      }
    }
  })
  it('shows the family business as the job', () => {
    const life = load('phase7-family')
    const kin = life.people.filter(p => p.kid?.firm)
    expect(kin.length).toBeGreaterThan(0)
    for (const p of kin) expect(worksAt(p)).toBe(life.career.job!.firm!.name)
  })
  it('gives school-age kids a school and a GPA that match', () => {
    const life = load('save-v30')
    const kid = { ...life.people.find(p => p.kid)!, age: 12 }
    const k = k12Of(life, kid)!
    expect(k.name).toMatch(/Middle School|Hall|School|Day|Aldric/)
    expect(k.gpa).toBeGreaterThan(1)
    expect(k12Of(life, kid)).toEqual(k)
  })
  it('hands the same history to the life you play next', () => {
    let life = load('phase7-family')
    while (!life.dead) { while (life.pending.length) life = step(life, { t: 'choose', option: life.pending[0].options.at(-1)!.id }).state; life = step(life, { t: 'age' }).state }
    const h = heirsFor(life).find(x => x.person.past?.work.some(w => w.to !== null))!
    const next = newLife(heirSetup(life, h.person.id), 5)
    const r = resume(next)
    for (const w of h.person.past!.work.filter(w => w.to !== null)) expect(r.work.some(x => x.company === w.at && x.from === w.from)).toBe(true)
  })
})
