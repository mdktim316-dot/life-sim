// Every car a dealer can stock, and what it is worth. A catalog car's id is model/trim/year, like civic/si/2019.
import catalogFile from '../data/catalog.json'
import dealersFile from '../data/dealers.json'
import type { CarModel } from './data'
import { hash } from './rng'

export type CarKind = 'economy' | 'family' | 'truck' | 'ev' | 'sport' | 'muscle' | 'luxury' | 'sportlux' | 'supercar' | 'exotic' | 'ultralux' | 'modern_classic' | 'classic' | 'hyper'
interface KindDef { maintain: number; fuel: number; insure: number; reliability: number; looks: number; joy: number; milesYear: number; milesHit: number; fade: number; floor: number; level: number }
export interface Trim { name: string; hp: number; x: number; msrp?: number; from?: number; to?: number }
export interface CatalogRow {
  id: string; make: string; name: string; body: string; kind: CarKind; years: [number, number]; used: Record<string, number>; trims: Trim[]
  rel?: number; joy?: number; looks?: number; fuel?: number; fade?: number; lux?: boolean
}
export const CATALOG = catalogFile.models as unknown as CatalogRow[]
export const NEWEST = catalogFile.newest.year
const KINDS = catalogFile.kinds as unknown as Record<CarKind, KindDef>
const LUXURY: CarKind[] = ['luxury', 'sportlux', 'exotic', 'ultralux', 'hyper']
const PLAIN = ['Chevrolet', 'Ford', 'Toyota', 'Nissan', 'Dodge', 'Honda']
/** Sold by the marble-floor dealer, not the one with free coffee. */
export const isLux = (row: CatalogRow) => row.lux ?? (!PLAIN.includes(row.make) && (LUXURY.includes(row.kind) || row.kind === 'supercar'))
export const kindOf = (row: CatalogRow) => KINDS[row.kind]
export const slug = (trim: string) => trim.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'base'
export const trimFits = (row: CatalogRow, trim: Trim, year: number) => year >= Math.max(row.years[0], trim.from ?? 0) && year <= Math.min(row.years[1], trim.to ?? 9999)
export const carId = (row: CatalogRow, trim: Trim, year: number) => `${row.id}/${slug(trim.name)}/${year}`

const byId = new Map(CATALOG.map(row => [row.id, row]))
export const catalogRow = (modelId: string) => byId.get(modelId.split('/')[0])
export const isCatalog = (modelId: string) => modelId.includes('/')

const curves = new Map<string, [number, number][]>()
function curve(row: CatalogRow) {
  let points = curves.get(row.id)
  if (!points) {
    points = Object.entries(row.used).map(([y, p]) => [Number(y), p] as [number, number]).sort((a, b) => a[0] - b[0])
    const sold = row.trims.filter(t => t.msrp && trimFits(row, t, NEWEST))
    if (sold.length) points.push([NEWEST, sold.reduce((a, t) => a + t.msrp! / t.x, 0) / sold.length])
    curves.set(row.id, points)
  }
  return points
}
/** Average asking price for a model year at normal miles, before trim. Years outside what we know fade at the kind's rate. */
export function averagePrice(row: CatalogRow, year: number): number {
  const points = curve(row)
  const kind = kindOf(row)
  const fade = row.fade ?? kind.fade
  const [first, last] = [points[0], points[points.length - 1]]
  let price: number
  if (year <= first[0]) price = first[1] * Math.pow(1 - fade, first[0] - year)
  else if (year >= last[0]) price = last[1] / Math.pow(1 - fade, year - last[0])
  else {
    const i = points.findIndex(p => p[0] >= year)
    const [a, b] = [points[i - 1], points[i]]
    price = a[1] * Math.pow(b[1] / a[1], (year - a[0]) / (b[0] - a[0]))
  }
  return Math.max(price, floorOf(row))
}
/** Nothing with an engine is worth less than this, and fast cars never fall as far as plain ones. */
const floorOf = (row: CatalogRow) => {
  const first = curve(row)[0][1]
  return Math.min(first, Math.max(KINDS[row.kind].floor, first * (KINDS[row.kind].fade < 0.06 ? 0.45 : 0.06)))
}
export const trimPrice = (row: CatalogRow, trim: Trim, year: number, isNew = false) => (isNew && trim.msrp ? trim.msrp : averagePrice(row, year) * trim.x)
/** Old cars get driven less, so the miles pile up more slowly after twelve years. */
export const normalMiles = (row: CatalogRow, year: number) => {
  const age = Math.max(0.4, NEWEST - year)
  return Math.round((Math.min(age, 12) + Math.max(0, age - 12) * 0.3) * kindOf(row).milesYear)
}
/** How far the miles push the price from the average. Double the miles costs roughly a fifth. */
export function milesFactor(row: CatalogRow, year: number, miles: number) {
  const kind = kindOf(row)
  const pad = kind.milesYear * 1.6
  return Math.min(1.35, Math.max(0.5, Math.pow((normalMiles(row, year) + pad) / (miles + pad), kind.milesHit)))
}
const P = dealersFile.pricing
export const conditionFactor = (condition: number) => (condition >= 72 ? 1 + ((condition - 72) / 28) * (P.conditionHigh - 1) : P.conditionLow + (1 - P.conditionLow) * Math.pow(Math.max(0, condition) / 72, 0.8))
export const accidentFactor = (accidents: number) => P.accident[Math.min(accidents, P.accident.length - 1)]
export const fairPrice = (row: CatalogRow, trim: Trim, year: number, miles: number, condition: number, accidents: number) =>
  Math.max(500, trimPrice(row, trim, year) * milesFactor(row, year, miles) * conditionFactor(condition) * accidentFactor(accidents))

