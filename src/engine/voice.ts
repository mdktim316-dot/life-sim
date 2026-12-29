// The engine writes to "you". The life log is yours, so it reads as "I". Anything inside quotation marks is somebody talking and stays as it is.
const words = (s: string) => new Set(s.split(' '))
/** "you" after one of these is always the object. */
const PREP = words('to with at from of about on behind around near by under over into toward towards against between beside past off for without through above below onto upon beneath across among including')
/** "you" after one of these is the object unless a verb follows it. */
const EITHER = words('like than before after until since except but as when')
/** Verbs that take "you" as their object: told you, cost you, let you. */
const TAKES = words(`read sat told tell tells telling gave give gives giving asked ask asks asking let lets letting made make makes making left leave leaves leaving cost costs costing handed hand hands handing hired hire hires hiring offered offer offers offering taught teach teaches teaching showed show shows showing sent send sends sending paid pay pays paying helped help helps helping kept keep keeps keeping put puts putting took take takes taking owed owe owes owing bought buy buys buying lent lend lends called call calls calling thanked thank thanks thanking wanted want wants wanting needed need needs needing liked likes loved love loves missed miss misses watched watch watches watching caught catch catches promised promise promises warned warn warns warning reminded remind reminds followed follow follows beat beats passed pulled pull pulls pushed push pushes drove drive drives driving picked pick picks invited invite invites introduced introduce emailed texted walked walk walks fired fire fires trusted trust trusts hugged hug met meet meets forgave forgive hurt hurts worried worries moved brought bring brings bringing charged charge charges saved save saves spared spare won sold sell sells scared scares surprised surprises changed changes treated treat treats named promoted dismissed got gets get getting hit hits joined join joins held hold holds recognized recommended recommend recommends saw see sees seeing heard hear hears found find finds carried carry carries stopped stop stops raised raise raises covered cover covers assigned blamed blame blames believed believe believes approved chose choose chooses congratulated congratulate cornered covering credited defended excused escorted expected expect expects forced forgot grabbed greeted guided haunted ignored interviewed interrupted judged knocked landed licensed listed loaned mailed mentioned nominated noticed ordered overheard passing praised pressed punished questioned quizzed quoted rejected remembered remember remembers replaced rescued respected rode ruined rushed screened shook shipped shouldered sized slipped sponsored spotted startled steered stood struck studied sued suited supported tagged taped thrown threw tipped tired tossed towed tracked trained trapped tried trying turned underpaid understood undid upset used visited voted waved welcomed wished woke worked worries wrote wrote writes write reach reached reaches dropped drop drops drew wore wear wears works work suits follows fits fit earned earn earns buys earns wins win teaches feeds fed feed bothered bother bothers steadied steady calm calmed calms frees freed free owes swore serve served serves deny denied denies seated seats seat gave sets set bumped bump bumps nudged pointed walked pushed`)
/** After these, "you" starts a new clause even though a verb came first. */
const SAYS = words('said says knew know knows thought think thinks hoped hope hopes realized decided meant means admitted swore figured guessed learned wish wishes assumed feared felt')
const AUX = words("are were have had do did will would can could should might must may am was don't didn't won't wouldn't can't couldn't shouldn't haven't hadn't aren't weren't never always already still finally almost nearly just also ever even only both all barely hardly probably")
const VERBISH = /(ed|n't)$/
const PLACE = '\u0001'
const THEM = '\u0002'

const cased = (src: string, to: string) => (to === 'I' || to.startsWith("I'") ? to : src[0] === 'Y' ? to[0].toUpperCase() + to.slice(1) : to)

function plain(text: string): string {
  // You and Mia -> Mia and I. With a verb in front it is "Mia and me".
  let s = text.replace(/(^|[\w']+[,;:]? |[.!?] )(You|you) and (your [a-z-]+|[A-Z][\w'-]*(?: [A-Z][\w'-]*)?|half [a-z ]+?(?= [a-z]+ed)|everyone|they|he|she)\b/g, (_, before: string, you: string, other: string) => {
    const prev = before.trim().toLowerCase().replace(/[^a-z']/g, '')
    const object = you === 'you' && (PREP.has(prev) || TAKES.has(prev))
    const name = you === 'You' && other.startsWith('your ') ? `Your${other.slice(4)}` : you === 'You' ? other[0].toUpperCase() + other.slice(1) : other
    return `${before}${name} and ${object ? 'me' : PLACE}`
  })
  s = s.replace(/\b(You|you) (all|both)\b/g, (_, y: string, w: string, at: number, all: string) => { const p = all.slice(0, at).match(/([\w']+) $/)?.[1].toLowerCase() ?? ''; return `${y === 'You' ? 'We' : PREP.has(p) || TAKES.has(p) ? 'us' : 'we'} ${w}` })
  // "Thank you" is a thing people say, and "neither of you" counts the person telling it
  s = s.replace(/\b([Tt]hank)([ -])you\b/g, `$1$2${THEM}`)
  s = s.replace(/\b(neither|either|both|each|none|all|one|two|three|four|five|six|seven|eight|nine|ten) of you\b/gi, '$1 of us')
  // Questions and tags: were you -> was I
  s = s.replace(/\b([Ww]ere|[Aa]re) you\b(?! (?:the|a|an)\b)/g, (_, v: string) => `${v.toLowerCase() === 'were' ? (v[0] === 'W' ? 'Was' : 'was') : v[0] === 'A' ? 'Am' : 'am'} ${PLACE}`)
  s = s.replace(/\b(you're|you've|you'd|you'll)\b/gi, m => `${PLACE}${m.slice(3) === "'re" ? "'m" : m.slice(3)}`)
  s = s.replace(/\b(yourself|yours|your)\b/gi, m => cased(m, { yourself: 'myself', yours: 'mine', your: 'my' }[m.toLowerCase()]!))
  s = s.replace(/\byou\b/gi, (m, at: number, all: string) => {
    if (m === 'You') return PLACE
    const before = all.slice(0, at).match(/([\w']+)([^\w']*)$/)
    const prev = before && /^\s*$/.test(before[2]) ? before[1].toLowerCase() : ''
    const after = all.slice(at + 3)
    const next = after.match(/^ ([\w']+)/)?.[1]?.toLowerCase() ?? ''
    if (/^(did|do|does|have|had|can|could|would|should|will)$/.test(prev) && !next) return PLACE
    if (PREP.has(prev)) return 'me'
    if (!next && prev) return 'me'
    if (EITHER.has(prev)) return PLACE
    if (SAYS.has(prev)) return PLACE
    if (TAKES.has(prev)) return AUX.has(next) && !['both', 'all', 'just', 'only', 'even'].includes(next) && !/^(had|got|made|let|left|gave)$/.test(prev) ? PLACE : 'me'
    if (/ed$/.test(prev) && !VERBISH.test(next) && !AUX.has(next)) return 'me'
    return PLACE
  })
  return s
    .replace(new RegExp(`${PLACE} are\\b`, 'g'), `${PLACE} am`).replace(new RegExp(`${PLACE} aren't\\b`, 'g'), `${PLACE} am not`)
    .replace(new RegExp(`(\\band )?${PLACE} (weren't|were)\\b`, 'g'), (_, and: string | undefined, v: string, at: number, all: string) => {
      const pair = and && /[A-Za-z] $/.test(all.slice(0, at)) && /(^|[.!?] )(My [a-z-]+|[A-Z][\w'-]*(?: [A-Z][\w'-]*)?) $/.test(all.slice(0, at))
      return `${and ?? ''}${PLACE} ${pair ? v : v === 'were' ? 'was' : "wasn't"}`
    })
    .replaceAll(PLACE, 'I').replaceAll(THEM, 'you')
}
/** "You got a raise." becomes "I got a raise." */
export const firstPerson = (text: string) => text.split(/("[^"]*"|“[^”]*”)/).map((part, i) => (i % 2 ? part : plain(part))).join('')

const LONG = 104
/** The line you read, and whatever is left for a tap. Whole sentences only. */
export function headline(text: string, room = LONG): [string, string] {
  const parts = text.match(/(?:[^.!?]|[.!?](?!["”]?(?:\s|$)))+[.!?]*["”]?\s*/g)?.reduce<string[]>((out, s) => {
    // "St. Vincent", "Dr. Cole" and "$3.5 M." are not the end of a sentence
    if (out.length && /\b(St|Dr|Mr|Mrs|Ms|Jr|Sr|vs|No|Inc|Co|Ave)\.\s*$/.test(out[out.length - 1])) out[out.length - 1] += s
    else out.push(s)
    return out
  }, []) ?? [text]
  let line = parts[0]
  let i = 1
  while (i < parts.length && line.length + parts[i].length <= room) line += parts[i++]
  return [line.trim(), parts.slice(i).join('').trim()]
}
