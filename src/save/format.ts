// What a save looks like on disk, and how old ones are brought up to date.
import { SAVE_VERSION, type Life, type Snapshot, type Summary } from '../engine'
import { clean } from '../engine/advance'

export interface SaveFile { app: 'life-sim'; version: number; life: Life }
export interface PastLife { id: string; name: string; age: number; score: number; netWorth: number; title: string; summary: Summary; snapshots: Snapshot[]; life: Life }

/**
 * One function per version bump. migrations[1] turns a version 1 save into version 2, and so on.
 * Never edit or remove an old one. Add the next, raise SAVE_VERSION in src/engine/create.ts,
 * and keep the fixture in tests/fixtures so old saves stay covered.
 */
export const migrations: Record<number, (life: any) => any> = {}

export function upgrade(life: any): Life {
  let version = Number(life?.saveVersion)
  if (!Number.isInteger(version) || version < 1) throw new Error('This file is not a saved life.')
  if (version > SAVE_VERSION) throw new Error('This save comes from a newer version of the game. Reload the app and try again.')
  while (version < SAVE_VERSION) {
    life = migrations[version](life)
    life.saveVersion = ++version
  }
  if (typeof life.first !== 'string' || typeof life.age !== 'number' || !life.stats || !life.money || !life.career || !life.edu || !life.world || !life.memory ||
    ![life.pending, life.log, life.snapshots, life.garage, life.people, life.history, life.pastCars].every(Array.isArray)) throw new Error('This file is missing parts of the life it should hold.')
  clean(life)
  return life
}

export const pack = (life: Life): string => JSON.stringify({ app: 'life-sim', version: SAVE_VERSION, life } satisfies SaveFile)

export function unpack(text: string): Life {
  let file: any
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error('This file is not a saved life.')
  }
  if (file?.app !== 'life-sim') throw new Error('This file is not a saved life.')
  return upgrade(file.life)
}

export function toPast(life: Life): PastLife {
  const s = life.dead!
  return { id: life.id, name: `${life.first} ${life.last}`, age: s.age, score: s.score, netWorth: s.finalNet, title: s.topTitle, summary: s, snapshots: life.snapshots, life }
}