/** A classic is known by its year forever. Everything else is just your car after a while. */
const keepsYear = (row: CatalogRow) => ['classic', 'modern_classic', 'hyper'].includes(row.kind)
/** People say BMW 330i and Lexus RX 350, not BMW 3 Series 330i. */
const called = (row: CatalogRow, trim: Trim) => `${row.make} ${trim.name && (/ Series$|-Class$/.test(row.name) || trim.name.startsWith(`${row.name} `)) ? trim.name : `${row.name}${trim.name ? ` ${trim.name}` : ''}`}`
const collectible = (row: CatalogRow) => (row.fade ?? kindOf(row).fade) <= 0.005

const models = new Map<string, CarModel>()
/** Turns a catalog id into the same shape the rest of the game already uses for cars. */
export function catalogModel(id: string): CarModel | undefined {
  const known = models.get(id)
  if (known) return known
  const [rowId, trimId, yearText] = id.split('/')
  const row = byId.get(rowId)
  if (!row) return undefined
  const trim = row.trims.find(t => slug(t.name) === trimId) ?? row.trims[0]
  const year = Number(yearText)
  const isNew = yearText.endsWith('n')
  const y = isNew ? NEWEST : Number.isFinite(year) ? year : row.years[1]
  const kind = kindOf(row)
  const text = dealersFile.text.kinds[row.kind]
  const pickText = (list: string[], salt: string) => list[hash(row.id + salt) % list.length]
  const price = trimPrice(row, trim, y, isNew)
  const age = isNew ? 0 : NEWEST - y
  const model: CarModel = {
    id, body: row.body, isNew, age, price: Math.round(price),
    level: price < 9000 ? 1 : price < 20000 ? 2 : price < 38000 ? 3 : price < 65000 ? 4 : price < 95000 ? 5 : price < 180000 ? 6 : price < 450000 ? 7 : price < 1000000 ? 8 : 9,
    name: `${y} ${called(row, trim)}`, short: `${keepsYear(row) ? `${y} ` : ''}${called(row, trim)}`,
    miles: isNew ? 12 : normalMiles(row, y),
    feel: pickText(text.feel, 'feel'), react: pickText(text.react, 'react'),
    maintain: Math.round(kind.maintain * (1 + Math.min(0.7, Math.max(0, age - 3) * 0.04)) * (isLux(row) && ['sport', 'ev'].includes(row.kind) ? 1.5 : 1)),
    fuel: row.fuel ?? kind.fuel, insure: kind.insure * (0.62 + 0.9 * Math.sqrt(price / 60000)),
    reliability: Math.max(30, (row.rel ?? kind.reliability) - Math.min(14, age * 0.5)),
    looks: row.looks ?? kind.looks, joy: (row.joy ?? kind.joy) * (1 + Math.log2(Math.max(0.7, Math.min(2.4, trim.x))) * 0.08),
    drop: Math.min(0.3, 1 - averagePrice(row, y - 1) / averagePrice(row, y)), firstDrop: Math.min(0.25, Math.max(0.02, 1 - (averagePrice(row, NEWEST - 1) * trim.x) / Math.max(1, price))),
    floor: floorOf(row) * trim.x, hp: trim.hp,
  }
  models.set(id, model)
  return model
}
/** What an owned catalog car would sell for today. It slides down the same price curve the dealers use, or up it if people collect them. */
export function marketValue(modelId: string, ageNow: number, miles: number, condition: number, accidents: number): number {
  const row = catalogRow(modelId)!
  const model = catalogModel(modelId)!
  const trim = row.trims.find(t => slug(t.name) === modelId.split('/')[1]) ?? row.trims[0]
  const bought = NEWEST - model.age
  const passed = Math.max(0, ageNow - model.age)
  const year = bought - passed
  const base = collectible(row) ? averagePrice(row, bought) * Math.pow(1 - (row.fade ?? kindOf(row).fade), Math.min(passed, 40)) : averagePrice(row, year)
  return Math.max(400, base * trim.x * milesFactor(row, year, miles) * conditionFactor(condition) * accidentFactor(accidents))
}
export const yearlyMiles = (modelId: string) => kindOf(catalogRow(modelId)!).milesYear
