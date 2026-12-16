import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PaginaPago } from './components/PaginaPago.tsx'

// /pago: página solo con el QR de pago (enlace para WhatsApp). El resto del sitio es la landing.
const esPago = window.location.pathname.replace(/\/+$/, '') === '/pago'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {esPago ? <PaginaPago /> : <App />}
  </StrictMode>,
)
