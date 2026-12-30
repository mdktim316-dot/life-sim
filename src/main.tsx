import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './ui/styles.css'
import { App } from './ui/App'
import { watchScreen } from './ui/screen'
import { boot } from './ui/store'
import { watchUpdates } from './ui/update'

watchScreen()
createRoot(document.getElementById('root')!).render(<App />)
boot()
watchUpdates()
