import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { GESTION_DISPONIBLE, cerrarSesion, iniciarSesion, sesionVigente } from '../lib/gestion'
import { formatoPesos } from '../lib/formato'
import { copiarTexto } from '../lib/whatsapp'

type Vista = 'comprobando' | 'ingreso' | 'dentro' | 'sin-red'

const claseTarjeta = 'rounded-3xl bg-arena p-5 text-fondo shadow-2xl'
const claseBoton =
  'inline-flex min-h-11 items-center justify-center rounded-full border-2 border-fondo px-5 font-semibold transition hover:bg-white/60'

/** QR del enlace, generado en el navegador. */
function QrEnlace({ enlace }: { enlace: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let vigente = true
    import('qrcode')
      .then((m) => m.toString(enlace, { type: 'svg', errorCorrectionLevel: 'M', margin: 1 }))
      .then((svg) => vigente && setSrc(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`))
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [enlace])
  return src ? (
    <img src={src} alt="" width={96} height={96} className="size-24 shrink-0 rounded-lg bg-white p-1" />
  ) : (
    <div className="esq size-24 shrink-0 rounded-lg" aria-hidden="true" />
  )
}

function TarjetaEnlace(props: { titulo: string; texto: string; enlace: string; abrir: string; href: string }) {
  const [copiado, setCopiado] = useState<'si' | 'no' | null>(null)
  const copiar = async () => {
    setCopiado((await copiarTexto(props.enlace)) ? 'si' : 'no')
    window.setTimeout(() => setCopiado(null), 2500)
  }
  return (
    <section className={claseTarjeta} aria-label={props.titulo}>
      <div className="flex items-start gap-4">
        <QrEnlace enlace={props.enlace} />
        <div className="min-w-0 flex-1">
          <h2 className="font-titulo text-3xl tracking-wide">{props.titulo}</h2>
          <p className="text-sm text-apoyo-2">{props.texto}</p>
          <p className="mt-2 truncate rounded-lg bg-white px-3 py-2 font-mono text-xs">{props.enlace}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={props.href} className={`${claseBoton} bg-fondo text-claro hover:bg-fondo/90`}>
          {props.abrir}
        </a>
        <button type="button" onClick={copiar} className={claseBoton}>
          {copiado === 'si' ? '¡Enlace copiado!' : copiado === 'no' ? 'No se pudo copiar' : 'Copiar enlace'}
        </button>
      </div>
    </section>
  )
}

/** Solo dígitos, como número entero positivo (acepta "38.000" o "38000"). */
function aEntero(v: string): number | null {
  const n = parseInt(v.replace(/\D/g, ''), 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Cobro de un pedido: con el N.º y el valor arma la página /pago del cliente. Se abre con
 * gestion=1 para que muestre el botón de compartir la imagen; el enlace del cliente no lo lleva.
 */
function CobroPedido() {
  const [numero, setNumero] = useState('')
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [copiado, setCopiado] = useState<'si' | 'no' | null>(null)

  const n = aEntero(numero)
  const total = aEntero(valor)
  const base = `/pago?vista=pagina&total=${total}&n=${n}`

  const validar = (): boolean => {
    if (!n || n > 99999) setError('Escribe el N.º del pedido (hasta 5 dígitos).')
    else if (!total || total > 10_000_000) setError('Escribe el valor a pagar en pesos.')
    else {
      setError('')
      return true
    }
    return false
  }

  const generar = (e: FormEvent) => {
    e.preventDefault()
    if (validar()) window.location.assign(`${base}&gestion=1`)
  }

  const copiar = async () => {
    if (!validar()) return
    setCopiado((await copiarTexto(`${window.location.origin}${base}`)) ? 'si' : 'no')
    window.setTimeout(() => setCopiado(null), 2500)
  }

  const claseCampo =
    'mt-1 block min-h-12 w-full rounded-xl border-2 border-apoyo-3 bg-white px-4 text-base text-fondo focus:border-impacto focus:outline-none'

  return (
    <form onSubmit={generar} noValidate className={claseTarjeta} aria-label="Cobro de un pedido">
      <h2 className="font-titulo text-3xl tracking-wide">Cobro de un pedido</h2>
      <p className="text-sm text-apoyo-2">Genera la página de pago con el QR para mandarla al cliente.</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="cobro-numero" className="block font-semibold">
            N.º de pedido
          </label>
          <input
            id="cobro-numero"
            inputMode="numeric"
            autoComplete="off"
            value={numero}
            onChange={(e) => { setNumero(e.target.value); setError('') }}
            className={claseCampo}
          />
        </div>
        <div>
          <label htmlFor="cobro-valor" className="block font-semibold">
            Valor (COP)
          </label>
          <input
            id="cobro-valor"
            inputMode="numeric"
            autoComplete="off"
            value={valor}
            onChange={(e) => { setValor(e.target.value); setError('') }}
            className={claseCampo}
          />
        </div>
      </div>
      {total && <p className="mt-2 text-sm font-semibold">Total: {formatoPesos(total)}</p>}
      {error && (
        <p className="mt-2 text-sm font-semibold text-error" role="alert">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" className={`${claseBoton} bg-fondo text-claro hover:bg-fondo/90`}>
          Generar página de pago
        </button>
        <button type="button" onClick={copiar} className={claseBoton}>
          {copiado === 'si' ? '¡Enlace copiado!' : copiado === 'no' ? 'No se pudo copiar' : 'Copiar enlace del cliente'}
        </button>
      </div>
    </form>
  )
}

function Ingreso({ onEntrar }: { onEntrar: () => void }) {
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return
    if (!clave) {
      setError('Escribe la clave.')
      return
    }
    setEnviando(true)
    setError('')
    try {
      const r = await iniciarSesion(clave)
      if (r.ok) {
        setClave('')
        onEntrar()
        return
      }
      setError(r.mensaje)
    } catch {
      setError('No pudimos conectar. Revisa tu conexión e intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className={claseTarjeta}>
      <h2 className="font-titulo text-3xl tracking-wide">Ingresa con tu clave</h2>
      <label htmlFor="clave-gestion" className="mt-3 block font-semibold">
        Clave
      </label>
      <input
        id="clave-gestion"
        type="password"
        autoComplete="current-password"
        value={clave}
        onChange={(e) => setClave(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'clave-gestion-error' : undefined}
        className="mt-1 block min-h-12 w-full rounded-xl border-2 border-apoyo-3 bg-white px-4 text-base text-fondo focus:border-impacto focus:outline-none aria-[invalid=true]:border-error"
      />
      {error && (
        <p id="clave-gestion-error" className="mt-2 text-sm font-semibold text-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-impacto px-6 text-lg font-bold text-fondo transition hover:brightness-110 disabled:opacity-60"
      >
        {enviando ? 'Verificando…' : 'Entrar'}
      </button>
    </form>
  )
}

/** Página /gestion: herramientas del negocio detrás de una clave que valida el servidor. */
export function PaginaGestion() {
  const [vista, setVista] = useState<Vista>('comprobando')

  useEffect(() => {
    document.title = 'Gestión | RIBS BBQ'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const comprobar = useCallback(async () => {
    setVista('comprobando')
    const vigente = await sesionVigente()
    setVista(vigente === null ? 'sin-red' : vigente ? 'dentro' : 'ingreso')
  }, [])

  useEffect(() => {
    if (GESTION_DISPONIBLE) comprobar()
  }, [comprobar])

  const salir = async () => {
    await cerrarSesion()
    setVista('ingreso')
  }

  const origen = window.location.origin

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-5 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <img src="/logo-ribs-bbq-recorte.jpg" alt="RIBS BBQ" className="h-14 w-auto" width={309} height={240} />
        <h1 className="font-titulo text-4xl tracking-wide text-claro">Gestión</h1>
      </header>

      {!GESTION_DISPONIBLE ? (
        <p className={claseTarjeta}>La gestión necesita el modo completo (con la hoja de Google conectada).</p>
      ) : vista === 'comprobando' ? (
        <div className="esq h-40 rounded-3xl" aria-hidden="true" />
      ) : vista === 'sin-red' ? (
        <div className={claseTarjeta} role="alert">
          <p>No pudimos conectar con el servidor.</p>
          <button type="button" onClick={comprobar} className={`mt-3 ${claseBoton}`}>
            Reintentar
          </button>
        </div>
      ) : vista === 'ingreso' ? (
        <Ingreso onEntrar={() => setVista('dentro')} />
      ) : (
        <>
          <TarjetaEnlace
            titulo="Compartir la página"
            texto="Afiche con QR para publicar en redes."
            enlace={`${origen}/?ref=qr`}
            abrir="Abrir afiche"
            href="/compartir"
          />
          <TarjetaEnlace
            titulo="Pago con Bre-B"
            texto="QR de pago para enviar al cliente por WhatsApp."
            enlace={`${origen}/pago`}
            abrir="Abrir QR de pago"
            href="/pago"
          />
          <CobroPedido />
          <button type="button" onClick={salir} className="min-h-11 text-sm font-semibold text-arena underline underline-offset-4">
            Cerrar sesión
          </button>
        </>
      )}

      <a href="/" className="text-center text-sm text-apoyo-3 underline underline-offset-4 hover:text-claro">
        Volver a la página
      </a>
    </main>
  )
}
