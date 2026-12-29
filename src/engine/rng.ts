// Seeded randomness. Each system asks for its own stream, so adding a new event later
// does not change the stock market in a replayed life.

export function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 16
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  h = Math.imul(h, 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

export class Rng {
  private a: number
  constructor(seed: number) { this.a = seed >>> 0 }
  next(): number {
    this.a = (this.a + 0x6d2b79f5) >>> 0
    let t = this.a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  range(lo: number, hi: number): number { return lo + (hi - lo) * this.next() }
  int(lo: number, hi: number): number { return Math.floor(this.range(lo, hi + 1)) }
  chance(p: number): boolean { return this.next() < p }
  normal(mean: number, sd: number): number {
    const u = 1 - this.next()
    const v = this.next()
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)] }
  shuffle<T>(list: readonly T[]): T[] {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  weighted<T>(list: readonly T[], weight: (item: T) => number): T {
    const weights = list.map(weight)
    let total = 0
    for (const w of weights) total += w
    let roll = this.next() * total
    for (let i = 0; i < list.length; i++) {
      roll -= weights[i]
      if (roll < 0) return list[i]
    }
    return list[list.length - 1]
  }
}

export function stream(life: { seed: number; turn: number }, name: string, extra = 0): Rng {
  return new Rng(hash(`${life.seed}|${life.turn}|${name}|${extra}`))
}
