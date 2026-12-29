/** What a player has already read, oldest first. Kept across lives so the next one can lead with something new. */
const KEEP = 1200
export const addSeen = (seen: string[], now: string[]) => { const fresh = new Set(now); return [...seen.filter(id => !fresh.has(id)), ...now].slice(-KEEP) }
