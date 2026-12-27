import '@fontsource-variable/schibsted-grotesk'
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/theme.css'
import './hooks/useInstallPrompt' // start listening for the install prompt straight away
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

// HashRouter (URLs like /#/tasks) means refreshing any page works on Railway's
// static hosting without extra server config
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </HashRouter>
  </StrictMode>,
)
