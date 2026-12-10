import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@uifusion/kit/stageshow.css'
import '@uifusion/kit/uifusion-bridge.css'
import './styles.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
