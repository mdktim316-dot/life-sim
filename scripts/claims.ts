// Events that say something happened to a person by name, and never make it happen.
type Row = { event: string; what: string; text: string }
const NAMED = /\{(friend|coworker|boss|bossFirst|parent|parentRole|parentName|sibling|kid|partner|found|roomie)\}|\b[Yy]our (own )?(mother|father|parents?|brother|sister|sibling|son|daughter|kids?|husband|wife|boss|friend|coworker)\b/
export function emptyClaims(events: any[], happen: any): Row[] {
  const out: Row[] = []
  const rules = happen.claims.map((c: any) => ({ ...c, re: new RegExp(c.say, 'i') }))
  for (const e of events) {
    const check = (text: string, did: string[]) => {
      // What somebody says out loud is only talk
      const told = text.replace(/"[^"]*"/g, '')
      for (const s of told.split(/(?<=[.!?]) /)) for (const r of rules) if (NAMED.test(s) && r.re.test(s) && !r.did.some((d: string) => did.includes(d))) out.push({ event: e.id, what: r.what, text: s })
    }
    const start = (e.start ?? []).map((h: any) => h.did)
    check(e.text, start)
    for (const c of e.choices ?? [e]) for (const o of c.outcomes ?? []) check(o.text, [...start, ...(o.fx?.who ?? []).map((h: any) => h.did), ...(o.fx?.losejob ? ['laidoff'] : [])])
  }
  return out.filter(r => !(r.event in happen.spoken))
}
