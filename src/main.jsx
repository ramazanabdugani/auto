import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/onest'
import App from './App'
import { Store } from './context/Store'
import { PreferencesProvider } from './context/Preferences'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <PreferencesProvider>
        <Store>
          <App />
        </Store>
      </PreferencesProvider>
    </HashRouter>
  </StrictMode>,
)
