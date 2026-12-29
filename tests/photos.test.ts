import { describe, expect, it } from 'vitest'
import { PHOTOS, findPhoto, photoOf, type CarPhoto } from '../src/engine/photos'
import { factoryColors } from '../src/engine/systems/dealers'
import { photoLicense } from '../scripts/schema'

const p = (car: string, to: number | undefined, trims?: string[]): CarPhoto => ({ car, to, trims, year: 2020, paint: 'red', by: 'Someone', license: 'CC0', licenseUrl: '', page: '' })
const some = [p('camry', 2024), p('camry', 2017), p('camry', undefined), p('civic', undefined), p('civic', undefined, ['type-r'])]

describe('car photos', () => {
  it('picks the generation the car belongs to', () => {
    expect(findPhoto(some, 'camry/le/2015')?.to).toBe(2017)
    expect(findPhoto(some, 'camry/le/2017')?.to).toBe(2017)
    expect(findPhoto(some, 'camry/le/2019')?.to).toBe(2024)
    expect(findPhoto(some, 'camry/le/2027n')?.to).toBeUndefined()
    expect(findPhoto(some, 'corolla/le/2019')).toBeUndefined()
  })
  it('uses a photo of the exact trim when there is one', () => {
    expect(findPhoto(some, 'civic/type-r/2024')?.trims).toEqual(['type-r'])
    expect(findPhoto(some, 'civic/lx/2024')?.trims).toBeUndefined()
  })
  it('never shows a photo of a newer generation for an older car', () => {
    for (const x of PHOTOS) { const got = photoOf(`${x.car}/base/${x.to ?? x.year}`); if (got && x.to) expect(got.to).toBe(x.to) }
  })
  it('sells every car with a photo in the color of that photo', () => {
    for (const x of PHOTOS) if (!x.trims) expect(factoryColors(`${x.car}/base/${x.to ?? 2027}`, true)).toEqual([x.paint])
  })
  it('only takes licenses that allow edits and any use', () => {
    for (const ok of ['CC0', 'CC BY 2.0', 'CC BY-SA 4.0', 'Public domain']) expect(photoLicense.safeParse(ok).success).toBe(true)
    for (const no of ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'GFDL', 'Fair use']) expect(photoLicense.safeParse(no).success).toBe(false)
  })
})
