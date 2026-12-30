import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './ui/theme.css'
import './ui/styles.css'
import { App } from './ui/App'
import { watchScreen } from './ui/screen'
import { Guard, LastCard } from './ui/Crash'
import { watchLook } from './ui/look'
import { boot, watchBreaks } from './ui/store'
import { watchUpdates } from './ui/update'

watchScreen()
watchLook()
createRoot(document.getElementById('root')!).render(<Guard instead={<LastCard />}><App /></Guard>)
watchBreaks()
boot()
watchUpdates()
