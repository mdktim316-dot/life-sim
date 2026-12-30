import { createElement, type FunctionComponent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { newLife, type Life } from '../src/engine'
import { ACTIVITIES, AERO, LOCKS } from '../src/engine/data'
import { aeroLocked, lockOn } from '../src/engine/locks'
import { lockedActivities, lockedWith } from '../src/engine/systems/activities'
import { ActivitiesScreen } from '../src/ui/screens/ActivitiesScreen'
import { AssetsScreen, GarageScreen, HomesScreen } from '../src/ui/screens/AssetsScreen'
import { CareerScreen } from '../src/ui/screens/CareerScreen'
import { BusinessScreen, GigsScreen } from '../src/ui/screens/EarnScreens'
import { FunScreen, GiveScreen, MindScreen } from '../src/ui/screens/MindScreen'
import { EconomyScreen } from '../src/ui/screens/EconomyScreen'
import { InvestScreen, LoansScreen, NetWorthScreen } from '../src/ui/screens/MoneyScreen'
import { FundScreen } from '../src/ui/screens/FundScreen'
import { PeopleScreen, PersonPage } from '../src/ui/screens/PeopleScreen'
import { SchoolScreen } from '../src/ui/screens/SchoolScreen'
import { WorkScreen } from '../src/ui/screens/WorkScreen'
import { babySetup, grad, hired, worker } from './helpers'

const draw = (page: FunctionComponent<any>, life: Life, more = {}) => renderToStaticMarkup(createElement(page, { life, ...more })).replaceAll('&#x27;', "'")
const baby = () => newLife(babySetup(), 3)

describe('Nothing hides until you qualify', () => {
  it('says in plain words what opens each one', () => {
    for (const l of LOCKS) {
      expect(l.need ?? `Turn ${l.age}.`, l.id).toMatch(/^[A-Z].+\.$/)
      if (!l.id.startsWith('aero_')) expect(l.title && l.what, l.id).toBeTruthy()
    }
  })
  it('shows a baby every row in the menus, with a lock on what waits', () => {
    const life = baby()
    const menus: [FunctionComponent<any>, string[]][] = [
      [ActivitiesScreen, ['Shopping', 'Mind and Body', 'Fun', 'Home and city', 'Give back']],
      [AssetsScreen, ['Budget and lifestyle', 'Investments', 'Loans', 'Net worth', 'Economy', 'Goals', 'Business']],
      [CareerScreen, ['My Job', 'My Team', 'Private Equity', 'People from work', 'My Resume', 'Start a Business']],
      [PeopleScreen, ['Dating', 'Plan the wedding', 'Have a child', 'People from work']],
      [SchoolScreen, ['How hard you study', 'Popularity', 'Teams', 'Clubs', 'SAT', 'Schools after this one', 'Choose a major', 'Internships']],
    ]
    for (const [page, rows] of menus) { const html = draw(page, life); for (const r of rows) expect(html, r).toContain(`<b>${r}</b>`) }
    for (const page of [GarageScreen, HomesScreen, MindScreen, FunScreen, GiveScreen, GigsScreen, EconomyScreen, NetWorthScreen, FundScreen]) expect(draw(page, life).length).toBeGreaterThan(100)
  })
  it('opens the 529 with a child and never before', () => {
    const life = grad()
    expect(lockOn(life, 'college529')).toMatch(/child/)
    expect(draw(InvestScreen, life)).toContain('529 college plans')
    // It lives under Investments only, and Business waits at the bottom of Assets
    const assets = draw(AssetsScreen, life)
    expect(assets).not.toContain('529')
    expect(assets.indexOf('<b>Business</b>')).toBeGreaterThan(assets.indexOf('<b>Goals</b>'))
    life.people.push({ ...structuredClone(life.people[0]), id: 'kid1', role: 'child', age: 4, name: 'Sam Person', kid: { fund: 0 } } as never)
    expect(lockOn(life, 'college529')).toBeNull()
  })
  it('lists a private equity firm under Start a Business', () => {
    expect(draw(BusinessScreen, grad())).toContain('Private equity firm')
    expect(draw(FundScreen, grad())).toContain('Start a private equity firm')
  })
  it('shows what you are too young for, and drops what you have outgrown', () => {
    const life = baby()
    life.age = life.turn = 6
    const mind = lockedActivities(life, 'mind')
    expect(mind.find(x => x.a.id === 'drink')?.need).toBe('From age 21')
    expect(mind.length + 1).toBe(ACTIVITIES.list.filter(a => a.menu === 'mind').length)
    life.age = life.turn = 40
    life.edu.k12 = null
    expect(lockedActivities(life, 'fun').some(x => x.a.id === 'cartoons')).toBe(false)
    expect(lockedActivities(life, 'gig').find(x => x.a.id === 'gig_taxes')?.need).toMatch(/major/)
  })
  it('gives a reason for everything you can not do with somebody yet', () => {
    const life = baby()
    const mom = life.people.find(p => p.role === 'mother')!
    for (const { need } of lockedWith(life, mom)) expect(need).toMatch(/^(From age|When|Only)/)
    expect(draw(PersonPage, life, { id: mom.id })).toContain('Do something big for them')
  })
  it('explains a job with no raise or promotion to ask for', () => {
    const html = draw(WorkScreen, worker())
    expect(html).toContain('Retire')
    expect(html).toContain('CPA exam')
    const top = hired('retail', 7)
    expect(draw(WorkScreen, top)).toContain('Ask for a promotion')
  })
  it('shows bankruptcy and the aerospace moves with what they wait for', () => {
    expect(draw(LoansScreen, grad())).toContain('File for bankruptcy')
    const life = hired('aerospace', 0)
    const names = aeroLocked(life).map(x => x.name)
    expect(names).toContain(AERO.moves.astronaut.name)
    for (const x of aeroLocked(life)) expect(x.need).not.toContain('{')
  })
})
