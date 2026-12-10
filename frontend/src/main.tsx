import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices du Style guide, servies localement (pas d'appel à Google Fonts : RGPD)
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
