// Runs before every build. A bad number or a missing source stops the build here, not on your phone.
import { checkAll } from './load'
const { errors, notes, counts } = checkAll()
if (errors.length) {
  console.error(`Data check failed with ${errors.length} problem${errors.length === 1 ? '' : 's'}:\n${errors.map(e => `  ${e}`).join('\n')}`)
  process.exit(1)
}
console.log(`Data check passed: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}. ${notes.length} notes in NEEDS_CHECKING.md.`)
