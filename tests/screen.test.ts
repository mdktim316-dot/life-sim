import { describe, expect, it } from 'vitest'
import { layoutOf, type Reading } from '../src/ui/screen'

const phone: Reading = { width: 390, height: 844, seen: 844, top: 0, zoom: 1, small: 0, touch: true, mouse: false, typing: false, installed: false }
const laptop: Reading = { width: 1440, height: 820, seen: 820, top: 0, zoom: 1, small: 820, touch: false, mouse: true, typing: false, installed: false }

describe('the size of the screen', () => {
  it('ends the game above a toolbar that covers the page', () => {
    expect(layoutOf({ ...phone, seen: 754 }).height).toBe(754)
    // Some browsers only say so in 100svh
    expect(layoutOf({ ...phone, small: 740 }).height).toBe(740)
  })
  it('uses the whole screen when it was opened from the home screen', () => {
    expect(layoutOf({ ...phone, small: 740, installed: true }).height).toBe(844)
  })
  it('fits above the keyboard and follows the part you can see', () => {
    const x = layoutOf({ ...phone, seen: 480, top: 120, typing: true })
    expect([x.height, x.top, x.side]).toEqual([480, 120, false])
    expect(layoutOf({ ...phone, seen: 844, top: 24 }).top).toBe(0)
  })
  it('does not shrink the game when you pinch to zoom in', () => {
    const before = layoutOf(phone)
    expect(layoutOf({ ...phone, seen: 400, zoom: 2 }, before).height).toBe(844)
  })
  it('knows a phone, a phone on its side and a laptop apart', () => {
    expect(layoutOf(phone)).toMatchObject({ wide: false, side: false, mouse: false })
    expect(layoutOf({ ...phone, width: 844, height: 390, seen: 340 })).toMatchObject({ wide: false, side: true })
    expect(layoutOf({ ...phone, width: 932, height: 430, seen: 380 })).toMatchObject({ wide: false, side: true })
    expect(layoutOf(laptop)).toMatchObject({ wide: true, side: false, mouse: true, height: 820 })
    expect(layoutOf({ ...laptop, width: 600 })).toMatchObject({ wide: false, side: false, mouse: true })
  })
  it('works in a browser that reports nothing extra', () => {
    expect(layoutOf({ width: 390, height: 700, touch: true, mouse: false, typing: false, installed: false }).height).toBe(700)
  })
})
