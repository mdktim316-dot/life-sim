// Original line icons on a 24 grid.
import type { ReactNode } from 'react'
const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const icons = {
  life: <Icon><path d="M4 5.5h10M4 10h16M4 14.5h12M4 19h7" /></Icon>,
  money: <Icon><path d="M4 19.5h16M5 15l4.5-5 4 3L19 6" /><circle cx="19" cy="6" r="1.3" /></Icon>,
  career: <Icon><rect x="3.5" y="8" width="17" height="11.5" rx="2" /><path d="M9 8V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2M3.5 13h17M12 12v2.5" /></Icon>,
  garage: <Icon><path d="M3.5 20V10L12 4.5 20.5 10v10M7 20v-5.5l1.4-2.7h7.2L17 14.500V20M7 15.500h10M9 18h.01M15 18h.01" /></Icon>,
  you: <Icon><circle cx="12" cy="8" r="3.7" /><path d="M4.800 20c.8-3.900 3.600-5.800 7.200-5.800s6.400 1.900 7.200 5.800" /></Icon>,
  health: <Icon><path d="M3.500 12.500h4l2-5 4 10 2.300-5h4.700" /></Icon>,
  happiness: <Icon><circle cx="12" cy="12" r="8" /><path d="M8.500 14c.8 1.400 2 2 3.500 2s2.700-.6 3.500-2M9.300 9.700h.01M14.700 9.700h.01" /></Icon>,
  smarts: <Icon><path d="M9.500 17.500h5M10.300 20.200h3.400M12 3.800a5.800 5.800 0 0 0-3.500 10.400c.7.600 1 1.300 1 2.100v1.200h5v-1.200c0-.8.300-1.500 1-2.100A5.800 5.800 0 0 0 12 3.800Z" /></Icon>,
  looks: <Icon><path d="M12 3.800c.7 4.600 2.600 6.900 7.400 8.200-4.800 1.300-6.700 3.600-7.400 8.200-.7-4.600-2.600-6.900-7.400-8.200 4.800-1.300 6.700-3.600 7.400-8.200Z" /></Icon>,
  close: <Icon><path d="M6.500 6.500l11 11M17.500 6.500l-11 11" /></Icon>,
  back: <Icon><path d="M14.500 5.500 8 12l6.500 6.500" /></Icon>,
  next: <Icon><path d="M9.500 5.500 16 12l-6.500 6.500" /></Icon>,
  dice: <Icon><rect x="4.500" y="4.500" width="15" height="15" rx="3.500" /><path d="M9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01" strokeWidth="2.600" /></Icon>,
  lock: <Icon><rect x="5.500" y="10.500" width="13" height="9" rx="2" /><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" /></Icon>,
}
