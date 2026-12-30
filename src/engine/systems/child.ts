// Growing up: school from kindergarten to graduation, allowance, a first car and the choice at eighteen.
import { FAMILY, NAMES, SPORTS, balance, carModel, cityById } from '../data'
import { birthHood } from './hoods'
import { handOver } from './folks'
import { newCar } from './cars'
import { factoryColors } from './dealers'
import type { Life, PendingOption, Stage } from '../types'
import { big, bump, clamp, money, parentsOf, round, say, uid, win, tell, news } from '../util'
import { stream } from '../rng'
import { colleges, costQuote, effortYear, family, gradeTarget, highSchoolGpa, offersOpen, schoolStanding, tutorDeal } from './school'
import { makeOpening, refreshOpenings } from './career'
import { partYear, setPart } from './hiring'
import { careerById } from '../data'
import { entryStanding } from '../standing'
import { meetSomeone } from './events'
import { newScene } from './social'
import { aidName, signingDay } from './sport'

const GRADE = ['Kindergarten', 'First grade', 'Second grade', 'Third grade', 'Fourth grade', 'Fifth grade', 'Sixth grade', 'Seventh grade', 'Eighth grade', 'Freshman year', 'Sophomore year', 'Junior year', 'Senior year']
export const gradeName = (age: number) => GRADE[clamp(age - 5, 0, 12)]
export const letter = (gpa: number) => (gpa >= 3.85 ? 'A' : gpa >= 3.5 ? 'A-' : gpa >= 3.15 ? 'B+' : gpa >= 2.85 ? 'B' : gpa >= 2.5 ? 'B-' : gpa >= 2.15 ? 'C+' : gpa >= 1.85 ? 'C' : gpa >= 1.4 ? 'C-' : gpa >= 0.9 ? 'D' : 'F')

export function schoolFor(life: Life, stage: Stage, not = ''): string {
  const rng = stream(life, `school-${stage}${not}`)
  const list = NAMES.schools.k12
  if (life.wealth === 'rich') return rng.pick(list.prep.filter(n => n !== not))
  const kind = stage === 'elementary' ? 'Elementary' : stage === 'middle' ? 'Middle School' : 'High'
  return `${rng.pick(list[stage].filter(n => `${n} ${kind}` !== not))} ${kind}`
}
function startStage(life: Life, stage: Stage) {
  const { edu } = life
  const name = schoolFor(life, stage)
  edu.k12 = { stage, name, last: edu.k12?.last ?? null, gpaSum: 0, gpaYears: 0 }
  if (stage === 'elementary') say(life, 'school', `You started kindergarten at ${name}. ${family(life).school}`)
  if (stage === 'middle') say(life, 'school', `You started middle school at ${name}. Your grades start to follow you now. You decide how hard to work.`)
  if (stage === 'high') say(life, 'school', `You started high school at ${name}. Colleges look at every grade from here on.`)
  if (stage !== 'elementary') newScene(life)
  // New building, new people
  if (stage !== 'elementary' || !life.people.some(p => p.role === 'friend' && p.alive)) meetSomeone(life, stream(life, 'classmate'))
}

