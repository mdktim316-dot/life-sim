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
  actions: <Icon><path d="M12 5v14M5 12h14" strokeWidth="2.6" /></Icon>,
  assets: <Icon><path d="M3.5 20V10L12 4.500 20.500 10v10M7 20v-5.500l1.400-2.700h7.200L17 14.500V20M7 15.500h10M9 18h.01M15 18h.01" /></Icon>,
  people: <Icon><circle cx="9" cy="8.500" r="3.200" /><path d="M3 19c.6-3.300 2.900-5 6-5s5.400 1.700 6 5M15.500 5.700a3 3 0 0 1 0 5.700M17.500 14.300c2 .6 3.200 2.200 3.500 4.700" /></Icon>,
  school: <Icon><path d="M2.500 9.500 12 5l9.500 4.500L12 14ZM6.500 11.500V16c1.500 1.400 3.300 2 5.500 2s4-.6 5.500-2v-4.500M21.500 9.500V15" /></Icon>,
  shopping: <Icon><path d="M4 9.500 5.500 5h13L20 9.500M4 9.500V20h16V9.500M4 9.500c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M9.500 20v-5h5v5" /></Icon>,
  mind: <Icon><path d="M12 20c-5-3.300-8-6.300-8-10a4.300 4.300 0 0 1 8-2.200A4.300 4.300 0 0 1 20 10c0 3.700-3 6.700-8 10Z" /></Icon>,
  give: <Icon><path d="M4 13.500h3.500l3 1.500h3a1.500 1.500 0 0 1 0 3H10M13.500 17l5-2a1.600 1.600 0 0 1 1.200 3L13 21l-5.500-1.500H4M14 3.500l1.600 3.200 3.400.4-2.500 2.400.7 3.500-3.200-1.700-3.200 1.700.7-3.500L9 7.100l3.400-.4Z" /></Icon>,
  home: <Icon><path d="M4 20v-9.500L12 4l8 6.500V20ZM10 20v-6h4v6" /></Icon>,
  car: <Icon><path d="M3.500 17v-4l2-1 2-4.500h9l2 4.500 2 1v4ZM5.500 12h13M6 17v1.800M18 17v1.800M7 14.600h.01M17 14.600h.01" /></Icon>,
  sell: <Icon><path d="M4 4h7.500L20 12.500 12.500 20 4 11.500ZM8 8h.01" /></Icon>,
  check: <Icon><path d="M5 12.500 10 17.500 19.500 7" strokeWidth="2.400" /></Icon>,
  miss: <Icon><path d="M7 7l10 10M17 7 7 17" strokeWidth="2.200" /></Icon>,
  near: <Icon><path d="M5 12h14" strokeWidth="2.400" /></Icon>,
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
