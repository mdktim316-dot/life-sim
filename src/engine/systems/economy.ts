import { HOMES, balance } from '../data'
import type { Life, Phase } from '../types'
import { bump, clamp, say } from '../util'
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
      if (life.age > 3 && life.wealth !== 'rich') say(life, 'bad', life.wealth === 'upper' ? 'A recession started. Your parents turned the news down when you walked in, and the summer plans got smaller.' : 'A recession started. Somebody\'s hours got cut at home, and dinner got quieter for a while.')
      if (life.wealth !== 'rich') bump(life, 'happiness', life.wealth === 'upper' ? -1 : -3)
      return
    }
    say(life, 'bad', `The economy slipped into a recession. Companies froze hiring and the stock market ${world.stock < 0 ? `fell ${Math.round(-world.stock * 100)}%` : 'barely held on'}.`)
  } else if (kid) return
  else if (before === 'recession' && world.phase !== 'recession') {
    say(life, 'info', `The recession ended.${world.stock > 0.05 ? ` Stocks climbed ${Math.round(world.stock * 100)}%.` : ''}`)
  } else if (world.stock <= -0.2) {
    say(life, 'bad', `Stocks fell ${Math.round(-world.stock * 100)}% this year.`)
  }
}

export function portfolioReturn(life: Life): number {
  const eco = balance(life).economy
  const share = eco.mix[life.money.mix]
  return share * life.world.stock + (1 - share) * life.world.bond
}
