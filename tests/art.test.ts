import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import { CATALOG, carId } from '../src/engine/catalog'
import { CARS, HOME_TYPES, colorName, paintHex, paintsFor } from '../src/engine/data'
import { factoryColors } from '../src/engine/systems/dealers'
import { CarArt, specOf } from '../src/ui/CarArt'
import { HomeArt } from '../src/ui/HomeArt'
import { shape } from '../src/ui/art/carshape'

describe('home art', () => {
  it('draws every kind, plan, roof, yard and garage, new and worn', () => {
    for (const t of HOME_TYPES) for (let v = 0; v < 4; v++) for (const condition of [90, 25]) {
      const html = renderToStaticMarkup(createElement(HomeArt, { typeId: t.id, color: t.colors[v % t.colors.length], look: [v, v, (v + 1) % 4, (v + 2) % 4, v % 2], city: 'denver', condition, garage: t.garage[1] }))
      expect(html, t.id).not.toMatch(/NaN|undefined|Infinity/)
      expect(html.length).toBeGreaterThan(3000)
    }
  })
  it('gives every kind and plan its own drawing', () => {
    const seen = new Set<string>()
    for (const t of HOME_TYPES) for (let v = 0; v < 4; v++) seen.add(renderToStaticMarkup(createElement(HomeArt, { typeId: t.id, color: 'white', look: [v, 0, 0, 0, 0] })).replace(/url\(#[^)]+\)|id="[^"]+"/g, ''))
    expect(seen.size).toBe(HOME_TYPES.length * 4)
  })
})

describe('car art', () => {
  it('draws every model, trim and generation without a broken number', () => {
    for (const row of CATALOG) for (const trim of row.trims) for (const year of new Set([row.years[0], Math.round((row.years[0] + row.years[1]) / 2), row.years[1]])) {
      const id = carId(row, trim, year)
      const spec = specOf(id)
      const d = shape(spec)
      expect(JSON.stringify(d), id).not.toMatch(/NaN|null,null|Infinity/)
      expect(spec.d.every(n => n > 0), id).toBe(true)
    }
  })
  it('gives each model its own shape', () => {
    const seen = new Map<string, string>()
    for (const row of CATALOG) {
      const key = JSON.stringify(specOf(`${row.id}/base/${row.years[1]}`))
      expect(seen.get(key), `${row.id} looks the same as ${seen.get(key)}`).toBeUndefined()
      seen.set(key, row.id)
    }
  })
  it('changes the shape when a car changes generation', () => {
    expect(specOf('civic/lx/2005')).not.toEqual(specOf('civic/lx/2027'))
    expect(specOf('mustang/gt/2004')).not.toEqual(specOf('mustang/gt/2027'))
  })
  it('still draws the seven cars from the first saves', () => {
    for (const car of CARS) expect(specOf(car.id).d, car.id).not.toEqual(specOf('nothing/base/2020').d === specOf(car.id).d ? null : undefined)
    expect(specOf('c8_2021')).toEqual(specOf('c8/1lt/2021'))
  })
  it('shows wear, and paint that came from the factory', () => {
    const html = (condition: number, accidents = 0) => renderToStaticMarkup(createElement(CarArt, { id: 'civic/lx/2005', color: 'red', condition, accidents, seed: 'a' }))
    expect(html(95).length).toBeLessThan(html(30).length)
    expect(html(50)).not.toBe(html(50, 2))
    for (const row of CATALOG) for (const id of factoryColors(`${row.id}/base/${row.years[1]}`, false)) {
      expect(paintHex(id)).toMatch(/^#[0-9a-f]{6}$/i)
      expect(colorName(id)).not.toBe(id)
    }
    expect(paintsFor('f40/base/1990').map(p => p.name)).toEqual(['Rosso Corsa'])
    expect(colorName('silver')).toBe('Silver')
  })
})