/** One year of being a kid. Runs instead of work, taxes and rent until eighteen. */
export function childYear(life: Life) {
  const { edu } = life
  const rng = stream(life, 'child')
  const f = family(life)
  // The year you just finished
  if (edu.k12) {
    const c = balance(life).school
    const noise = c.noise * (edu.study === 'hard' ? 0.35 : 1)
    const gpa = clamp(Math.round((gradeTarget(life) + rng.normal(0, noise)) * 100) / 100, 0.3, 4)
    const before = edu.k12.last
    edu.k12.last = gpa
    edu.k12.gpaSum += gpa
    edu.k12.gpaYears++
    if (edu.k12.stage === 'elementary') bump(life, 'smarts', (100 - life.stats.smarts) * 0.012)
    else {
      effortYear(life)
      const move = before === null || life.age === 12 ? '' : gpa > before + 0.12 ? ', up from last year' : gpa < before - 0.12 ? ', down from last year' : ''
      say(life, 'school', `You finished ${gradeName(life.age - 1).toLowerCase()} with a ${gpa.toFixed(2)} GPA, a${/^[AF]/.test(letter(gpa)) ? 'n' : ''} ${letter(gpa)} average${move}.`)
      if (gpa >= 3.7) for (const p of parentsOf(life)) p.rel = clamp(p.rel + 1.5, 0, 100)
      if (gpa < 1.5) {
        for (const p of parentsOf(life)) p.rel = clamp(p.rel - 4, 0, 100)
        say(life, 'bad', 'The report card went on the table and nobody ate dinner.')
      }
    }
  }
  // Pocket money, and a paycheck if you have one
  const t = FAMILY.teen
  if (life.age >= 9) {
    const [lo, hi] = f.allowance
    const allowance = (lo + (hi - lo) * clamp((life.age - 9) / 8, 0, 1)) * (parentsOf(life).length ? 1 : 0.3)
    life.money.cash += Math.round(allowance * clamp(0.15 + life.stats.discipline / 160, 0.15, 0.75))
  }
  const earned = life.age > t.minWorkAge && edu.k12 ? partYear(life) : 0
  if (earned > 0) {
    const pay = round(earned * rng.range(0.94, 1.04), 10)
    const kept = Math.round(pay * t.keep)
    life.money.cash += kept
    life.tally.earned += pay
    if (life.age === 15 || !('first_check' in life.memory.flags)) {
      life.memory.flags.first_check = life.turn
      say(life, 'money', `Your part-time job paid ${money(pay)} and you kept ${money(kept)} of it.`)
    }
  }

  if (life.age === 5) startStage(life, 'elementary')
  if (life.age === 11) startStage(life, 'middle')
  if (life.age === 14) startStage(life, 'high')
  if (life.age === 16) firstCarCard(life)
  if (life.age === 17 && edu.k12) say(life, 'school', 'You are a senior, and college applications are open.')
  if (life.age === 18 && edu.k12) finishHighSchool(life)
}

/** 0 to 1: grades, behavior and how close you are to your parents. */
export function parentTrust(life: Life): { score: number; grades: number; behavior: number; closeness: number } {
  const grades = clamp((highSchoolGpa(life) - 1.4) / 2.2, 0, 1)
  const behavior = clamp(0.62 + (life.stats.discipline - 50) / 110 - life.tally.trouble * 0.16, 0, 1)
  const parents = parentsOf(life)
  const closeness = parents.length ? clamp((Math.max(...parents.map(p => p.rel)) - 15) / 65, 0, 1) : 0
  return { score: (grades + behavior + closeness) / 3, grades, behavior, closeness }
}

