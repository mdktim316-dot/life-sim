// Dark, light, or whatever the phone is set to. It belongs to the device, not to a life. index.html picks it before the first paint.
export type Look = 'phone' | 'dark' | 'light'
export const LOOKS: { id: Look; label: string; detail: string }[] = [
  { id: 'phone', label: 'Match my phone', detail: 'Changes when your phone does.' },
  { id: 'dark', label: 'Dark', detail: 'Navy and gold, all the time.' },
  { id: 'light', label: 'Light', detail: 'Warm white and navy, all the time.' },
]
const KEY = 'odometer-look'
const BAR = { dark: '#0d1526', light: '#f7f4ec' }
const sun = () => matchMedia('(prefers-color-scheme: light)')
export function look(): Look {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : 'phone' } catch { return 'phone' }
}
function paint(v: Look) {
  const now = v === 'phone' ? (sun().matches ? 'light' : 'dark') : v
  document.documentElement.dataset.look = now
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.setAttribute('content', BAR[now])
}
export function setLook(v: Look) {
  try { if (v === 'phone') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v) } catch { /* Private browsing. It lasts until you close the page. */ }
  paint(v)
}
export function watchLook() {
  paint(look())
  sun().addEventListener('change', () => paint(look()))
}
