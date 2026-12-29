// One short tip, in the flow of the page so it never covers anything.
import { gotTip, switchTips } from './store'
import type { Tip } from './tips'

export const TipCard = ({ tip, inside }: { tip: Tip; inside?: boolean }) => (
  <aside className={`pointer ${inside ? 'inside' : `at-${tip.id}`}`} role="note">
    <p>{tip.text}</p>
    <div><button onClick={() => switchTips(false)}>Skip all</button><button className="got" onClick={() => gotTip(tip.id)}>Got it</button></div>
  </aside>
)
