import { HOMES, balance } from '../data'
import type { Life, Phase } from '../types'
import { bump, clamp, invested, tell } from '../util'
import { stream } from '../rng'

/** Everyone in the game lives through the same economy. */
export function economyYear(life: Life) {
  const eco = balance(life).economy
  const rng = stream(life, 'economy')
  const world = life.world
  const before = world.phase
  const odds = eco.phases[before].next
  world.phase = rng.weighted(Object.keys(odds) as Phase[], p => odds[p])
  world.phaseYears = world.phase === before ? world.phaseYears + 1 : 1
  const phase = eco.phases[world.phase]
  world.prevStock = world.stock
  const rebound = before === 'recession' && world.phase !== 'recession' ? eco.rebound : 0
  world.stock = clamp(rng.normal(phase.stock[0] + rebound, phase.stock[1]), -0.4, 0.38)
  world.bond = clamp(rng.normal(phase.bond[0], phase.bond[1]), -0.14, 0.14)
  // Home prices follow the economy at a distance and drift back toward normal
  const h = HOMES.market
  const usual = Math.pow(1 + h.trend, life.turn)
  world.homeGrowth = clamp(rng.normal(h[world.phase], h.noise) + (usual / world.homes - 1) * h.pull, -0.16, 0.14)
  world.homes = clamp(world.homes * (1 + world.homeGrowth), 0.5, 2.4)
  const kid = life.age < 18
  if (world.phase === 'recession' && before !== 'recession') {
    world.recessions++
    // From the back seat a recession is a mood at the dinner table
    if (kid) {
      if (life.age > 3 && life.wealth !== 'rich') tell(life, 4, 'bad', life.wealth === 'upper' ? 'A recession started. Your parents turned the news down when you walked in, and the summer plans got smaller.' : 'A recession started. Somebody\'s hours got cut at home, and dinner got quieter for a while.')
      if (life.wealth !== 'rich') bump(life, 'happiness', life.wealth === 'upper' ? -1 : -3)
      return
    }
    tell(life, 4, 'bad', `A recession started and companies froze hiring.${world.stock < 0 && invested(life) < 3000 ? ` Stocks fell ${Math.round(-world.stock * 100)}%.` : ''}`)
  } else if (kid) return
  else if (before === 'recession' && world.phase !== 'recession') {
    tell(life, 4, 'info', `The recession ended${world.stock > 0.05 ? ` and stocks climbed ${Math.round(world.stock * 100)}%` : ''}.`)
  } else if (world.stock <= -0.2 && invested(life) < 3000) {
    tell(life, 4, 'bad', `Stocks fell ${Math.round(-world.stock * 100)}% this year.`)
  }
}

export function portfolioReturn(life: Life): number {
  const eco = balance(life).economy
  const share = eco.mix[life.money.mix]
  return share * life.world.stock + (1 - share) * life.world.bond
}
