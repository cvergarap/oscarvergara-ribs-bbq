import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PaginaPago } from './components/PaginaPago.tsx'

// /pago: página solo con el QR de pago (enlace para WhatsApp). El resto del sitio es la landing.
const esPago = window.location.pathname.replace(/\/+$/, '') === '/pago'
// /pago abre el PDF del banco con todos los datos (QR, nombre y llave). La página con valor y
// botón de comprobante sigue disponible en /pago?vista=pagina&total=38000&n=12.
if (esPago && new URLSearchParams(window.location.search).get('vista') !== 'pagina') {
  window.location.replace('/qr-breb.pdf')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {esPago ? <PaginaPago /> : <App />}
  </StrictMode>,
)
