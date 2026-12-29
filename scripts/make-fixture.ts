// Writes a mid-life save for the current SAVE_VERSION into tests/fixtures. Refuses to touch one that exists.
import { existsSync, writeFileSync } from 'node:fs'
import { SAVE_VERSION, newLife, step } from '../src/engine'
import { pack } from '../src/save/format'
import { babySetup, nextAction } from '../tests/helpers'

const file = `tests/fixtures/save-v${SAVE_VERSION}.json`
if (existsSync(file)) throw new Error(`${file} already exists. Old fixtures are never rewritten.`)
let life = newLife(babySetup(), 2024)
while (life.age < 45 && !life.dead) life = step(life, nextAction(life)).state
writeFileSync(file, pack(life))
console.log(`Wrote ${file}: ${life.first} ${life.last}, ${life.age}`)
