import { useEffect, useState } from 'react'
import { formatoPesos } from '../lib/formato'
import type { Estado } from '../lib/tipos'

/** QR fijo por defecto: SVG nítido generado del QR del banco (web/public/qr-breb.svg). */
const QR_FIJO_DEFECTO = '/qr-breb.svg'

type Datos = { total?: number | null; numero?: number | null }

/** Reemplaza {total} y {numero} en el texto del QR dinámico. */
function textoQrDinamico(plantilla: string, { total, numero }: Datos): string {
  return plantilla
    .split('{total}').join(total ? String(total) : '')
    .split('{numero}').join(numero ? String(numero) : '')
}

/** Dibuja el QR (fijo = imagen; dinámico = generado en el navegador desde qr_url). */
export function ImagenQr({
  estado,
  datos,
  className = '',
  onSinQr,
  onCargado,
}: {
  estado: Pick<Estado, 'qrTipo' | 'qrUrl'>
  datos: Datos
  className?: string
  /** Se avisa cuando no hay QR que mostrar (para ocultar el bloque). */
  onSinQr?: () => void
  /** Se avisa cuando la imagen del QR ya se dibujó. */
  onCargado?: () => void
}) {
  const { qrTipo, qrUrl } = estado
  const dinamico = qrTipo === 'dinamico'
  const [generado, setGenerado] = useState<string | null>(null)
  const texto = dinamico && qrUrl ? textoQrDinamico(qrUrl, datos) : ''

  useEffect(() => {
    if (!dinamico) return
    if (!texto) {
      onSinQr?.()
      return
    }
    let vigente = true
    import('qrcode')
      .then((m) => m.toString(texto, { type: 'svg', errorCorrectionLevel: 'M', margin: 2 }))
      .then((svg) => {
        if (vigente) setGenerado(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`)
      })
      .catch(() => onSinQr?.())
    return () => {
      vigente = false
    }
  }, [dinamico, texto, onSinQr])

  const src = dinamico ? generado : qrUrl || QR_FIJO_DEFECTO
  if (!src) return <div className={`esq ${className}`} aria-hidden="true" style={{ aspectRatio: '1' }} />
  return (
    <img
      src={src}
      alt="Código QR para pagar con Bre-B"
      className={className}
      width={260}
      height={260}
      onError={onSinQr}
      onLoad={onCargado}
    />
  )
}

/** Bloque "Paga con Bre-B" de la confirmación del pedido. */
export function PagoBreb({
  estado,
  total,
  numero,
}: {
  estado: Estado
  total: number
  numero: number | null
}) {
  const [oculto, setOculto] = useState(false)
  if (oculto) return null
  const enlace = '/pago'
  return (
    <div className="mt-5 rounded-2xl bg-white p-4 text-center">
      <p className="font-semibold">Paga con Bre-B</p>
      <p className="mt-1 text-sm text-apoyo-2">
        Escanea el QR desde la app de tu banco, paga <strong>{formatoPesos(total)}</strong> y envía el
        comprobante por WhatsApp.
      </p>
      <ImagenQr
        estado={estado}
        datos={{ total, numero }}
        className="mx-auto mt-3 w-full max-w-[240px]"
        onSinQr={() => setOculto(true)}
      />
      <a
        href={enlace}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block text-sm font-semibold underline underline-offset-4"
      >
        Ver el QR completo (PDF)
      </a>
    </div>
  )
}
