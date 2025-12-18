import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// ÄNDRING HÄR: Ta bort 'ReactDOM.' och kör bara 'createRoot'
createRoot(document.getElementById('root')!).render(
  // ÄNDRING HÄR: Ta bort 'React.' och kör bara 'StrictMode'
  <StrictMode>
    <App />
  </StrictMode>,
)