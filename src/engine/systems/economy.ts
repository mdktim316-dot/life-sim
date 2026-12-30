import { ECONOMY, HOMES, PHRASES, balance, careerById, type FieldMood, type Trend } from '../data'
import type { Life, Phase } from '../types'
import { bump, clamp, fresh, invested, tell } from '../util'
import { stream } from '../rng'

const CALM: FieldMood = { hire: 1, raise: 1, layoff: 1 }
export const trendOf = (life: Life): Trend | null => (life.world.trend ? (ECONOMY.trends.find(t => t.id === life.world.trend!.id) ?? null) : null)
/** How the trend of the moment treats one line of work. */
export const fieldMood = (life: Life, group: string): FieldMood => trendOf(life)?.groups[group] ?? CALM
/** What gas costs next to a normal year. */
export const fuelPrice = (life: Life) => trendOf(life)?.fuel ?? 1

/** Housing booms, tech busts, high rates. One at a time, for a few years, with a quiet stretch in between. */
function trendYear(life: Life) {
  const { world } = life
  const rng = stream(life, 'trend')
  const grown = life.age >= 16
  const mine = life.career.job ? careerById(life.career.job.careerId).group : ''
  let next: string | null = null
  if (world.trend) {
    if (world.trend.left > 1) {
      world.trend = { ...world.trend, years: world.trend.years + 1, left: world.trend.left - 1 }
      return
    }
    const over = trendOf(life)
    world.trend = null
    world.rest = 0
    next = Object.entries(over?.next ?? {}).find(([, p]) => rng.chance(p))?.[0] ?? null
    if (!next && grown && over) tell(life, 4, 'info', fresh(life, rng, over.end))
  } else world.rest++
  if (!next) {
    if (world.rest < ECONOMY.rest || !rng.chance(ECONOMY.chance)) return
    next = rng.weighted(ECONOMY.trends.filter(t => t.phases.includes(world.phase)), t => t.weight).id
  }
  const t = ECONOMY.trends.find(x => x.id === next)!
  world.trend = { id: t.id, years: 1, left: rng.int(t.years[0], t.years[1]) }
  if (t.phase && t.phase !== world.phase) {
    world.phase = t.phase
    world.phaseYears = 1
  }
  if (!grown) return
  const mood = t.groups[mine]
  tell(life, mood && !life.career.retired ? 2 : 4, mood && mood.layoff < 1 ? 'good' : mood ? 'bad' : 'info', `${fresh(life, rng, t.line)}${mood ? (mood.layoff < 1 ? ' Your field is in demand.' : ' Your field is feeling it.') : ''}`)
}

/** Where home prices would be with no booms or busts. An older save picks the trend up from the year it was updated. */
export const usualHomes = (world: Life['world'], turn: number) => (world.homesFrom ? world.homesFrom[1] * Math.pow(1 + HOMES.market.trend, turn - world.homesFrom[0]) : Math.pow(1 + HOMES.market.trend, turn))
/** Everyone in the game lives through the same economy. */
export function economyYear(life: Life) {
  const eco = balance(life).economy
  const rng = stream(life, 'economy')
  const world = life.world
  const before = world.phase
  const odds = eco.phases[before].next
  world.phase = rng.weighted(Object.keys(odds) as Phase[], p => odds[p])
  world.phaseYears = world.phase === before ? world.phaseYears + 1 : 1
  trendYear(life)
  const trend = trendOf(life)
  const phase = eco.phases[world.phase]
  world.prevStock = world.stock
  const rebound = before === 'recession' && world.phase !== 'recession' ? eco.rebound : 0
  world.stock = clamp(rng.normal(phase.stock[0] + rebound + (trend?.stock ?? 0), phase.stock[1]), -0.4, 0.38)
  world.bond = clamp(rng.normal(phase.bond[0], phase.bond[1]), -0.14, 0.14)
  // Home prices follow the economy at a distance and drift back toward normal
  const h = HOMES.market
  const usual = usualHomes(world, life.turn)
  world.homeGrowth = clamp(rng.normal(h[world.phase], h.noise) + (trend?.homes ?? 0) + (usual / world.homes - 1) * h.pull, h.limits[0], h.limits[1])
  // Held near the trend, not under one number, so a long life never runs into a ceiling
  world.homes = clamp(world.homes * (1 + world.homeGrowth), usual * h.band[0], usual * h.band[1])
  const last = world.past.at(-1)
  world.past.push({ age: life.age, phase: world.phase, stocks: Math.round((last?.stocks ?? 100) * (1 + world.stock) * 10) / 10, homes: Math.round((last?.homes ?? 100) * (1 + world.homeGrowth) * 10) / 10, trend: world.trend?.id ?? null })
  const kid = life.age < 18
  if (world.phase === 'recession' && before !== 'recession') {
    world.recessions++
    // From the back seat a recession is a mood at the dinner table
    if (kid) {
      if (life.age > 3 && life.wealth !== 'rich') tell(life, 4, 'bad', fresh(life, rng, life.wealth === 'upper' ? PHRASES.recessionUpper : PHRASES.recessionKid))
      if (life.wealth !== 'rich') bump(life, 'happiness', life.wealth === 'upper' ? -1 : -3)
      return
    }
    tell(life, 4, 'bad', `${fresh(life, rng, PHRASES.recession)}${world.stock < 0 && invested(life) < 3000 ? ` Stocks fell ${Math.round(-world.stock * 100)}%.` : ''}`)
  } else if (kid) return
  else if (before === 'recession' && world.phase !== 'recession') {
    tell(life, 4, 'info', `${fresh(life, rng, PHRASES.recovery)}${world.stock > 0.05 ? ` Stocks climbed ${Math.round(world.stock * 100)}%.` : ''}`)
  } else if (world.stock <= -0.2 && invested(life) < 3000) {
    tell(life, 4, 'bad', `Stocks fell ${Math.round(-world.stock * 100)}% this year.`)
  }
}

export function portfolioReturn(life: Life): number {
  const eco = balance(life).economy
  const share = eco.mix[life.money.mix]
  return share * life.world.stock + (1 - share) * life.world.bond
}
