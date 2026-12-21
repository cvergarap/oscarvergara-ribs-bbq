import { useEffect, useRef, useState } from 'react'
import { obtenerEstado } from '../lib/fuenteDatos'
import { cssFuentesIncrustadas } from '../lib/fuentesImagen'

/** Enlace que lleva el QR: la landing del mismo dominio, marcada para distinguir estas visitas. */
const ENLACE = `${window.location.origin}/?ref=qr`

/**
 * Página /compartir: afiche vertical para tomarle captura y publicarlo en redes.
 * El QR se genera en el navegador a partir del dominio actual.
 */
export function PaginaCompartir() {
  const [qr, setQr] = useState<string | null>(null)
  const [salsas, setSalsas] = useState<string[]>([])
  const [copiado, setCopiado] = useState(false)
  const [listo, setListo] = useState(false)
  const [imagenCopiada, setImagenCopiada] = useState(false)
  const afiche = useRef<HTMLElement>(null)
  // Imagen del afiche, generada de antemano: navigator.share exige que se llame justo al tocar
  // el botón, sin esperas intermedias.
  const archivo = useRef<File | null>(null)

  useEffect(() => {
    document.title = 'Comparte RIBS BBQ'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    let vigente = true
    import('qrcode')
      .then((m) =>
        m.toString(ENLACE, {
          type: 'svg',
          errorCorrectionLevel: 'M',
          margin: 1,
          color: { dark: '#2f1c15', light: '#ffffff' },
        }),
      )
      .then((svg) => vigente && setQr(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch(() => undefined)
    obtenerEstado()
      .then((e) => vigente && setSalsas(e.salsas.map((s) => s.nombre)))
      .catch(() => undefined)
      .finally(() => vigente && setListo(true))
    return () => {
      vigente = false
    }
  }, [])

  // Genera el PNG del afiche cuando ya cargaron el QR y las salsas (la letra y las imágenes
  // deben estar listas para que la imagen salga igual que en pantalla).
  useEffect(() => {
    if (!qr || !listo || !afiche.current) return
    let vigente = true
    const nodo = afiche.current
    Promise.all([
      import('html-to-image'),
      cssFuentesIncrustadas(),
      document.fonts.load('1em "Bebas Neue"').then(() => document.fonts.ready),
    ])
      .then(([m, fuentes]) =>
        m.toBlob(nodo, {
          pixelRatio: 2,
          backgroundColor: '#2f1c15',
          style: { borderRadius: '0' },
          ...(fuentes ? { fontEmbedCSS: fuentes } : {}),
        }),
      )
      .then((blob) => {
        if (vigente && blob) archivo.current = new File([blob], 'ribs-bbq.png', { type: 'image/png' })
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [qr, listo, salsas])

  /**
   * Celular (pantalla táctil): abre el menú nativo de compartir con la imagen.
   * Computador: copia la imagen al portapapeles para pegarla donde se quiera (el panel de
   * compartir de Windows no copia la imagen). Si el dispositivo no puede, no hace nada.
   */
  const compartir = () => {
    const f = archivo.current
    if (!f) return
    const tactil = window.matchMedia('(pointer: coarse)').matches
    const puedeCompartir = typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] })
    if (tactil && puedeCompartir) {
      navigator
        .share({ files: [f], text: `Costillas BBQ a domicilio. ¡Pide aquí! ${ENLACE}` })
        .catch(() => undefined) // el usuario canceló
      return
    }
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return
    navigator.clipboard
      .write([new ClipboardItem({ 'image/png': f })])
      .then(() => {
        setImagenCopiada(true)
        window.setTimeout(() => setImagenCopiada(false), 2500)
      })
      .catch(() => undefined)
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(ENLACE)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2500)
    } catch {
      window.prompt('Copia el enlace:', ENLACE)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center px-4 py-6">
      {/* Afiche: lo que se captura. Proporción vertical pensada para historias y publicaciones. */}
      <section
        ref={afiche}
        aria-label="Afiche para compartir"
        className="relative w-full overflow-hidden rounded-3xl bg-gradient-to-b from-fondo via-fondo to-apoyo-2 px-6 pt-4 pb-8 text-center shadow-2xl ring-1 ring-apoyo-2"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-impacto/25 blur-3xl"
        />
        <div className="relative">
          <img
            src="/logo-ribs-bbq.jpg"
            alt="RIBS BBQ"
            className="mx-auto -my-4 w-60 mix-blend-lighten"
            width={1024}
            height={1024}
          />
          <span className="inline-block rounded-full bg-promo px-3 py-1 text-xs font-semibold tracking-wide text-claro uppercase">
            Edición limitada
          </span>
          <h1 className="mt-3 font-titulo text-6xl leading-none tracking-wide text-claro">Costillas BBQ</h1>
          <p className="mt-2 text-lg text-arena">Ahumadas, jugosas y con tu salsa favorita.</p>

          {salsas.length > 0 && (
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {salsas.map((s) => (
                <li key={s} className="rounded-full border border-impacto px-3 py-1 text-sm font-semibold text-impacto">
                  {s}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-6 font-titulo text-4xl leading-tight tracking-wide text-impacto">
            ¡Escanea y pide las tuyas!
          </p>

          <div className="mx-auto mt-4 w-56 rounded-2xl bg-white p-3 shadow-xl ring-4 ring-impacto">
            {qr ? (
              <img src={qr} alt="Código QR para abrir la página de pedidos de RIBS BBQ" className="w-full" width={200} height={200} />
            ) : (
              <div className="esq w-full" style={{ aspectRatio: '1' }} aria-hidden="true" />
            )}
          </div>

          <p className="mt-4 text-sm text-apoyo-3">
            o entra a <strong className="text-claro">{window.location.host}</strong>
          </p>
          <p className="mt-1 text-sm text-apoyo-3">Pedido en un minuto · Pago confirmado por WhatsApp</p>
        </div>
      </section>

      {/* Fuera del afiche, para que no salgan en la captura. */}
      <div className="mt-5 flex w-full flex-col gap-3">
        <button
          type="button"
          onClick={compartir}
          className="min-h-12 rounded-full bg-impacto px-6 font-bold text-fondo transition hover:brightness-110"
        >
          {imagenCopiada ? '¡Imagen copiada!' : 'Compartir'}
        </button>
        <button
          type="button"
          onClick={copiar}
          className="min-h-12 rounded-full border-2 border-apoyo-3 px-6 font-semibold text-claro transition hover:bg-apoyo-2/40"
        >
          {copiado ? '¡Enlace copiado!' : 'Copiar enlace'}
        </button>
        <a href="/" className="text-center text-sm text-apoyo-3 underline underline-offset-4 hover:text-claro">
          Volver a la página
        </a>
      </div>
    </main>
  )
}
