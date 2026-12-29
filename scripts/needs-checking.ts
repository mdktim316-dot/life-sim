// Rebuilds NEEDS_CHECKING.md from the `check` notes in the data files. Run: npm run check:list
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, checkAll } from './load'
const { notes } = checkAll()
const files = [...new Set(notes.map(n => n.file))].sort()
const cell = (s: string) => s.replace(/\|/g, '/')
const out = [
  '# Numbers that need checking', '',
  'Built from the `check` notes in `src/data` by `npm run check:list`. Fix a number in its data file, delete its `check` line, and run that again.', '',
  'A source of `tuning` means the number is ours, picked for balance, and is not a claim about the real world.', '',
  ...files.flatMap(file => [`## ${file}`, '', '| Where | What to check | Source |', '| --- | --- | --- |', ...notes.filter(n => n.file === file).map(n => `| ${n.path || 'whole file'} | ${cell(n.check)} | ${n.source === 'tuning' ? 'tuning' : `[link](${n.source})`} |`), '']),
]
writeFileSync(join(ROOT, 'NEEDS_CHECKING.md'), out.join('\n'))
console.log(`NEEDS_CHECKING.md: ${notes.length} notes`)
