import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PaginaCompartir } from './components/PaginaCompartir.tsx'
import { PaginaGestion } from './components/PaginaGestion.tsx'
import { PaginaPago } from './components/PaginaPago.tsx'

// /pago: página solo con el QR de pago (enlace para WhatsApp). El resto del sitio es la landing.
const ruta = window.location.pathname.replace(/\/+$/, '')
const esPago = ruta === '/pago'
// /compartir: afiche con QR para tomar captura y publicar en redes.
const esCompartir = ruta === '/compartir'
// /gestion: herramientas del negocio; la clave se comprueba en el Apps Script.
const esGestion = ruta === '/gestion'
// /pago abre el PDF del banco con todos los datos (QR, nombre y llave). La página con valor y
// botón de comprobante sigue disponible en /pago?vista=pagina&total=38000&n=12.
if (esPago && new URLSearchParams(window.location.search).get('vista') !== 'pagina') {
  window.location.replace('/qr-breb.pdf')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {esPago ? <PaginaPago /> : esCompartir ? <PaginaCompartir /> : esGestion ? <PaginaGestion /> : <App />}
  </StrictMode>,
)
