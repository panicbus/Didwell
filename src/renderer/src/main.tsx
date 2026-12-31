import '@fontsource/lato/400.css'
import '@fontsource/lato/700.css'
import '@fontsource-variable/quicksand'
import './tokens.css'
import './base.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { Quick } from './Quick.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>{location.hash === '#quick' ? <Quick /> : <App />}</StrictMode>
)
