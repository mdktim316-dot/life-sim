import { useState } from 'react'
import type { Life } from '../engine'
import { Details, Sheet } from './parts'
import { deviceName, report } from './feedback'
import { VERSION } from './update'
import { toast } from './store'

/** What somebody was typing is still there if they close the card to go and look at something. */
let draft = ''
const here = () => ({
  version: VERSION, device: deviceName(navigator.userAgent, navigator.maxTouchPoints > 1), screen: `${innerWidth} by ${innerHeight}`,
  installed: matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
})
/** A note and what the game knows about the moment. The player sees all of it and picks who gets it. */
export function Feedback({ life, onClose }: { life: Life | null; onClose: () => void }) {
  const [note, setNote] = useState(draft)
  const [stuck, setStuck] = useState(false)
  const text = report(note, life, here())
  const canShare = typeof navigator.share === 'function'
  const done = (said: string) => { draft = ''; toast(said); onClose() }
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); done('Copied. Paste it in a text or an email.') } catch { setStuck(true) }
  }
  const share = async () => {
    try { await navigator.share({ text }); done('Thanks. That helps.') } catch (e) { if ((e as Error).name !== 'AbortError') await copy() }
  }
  const empty = !note.trim()
  return (
    <Sheet title="Send feedback" onClose={onClose} foot={(
      <>
        {canShare && <button className="go" disabled={empty} onClick={share}>Share</button>}
        <button className={canShare ? 'ghost' : 'go'} disabled={empty} onClick={copy}>Copy</button>
      </>
    )}>
      <label className="field"><span>What happened, or what should be different?</span>
        <textarea rows={4} maxLength={2000} value={note} placeholder="The second promotion card looked wrong" onChange={e => { setNote(e.target.value); draft = e.target.value }} />
      </label>
      <p className="note">{canShare ? 'Share opens your phone’s own menu, so you pick who gets it. ' : 'Copy it, then paste it wherever you talk to whoever gave you the game. '}Nothing is sent by itself.</p>
      {stuck ? <><p className="warn soft">This browser would not let the game copy. Press and hold the words below to copy them.</p><pre className="report">{text}</pre></> : <Details label="Everything it will say"><pre className="report">{text}</pre></Details>}
    </Sheet>
  )
}
