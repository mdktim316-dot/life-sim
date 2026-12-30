import { useRef, useState } from 'react'
import type { Life, Stats } from '../../engine'
import { FAMILY, cityById } from '../../engine/data'
import { pack, packAll, packRaw, whoIs } from '../../save/format'
import { Bar, Page, Row, Section, Sure } from '../parts'
import { GENDER, plural } from '../format'
import { PLATES } from '../../engine/plates'
import { ChallengeCard, platesFrom } from '../Plates'
import { FamilyLine, Will } from '../Family'
import { AthleticMeter } from './TeamScreen'
import { abandon, allSaves, go, importLife, open, toast, useGame, visit } from '../store'

const MAIN: [keyof Stats, string, string][] = [['happiness', 'Happiness', 'People, money worries, work and small joys'], ['health', 'Health', 'Food, sleep, stress and luck'], ['smarts', 'Smarts', 'School, study and curiosity'], ['looks', 'Looks', 'Genes, sleep and the gym']]
const MORE: [keyof Stats, string, string][] = [['discipline', 'Discipline', 'Studying, saving and showing up'], ['reputation', 'Reputation', 'What people say when you leave the room'], ['stress', 'Stress', 'Lower is better. Years above 70 wear you down']]

export function ProfileScreen({ life }: { life: Life }) {
  const { storage, past } = useGame()
  const [ask, setAsk] = useState(false)
  const rows = (list: typeof MAIN) => list.map(([k, label, hint]) => <div className="meter stat" key={k}><span>{label}<small>{hint}</small></span><Bar value={life.stats[k]} tone={(k === 'stress' ? life.stats[k] > 70 : life.stats[k] < 30) ? 'low' : 'own'} /><b>{Math.round(life.stats[k])}</b></div>)
  return (
    <Page title={`${life.first} ${life.last}, ${life.age}`} aside={cityById(life.city).name}>
      <ChallengeCard life={life} />
      <Will life={life} />
      <Section title="Stats">{rows(MAIN)}</Section>
      <Section title="Character">{rows(MORE)}{life.age >= 5 && <AthleticMeter life={life} />}</Section>
      <Section title="Where you come from">
        <Row label={life.setup.from ? 'Home' : 'Born in'} value={cityById(life.setup.city).name} />
        <Row label="Family wealth" note={FAMILY.levels[life.wealth].detail} value={FAMILY.levels[life.wealth].name} />
        {life.pronoun !== 'they' && <Row label="Gender" value={GENDER[life.pronoun]} />}
      </Section>
      <FamilyLine life={life} />
      <Section title="Plates" aside={`${platesFrom(past).size} of ${PLATES.length}`}>
        <p className="note">What your lives have earned so far. This one counts once it is over.</p>
        <button className="ghost gapup" onClick={() => open('plates')}>See what each one takes</button>
      </Section>
      <Section title="This save">
        <p className="note">{storage ? 'Saved on this device after every tap. Export a copy if you want a backup, or to move it between your phone and your laptop.' : 'This browser is blocking storage, so nothing is being saved. Export a copy before you close the page.'}</p>
        <div className="chips"><button onClick={() => exportLife(life)}>Export this life</button><button onClick={() => visit('settings')}>Settings and import</button></div>
        <div className="exits"><button className="ghost" onClick={() => go('title')}>Main menu</button><button className="link danger" onClick={() => setAsk(true)}>Abandon this life</button></div>
      </Section>
      {ask && <Sure title="Abandon this life?" yes="Abandon it" text={`${life.first} never gets an ending, a summary or a score. This can't be undone.`} onYes={abandon} onClose={() => setAsk(false)} />}
    </Page>
  )
}
export function exportLife(life: Life) {
  hand(`${life.first}-${life.last}-age-${life.age}.json`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-'), pack(life))
}
/** A life that will not open, as it was found. */
export const exportRaw = (raw: unknown) => hand(`damaged-${whoIs(raw)}.json`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-'), packRaw(raw))
export const exportBad = (list: unknown[]) => hand('damaged-past-lives.json', packAll(null, [], list))
/** Every life on this device, in one file that Import can read. */
export const exportSaves = () => hand('odometer-saves.json', allSaves())
function hand(name: string, text: string) {
  const file = new File([text], name, { type: 'application/json' })
  // Phones get the share sheet, so the file can go to Files, mail or anywhere else
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') download(file) })
  } else download(file)
}
function download(file: File) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  toast(`Saved ${plural(1, 'file')}: ${file.name}`)
}
export function ImportButton({ label = 'Import a life' }: { label?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const { life } = useGame()
  const [text, setText] = useState<string | null>(null)
  return (
    <>
      <button className="ghost" onClick={() => input.current!.click()}>{label}</button>
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label={label} onChange={async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const content = await file.text()
        if (life && !life.dead) setText(content)
        else importLife(content)
      }} />
      {text && <Sure title="Replace the current life?" yes="Replace" text={`${life?.first} ${life?.last}, ${life?.age}, will be gone unless you exported it.`} onYes={() => importLife(text)} onClose={() => setText(null)} />}
    </>
  )
}
