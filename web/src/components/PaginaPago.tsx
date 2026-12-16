import { useCallback, useEffect, useState } from 'react'
import { formatoPesos } from '../lib/formato'
import { obtenerEstado } from '../lib/fuenteDatos'
import type { Estado } from '../lib/tipos'
import { enlacesWhatsApp } from '../lib/whatsapp'
import { ImagenQr } from './PagoQr'

function entero(v: string | null): number | null {
  const n = parseInt(v ?? '', 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Página /pago: solo el QR de pago, para mandar el enlace por WhatsApp.
 * Admite ?total=38000&n=12 (valor a pagar y N.º de pedido), ambos opcionales.
 */
export function PaginaPago() {
  const params = new URLSearchParams(window.location.search)
  const total = entero(params.get('total'))
  const numero = entero(params.get('n'))
  const [estado, setEstado] = useState<Estado | null>(null)
  const [fallo, setFallo] = useState(false)
  const [sinQr, setSinQr] = useState(false)

  useEffect(() => {
    document.title = 'Pago | RIBS BBQ'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const cargar = useCallback(async () => {
    setFallo(false)
    try {
      setEstado(await obtenerEstado())
    } catch {
      setFallo(true)
    }
  }, [])
  useEffect(() => {
    cargar()
  }, [cargar])

  const mensaje = `Hola RIBS BBQ, ya pagué${numero ? ` el pedido #${numero}` : ''}${
    total ? ` (${formatoPesos(total)})` : ''
  }. Te envío el comprobante.`

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center px-4 py-8 text-center">
      <img src="/logo-ribs-bbq-recorte.jpg" alt="RIBS BBQ" className="h-16 w-auto" width={309} height={240} />
      <div className="mt-6 w-full rounded-3xl bg-arena p-6 text-fondo shadow-2xl">
        <h1 className="font-titulo text-4xl tracking-wide">Paga con Bre-B</h1>
        {numero && <p className="mt-1 font-semibold">Pedido #{numero}</p>}
        {total && <p className="mt-2 font-titulo text-4xl tracking-wide text-promo">{formatoPesos(total)}</p>}

        {fallo ? (
          <div role="alert" className="mt-4">
            <p>No pudimos cargar el QR.</p>
            <button
              type="button"
              onClick={cargar}
              className="mt-3 min-h-11 rounded-full border-2 border-fondo px-6 font-semibold"
            >
              Reintentar
            </button>
          </div>
        ) : sinQr ? (
          <p className="mt-4">El pago por QR no está disponible. Escríbenos por WhatsApp.</p>
        ) : (
          <>
            <p className="mt-3 text-sm">Escanea el QR desde la app de tu banco o billetera.</p>
            <div className="mx-auto mt-3 w-full max-w-[300px] rounded-2xl bg-white p-3">
              {estado ? (
                <ImagenQr
                  estado={estado}
                  datos={{ total, numero }}
                  className="w-full"
                  onSinQr={() => setSinQr(true)}
                />
              ) : (
                <div className="esq w-full" style={{ aspectRatio: '1' }} aria-hidden="true" />
              )}
            </div>
            <p className="mt-3 text-sm">Después de pagar, envía el comprobante por WhatsApp.</p>
          </>
        )}

        {estado?.whatsappNumero && (
          <a
            href={enlacesWhatsApp(estado.whatsappNumero, mensaje).universal}
            className="mt-5 flex min-h-14 w-full items-center justify-center rounded-full bg-whatsapp px-6 text-lg font-bold text-fondo transition hover:brightness-105"
          >
            Enviar comprobante
          </a>
        )}
      </div>
    </main>
  )
}
