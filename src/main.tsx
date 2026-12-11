import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registrarReceptor } from './notificaciones'

registrarReceptor() // para recibir los recordatorios aunque la app esté cerrada

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
