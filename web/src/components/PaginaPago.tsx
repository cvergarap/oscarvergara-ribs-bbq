import { useCallback, useEffect, useRef, useState } from 'react'
import { compartirImagen, useImagenCompartible } from '../lib/compartirImagen'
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
  const [qrListo, setQrListo] = useState(false)
  const [imagenCopiada, setImagenCopiada] = useState(false)
  // ?gestion=1 lo agrega /gestion: solo muestra el botón de compartir la imagen. No es un
  // secreto: la imagen solo contiene lo que ya ve el cliente.
  const desdeGestion = params.get('gestion') === '1'
  const captura = useRef<HTMLDivElement>(null)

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

  const archivo = useImagenCompartible(
    captura,
    desdeGestion && Boolean(estado) && qrListo && !fallo && !sinQr,
    `${total}-${numero}`,
    numero ? `pedido-${numero}.png` : 'pago-ribs-bbq.png',
  )

  const compartir = async () => {
    const enlace = `${window.location.origin}/pago?vista=pagina${total ? `&total=${total}` : ''}${numero ? `&n=${numero}` : ''}`
    const r = await compartirImagen(
      archivo.current,
      `${numero ? `Pedido #${numero}` : 'Tu pedido'}${total ? ` · ${formatoPesos(total)}` : ''}. Paga con Bre-B: ${enlace}`,
    )
    if (r === 'copiada') {
      setImagenCopiada(true)
      window.setTimeout(() => setImagenCopiada(false), 2500)
    }
  }

  const mensaje = `Hola RIBS BBQ, ya pagué${numero ? ` el pedido #${numero}` : ''}${
    total ? ` (${formatoPesos(total)})` : ''
  }. Te envío el comprobante.`

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center px-4 py-8 text-center">
      {/* Lo que se captura al compartir la imagen: logo y tarjeta de pago. */}
      <div ref={captura} className="flex w-full flex-col items-center bg-fondo p-3">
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
                  onCargado={() => setQrListo(true)}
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
            data-sin-captura
            href={enlacesWhatsApp(estado.whatsappNumero, mensaje).universal}
            className="mt-5 flex min-h-14 w-full items-center justify-center rounded-full bg-whatsapp px-6 text-lg font-bold text-fondo transition hover:brightness-105"
          >
            Enviar comprobante
          </a>
        )}
      </div>
      </div>

      {desdeGestion && (
        <div className="mt-4 flex w-full flex-col gap-3">
          <button
            type="button"
            onClick={compartir}
            className="min-h-12 rounded-full bg-impacto px-6 font-bold text-fondo transition hover:brightness-110"
          >
            {imagenCopiada ? '¡Imagen copiada!' : 'Compartir imagen'}
          </button>
          <a href="/gestion" className="text-sm text-apoyo-3 underline underline-offset-4 hover:text-claro">
            Volver a gestión
          </a>
        </div>
      )}
    </main>
  )
}
