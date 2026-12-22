import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { IS_NATIVE } from './lib/client.js'

if (IS_NATIVE) document.documentElement.dataset.native = 'true'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
