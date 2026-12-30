// The screen a player sees in place of a blank one.
import { Component, useState, type ReactNode } from 'react'
import { Feedback } from './Feedback'
import { Sheet } from './parts'
import type { Crash } from './broken'
import { exportSaves } from './screens/ProfileScreen'
import { saved, toMain, toTitle, useGame } from './store'
import { refresh } from './update'

/** Catches anything under it that breaks while it is being drawn. */
export class Guard extends Component<{ children: ReactNode; instead?: ReactNode; onBreak?: (e: unknown) => void }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  componentDidCatch(e: unknown) { this.props.onBreak?.(e) }
  render() { return this.state.broken ? this.props.instead ?? null : this.props.children }
}
const restart = () => saved().then(() => location.reload())
/** First the way back to the main screen. If that breaks too, the title screen and a copy of every save. */
export function CrashCard({ crash }: { crash: Crash }) {
  const { life, viewing, route, storage } = useGame()
  const [tell, setTell] = useState(false)
  const back = !!life && !crash.again
  if (tell) return <Feedback life={route === 'past' && viewing ? viewing.life : life} crash={crash} onClose={() => setTell(false)} />
  const safe = !storage ? 'This browser is not keeping saves. Export a copy before you reload.' : life ? 'Your life is saved.' : 'Your saves are safe.'
  return (
    <Sheet strip="red" title="Something broke." foot={(
      <div className="ways">
        {back ? <button className="go" onClick={toMain}>Back to my life</button> : route !== 'title' && <button className="go" onClick={toTitle}>Title screen</button>}
        {(!back || !storage || route === 'title') && <button className="ghost" onClick={exportSaves}>Export my saves</button>}
        <button className="ghost" onClick={() => setTell(true)}>Send feedback</button>
        <button className="ghost" onClick={crash.again ? restart : refresh}>Reload</button>
      </div>
    )}>
      <p>{safe}{crash.again && storage ? ' The main screen broke too, so keep a copy to be sure.' : ''}</p>
    </Sheet>
  )
}
/** If even that card breaks. It leans on as little as it can. */
export const LastCard = () => (
  <div className="app"><div className="lastcard"><h1>Something broke.</h1><p>Your life is saved.</p>
    <button className="go" onClick={() => location.reload()}>Reload</button><button className="ghost" onClick={exportSaves}>Export my saves</button>
  </div></div>
)
