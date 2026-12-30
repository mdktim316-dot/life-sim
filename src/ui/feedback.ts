// A short report a tester can send to whoever they like. Nothing in here goes anywhere by itself.
import type { Life } from '../engine'
import { fullTitle } from '../engine/systems/tracks'
import { cityById } from '../engine/data'
import { firstPerson } from '../engine/voice'

/** "iPhone, iOS 26.1, Safari", from the long line every browser says about itself. */
export function deviceName(agent: string, touch = false): string {
  const at = (re: RegExp) => re.exec(agent)?.[1]?.replace(/_/g, '.')
  // An iPad calls itself a Mac, but no Mac has a touch screen
  const what = /iPhone/.test(agent) ? 'iPhone' : /iPad/.test(agent) || (/Macintosh/.test(agent) && touch) ? 'iPad' : /Android/.test(agent) ? at(/Android [\d.]+; ([^;)]+?)(?: Build[^;)]*)?[;)]/) ?? 'Android phone' : /Macintosh/.test(agent) ? 'Mac' : /Windows/.test(agent) ? 'Windows' : /CrOS/.test(agent) ? 'Chromebook' : /Linux/.test(agent) ? 'Linux' : 'Something else'
  // Newer iPhones still say iOS 18 here. The Safari version next to it is the true one
  const old = at(/OS ([\d_]+) like Mac/)
  const safari = at(/Version\/([\d.]+)/)
  const ios = old && safari && Number.parseInt(safari) > Number.parseInt(old) ? safari : old
  const os = ios ? `iOS ${ios}` : /Android/.test(agent) ? `Android ${at(/Android ([\d.]+)/) ?? ''}`.trim() : null
  const browser = /EdgA?\/|EdgiOS/.test(agent) ? 'Edge' : /CriOS|Chrome\//.test(agent) && !/OPR\/|SamsungBrowser/.test(agent) ? 'Chrome' : /FxiOS|Firefox\//.test(agent) ? 'Firefox' : /SamsungBrowser/.test(agent) ? 'Samsung Internet' : /OPR\//.test(agent) ? 'Opera' : /Safari\//.test(agent) ? 'Safari' : null
  return [what, os, browser].filter(Boolean).join(', ')
}
const jobOf = (life: Life) => {
  const { job, retired } = life.career
  if (job) return `${fullTitle(life)} at ${job.employer}`
  return life.edu.k12 ? life.edu.k12.name : life.edu.current ? `Student at ${life.edu.current.schoolName}` : life.dead ? life.dead.topTitle : retired ? 'Retired' : life.age < 18 ? 'No job yet' : 'Out of work'
}
const flat = (s: string) => firstPerson(s).replace(/\s+/g, ' ').trim()
export interface Where { version: string; device: string; screen: string; installed: boolean }
/** The whole report as plain text, the way it is shown before anything is shared. */
export function report(note: string, life: Life | null, w: Where): string {
  const said = note.trim()
  return [
    'Odometer feedback', '', said || '(no note)', '',
    `Version: ${w.version}`, `Device: ${w.device}, ${w.screen}${w.installed ? ', on the home screen' : ''}`,
    ...(life ? [
      `Age: ${life.dead ? `${life.age}, this life is over` : life.age}`, `Job: ${jobOf(life)}, ${cityById(life.city).name}`, '',
      'Last things that happened:', ...life.log.slice(-10).map(e => `${e.age}: ${e.title ? `${flat(e.title).replace(/\.$/, '')}. ` : ''}${flat(e.text)}`), '',
      'Last choices:', ...(life.picks.length ? life.picks.map(p => `${p.age}: ${flat(p.title).replace(/\.$/, '')}. I picked "${flat(p.choice)}"`) : ['None yet']),
    ] : ['No life open']),
  ].join('\n')
}