function firstCarCard(life: Life) {
  const f = family(life)
  const { good, ok } = FAMILY.firstCar
  const trust = parentTrust(life)
  const options: PendingOption[] = []
  const gifts: Record<string, { modelId: string; cash: number }> = {}
  const add = (id: string, modelId: string, label: string, detail: string, cash = 0) => {
    gifts[id] = { modelId, cash }
    options.push({ id, label, detail })
  }
  const rng = stream(life, 'firstcar')
  const from = (key: keyof typeof FAMILY.firstCar.cars) => { const id = rng.pick(FAMILY.firstCar.cars[key]); return { id, name: carModel(id).name } }
  // The keys they hand you are to a car they really have. A model in the family's own list goes by its id
  const drives = (kinds: string[]) => { const c = life.folks?.cars.find(x => kinds.some(k => FAMILY.firstCar.cars[k as 'old'].includes(x.id))); return c && { id: c.id, name: carModel(c.id).name } }
  const uncle = from('old')
  const old = drives(['old']) ?? from('old')
  const better = drives(['family', 'old']) ?? from('family')
  const nice = drives(['nice', 'new']) ?? from('nice')
  const fresh = from('new')
  const helpful = parentsOf(life).length > 0
  const why = trust.score >= good ? 'Your grades and your word were good, and they noticed.' : trust.score >= ok ? 'They had doubts about your grades or your judgment, and it showed in the offer.' : 'After the last couple of years, they were not about to hand you keys.'
  if (helpful && trust.score >= ok && life.wealth !== 'poor') {
    const strong = trust.score >= good
    if (life.wealth === 'working') strong ? add('hand', old.id, `Take the family's ${old.name}`, 'High miles, free, and yours') : add('fund', '', 'Take their help and shop for one', `${money(f.fund)} toward something used`, f.fund)
    if (life.wealth === 'middle') {
      strong ? add('hand', better.id, `Take the family's ${better.name}`, 'Your parent moves up, you get the old one') : add('uncle', uncle.id, `Take your uncle's ${uncle.name}`, 'It runs. Mostly')
      add('fund', '', 'Take cash and pick your own', `${money(strong ? f.fund : f.fund / 2)} toward it`, strong ? f.fund : f.fund / 2)
    }
    if (life.wealth === 'upper') {
      add('hand', better.id, `Take the family's ${better.name}`, 'Clean, boring and paid for')
      add('fund', '', 'Take cash and pick your own', money(strong ? f.fund : f.fund / 2), strong ? f.fund : f.fund / 2)
    }
    if (life.wealth === 'rich') {
      add('hand', strong ? nice.id : better.id, strong ? `Take the ${nice.name}` : `Take the ${better.name}`, strong ? 'Your parent moves up, and you get the good one' : 'A test, they called it')
      if (trust.score >= FAMILY.firstCar.brandNew) add('new', fresh.id, `Take the brand new ${fresh.name}`, 'It is in the driveway with a bow on it')
      add('fund', '', 'Take the money and choose it yourself', money(strong ? f.fund : f.fund * 0.2), strong ? f.fund : f.fund * 0.2)
    }
  }
  options.push({ id: 'save', label: options.length ? 'Say no and buy your own' : 'Save up for your own', detail: `You have ${money(life.money.cash)}` })
  if (life.edu.hours === 'none') options.push({ id: 'work', label: 'Get a part-time job and save', detail: 'About 10 hours a week after school' })
  life.pending.push({
    id: uid(life, 'p'), kind: 'firstcar', title: 'Sixteen, with a license',
    text: options.some(o => ['hand', 'uncle', 'fund'].includes(o.id)) ? why : !helpful ? 'There is nobody to hand you keys. Whatever you drive, you will buy.' : life.wealth === 'poor' ? 'Your family would help if they could. There is nothing extra this year. Whatever you drive, you will buy.' : why,
    options, data: { gifts },
  })
}
export function resolveFirstCar(life: Life, option: string, gifts: Record<string, { modelId: string; cash: number }>) {
  const gift = gifts[option]
  if (option === 'work') {
    setPart(life, 'crew', 'few')
    return say(life, 'choice', 'You opened a savings account and named it Car.')
  }
  if (!gift) return say(life, 'choice', 'You decided your first car would be one you paid for.')
  if (gift.modelId) {
    const model = carModel(gift.modelId)
    const giver = parentsOf(life)[0]?.role ?? 'family'
    life.garage.push(newCar(life, model.id, { color: (option === 'hand' && life.folks?.cars.find(c => c.id === model.id)?.color) || stream(life, 'giftcolor').pick(factoryColors(model.id, false)), paid: 0, condition: model.isNew ? 100 : clamp(90 - model.age * 1.6, 50, 92), history: [{ age: life.age, text: option === 'uncle' ? 'Your uncle\'s before it was yours' : `A gift from your ${giver}` }] }))
    if (option === 'hand') handOver(life, model.id)
    tell(life, 4, 'car', `You got your first car, ${/^[aeiou8]/i.test(model.name) ? 'an' : 'a'} ${model.name}. You drove it nowhere in particular for two hours.`)
    big(life, { kind: 'car', head: model.name, sub: 'Your first car', art: model.id, color: life.garage[life.garage.length - 1].color })
    win(life, `Got a first car, ${/^[aeiou8]/i.test(model.name) ? 'an' : 'a'} ${model.name}`, 12)
    bump(life, 'happiness', 8)
  } else {
    life.money.cash += Math.round(gift.cash)
    say(life, 'choice', `Your parents put in ${money(gift.cash)}. The rest of the choice is yours. Dealers are under Shopping.`)
    bump(life, 'happiness', 5)
  }
}

export function leaveHighSchool(life: Life) {
  const k = life.edu.k12!
  life.edu.hsGpa = Math.round(highSchoolGpa(life) * 100) / 100
  life.edu.k12 = null
  life.edu.level = 'none'
  life.edu.crowd = null
  life.edu.pop = 0
  life.edu.club = null
  life.edu.tutor = false
  tell(life, 1, 'choice', `You dropped out of ${k.name} at ${life.age}. A lot of doors just got heavier. None of them locked, and the GED is there when you want it.`)
  life.tally.regrets.push({ text: 'Left high school without a diploma', size: 24 })
  for (const p of parentsOf(life)) p.rel = clamp(p.rel - 14, 0, 100)
  bump(life, 'stress', -6)
  refreshOpenings(life)
}
function finishHighSchool(life: Life) {
  const k = life.edu.k12!
  const gpa = Math.round(highSchoolGpa(life) * 100) / 100
  life.edu.hsGpa = gpa
  life.edu.k12 = null
  if (gpa < 1.2) {
    life.edu.level = 'none'
    tell(life, 1, 'bad', `You did not have the credits to graduate from ${k.name}. The GED gets you the same doors.`)
    news(life, 'noDiploma')
  } else {
    life.edu.level = 'hs'
    tell(life, 1, 'good', `You graduated from ${k.name} with a ${gpa.toFixed(2)} GPA.${gpa >= 3.85 ? ' You gave a short speech and meant most of it.' : ''}`)
    big(life, { kind: 'graduation', head: k.name, sub: `High school diploma, ${gpa.toFixed(2)} GPA` })
    if (gpa >= 3.7) win(life, `Graduated high school with a ${gpa.toFixed(2)}`, 14)
  }
  life.edu.club = null
  life.edu.crowd = null
  life.edu.tutor = false
  bump(life, 'happiness', 5)
  pathCard(life)
}

