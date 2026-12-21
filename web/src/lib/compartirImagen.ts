import { useEffect, useRef, type RefObject } from 'react'
import { cssFuentesIncrustadas } from './fuentesImagen'

/**
 * Genera de antemano el PNG de un bloque de la página: navigator.share exige que se llame justo
 * al tocar el botón, sin esperas intermedias. Se regenera cuando cambia `clave`.
 * Lo que lleve el atributo data-sin-captura no sale en la imagen.
 */
export function useImagenCompartible(
  nodo: RefObject<HTMLElement | null>,
  listo: boolean,
  clave: string,
  nombre: string,
) {
  const archivo = useRef<File | null>(null)

  useEffect(() => {
    archivo.current = null
    if (!listo || !nodo.current) return
    let vigente = true
    const el = nodo.current
    Promise.all([
      import('html-to-image'),
      cssFuentesIncrustadas(),
      document.fonts.load('1em "Bebas Neue"').then(() => document.fonts.ready),
    ])
      .then(([m, fuentes]) =>
        m.toBlob(el, {
          pixelRatio: 2,
          backgroundColor: '#2f1c15',
          style: { borderRadius: '0' },
          filter: (n) => !(n instanceof HTMLElement && n.dataset.sinCaptura !== undefined),
          ...(fuentes ? { fontEmbedCSS: fuentes } : {}),
        }),
      )
      .then((blob) => {
        if (vigente && blob) archivo.current = new File([blob], nombre, { type: 'image/png' })
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [nodo, listo, clave, nombre])

  return archivo
}

/**
 * Celular (pantalla táctil): abre el menú nativo de compartir con la imagen.
 * Computador: copia la imagen al portapapeles (el panel de compartir de Windows no la copia).
 * Si el dispositivo no puede, no hace nada. Devuelve 'copiada' solo cuando copió al portapapeles.
 */
export async function compartirImagen(archivo: File | null, texto: string): Promise<'copiada' | null> {
  if (!archivo) return null
  const tactil = window.matchMedia('(pointer: coarse)').matches
  const puedeCompartir = typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] })
  if (tactil && puedeCompartir) {
    navigator.share({ files: [archivo], text: texto }).catch(() => undefined) // el usuario canceló
    return null
  }
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return null
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': archivo })])
    return 'copiada'
  } catch {
    return null
  }
}
