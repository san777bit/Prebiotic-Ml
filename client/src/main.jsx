import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/golos-text'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource-variable/doto'
import { App } from './App.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { I18nProvider } from './lib/i18n.jsx'
import { ThemeProvider } from './lib/theme.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <I18nProvider>
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </I18nProvider>,
)
