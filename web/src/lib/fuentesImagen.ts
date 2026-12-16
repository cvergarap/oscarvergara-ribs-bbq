/**
 * Fuentes de la página (Google Fonts) convertidas a datos incrustados para la imagen del
 * afiche. Sin esto, al exportar el PNG el navegador no puede leer las fuentes externas y la
 * letra cambia por otra más ancha, que se corta. Solo se incrustan los caracteres latinos.
 */
const CSS_FUENTES =
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700&display=swap'

let guardado: Promise<string> | null = null

function aDatos(blob: Blob): Promise<string> {
  return new Promise((ok, fallo) => {
    const lector = new FileReader()
    lector.onload = () => ok(String(lector.result))
    lector.onerror = () => fallo(lector.error)
    lector.readAsDataURL(blob)
  })
}

async function construir(): Promise<string> {
  const css = await (await fetch(CSS_FUENTES)).text()
  const bloques = css.match(/@font-face\s*\{[^}]*\}/g) ?? []
  const latinos = bloques.filter((b) => /unicode-range:[^;]*U\+0000-00FF/i.test(b))
  const incrustados = await Promise.all(
    latinos.map(async (bloque) => {
      const url = /url\(["']?(https:[^)"']+)["']?\)/.exec(bloque)?.[1]
      if (!url) return ''
      return bloque.replace(url, await aDatos(await (await fetch(url)).blob()))
    }),
  )
  return incrustados.join('\n')
}

/** CSS con las fuentes incrustadas, o '' si no se pudo (entonces se usan las del sistema). */
export function cssFuentesIncrustadas(): Promise<string> {
  guardado ??= construir().catch(() => {
    guardado = null
    return ''
  })
  return guardado
}
