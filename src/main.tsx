import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { StoreProvider } from './store'
import Survey from './Survey'

const isSurvey = window.location.pathname.replace(/\/+$/, '') === '/anketa'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSurvey ? <Survey /> : (
      <StoreProvider>
        <App />
      </StoreProvider>
    )}
  </StrictMode>,
)