/** Eighteen: college, community college, a trade, the military, work or a year to think. */
export function pathCard(life: Life) {
  const { edu } = life
  refreshOpenings(life)
  const options: PendingOption[] = []
  const cost = (programId: string, name: string) => {
    const q = costQuote(life, programId, name)
    return q.you < 100 ? 'Costs you nothing' : `About ${money(q.you)} a year on you`
  }
  const yes = offersOpen(life)
  const list = colleges(life)
  const ready = list.filter(c => c.programId !== 'community' && !yes.some(o => o.id === c.id) && schoolStanding(life, c).status === 'ready').sort((a, b) => b.gpa - a.gpa)
  // Coaches come first. A scholarship is the best price anybody will offer you
  const signing = signingDay(life)
  for (const o of signing) options.push({ id: `sign:${o.school.name}`, label: `Play ${SPORTS.sports[o.sport].word} at ${o.school.name}`, detail: `${life.sport.commit === o.school.name ? 'You committed here. ' : ''}${aidName(o)}. ${o.play}. ${o.you < 100 ? 'Costs you nothing' : `About ${money(o.you)} a year on you`}` })
  for (const o of yes) options.push({ id: `enroll:${o.id}`, label: o.schoolName, detail: `Accepted. ${cost(o.programId, o.schoolName)}` })
  // Meet the bar and a seat is there, even if you never got around to applying
  const spare = [...ready.filter(c => c.programId === 'in_state'), ...ready.filter(c => c.programId !== 'in_state')].slice(0, Math.max(0, 4 - yes.length - signing.length))
  for (const c of spare) options.push({ id: `enroll:${c.id}`, label: c.name, detail: `You meet what they ask for. ${cost(c.programId, c.name)}` })
  if (edu.level !== 'none') options.push({ id: `enroll:${list[0].id}`, label: list[0].name, detail: `Community college, two years. ${cost('community', list[0].name)}` })
  if (edu.level !== 'none') options.push({ id: 'trade', label: 'Learn a trade', detail: 'Electrical apprentice. Paid from day one, no tuition' })
  if (entryStanding(life, careerById('military'), 0).status === 'ready') options.push({ id: 'military', label: 'Join the military', detail: 'Four years. Housing covered, then the GI Bill for school' })
  options.push({ id: 'work', label: 'Get a job', detail: 'Start earning now' }, { id: 'off', label: 'Take a year to figure it out', detail: 'Live at home. You can apply again next year' })
  life.pending.push({ id: uid(life, 'p'), kind: 'path', title: 'What now?', text: `You are eighteen${edu.level === 'none' ? ' with no diploma' : ` with a ${(edu.hsGpa ?? 0).toFixed(2)} GPA${edu.sat ? ` and a ${edu.sat} SAT` : ''}`}. This is the first big one that is all yours.`, options })
}
export function startCareer(life: Life, careerId: string) {
  const def = careerById(careerId)
  return makeOpening(life, def, 0, stream(life, `start-${careerId}`))
}

/** What your family's money looked like from the back seat. Used once, at birth. */
export function birthStory(life: Life): string {
  const f = family(life)
  const mother = life.people.find(p => p.role === 'mother')
  const father = life.people.find(p => p.role === 'father')
  const older = life.people.filter(p => p.role === 'sibling').length
  const who = mother && father ? `${mother.name.split(' ')[0]} and ${father.name.split(' ')[0]}` : (mother ?? father)?.name.split(' ')[0] ?? 'your aunt'
  return `You were born in ${cityById(life.city).name} to ${who}${older ? `, with ${older === 1 ? 'an older sibling' : `${older} older siblings`} already at home` : ''}. Home was ${f.homes[Math.max(0, f.places.findIndex(p => p.name === life.folks?.home.name))]} in ${life.folks?.home.hood ?? birthHood(life).name}, ${f.area}.`
}
export { tutorDeal }
