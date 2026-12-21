/**
 * Sesión de /gestion. La clave se comprueba en el servidor (Apps Script); aquí solo se guarda
 * el token temporal que devuelve, en sessionStorage (se borra al cerrar la pestaña).
 */
import { APPS_SCRIPT_URL } from '../config/jornada'

const CLAVE_TOKEN = 'gestion_token'

/** La gestión necesita el backend: en modo WhatsApp no hay dónde comprobar la clave. */
export const GESTION_DISPONIBLE = APPS_SCRIPT_URL !== ''

async function llamar(cuerpo: Record<string, unknown>) {
  const resp = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    // text/plain evita la verificación previa de CORS, que Apps Script no responde.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(cuerpo),
  })
  return resp.json()
}

export type ResultadoIngreso = { ok: true } | { ok: false; codigo: string; mensaje: string }

export async function iniciarSesion(clave: string): Promise<ResultadoIngreso> {
  const d = await llamar({ accion: 'gestion_login', clave })
  if (d.ok && typeof d.token === 'string') {
    sessionStorage.setItem(CLAVE_TOKEN, d.token)
    return { ok: true }
  }
  return { ok: false, codigo: d.codigo ?? 'ERROR', mensaje: d.mensaje ?? 'No pudimos verificar la clave.' }
}

/** true = sesión vigente, false = sin sesión o vencida, null = no se pudo consultar. */
export async function sesionVigente(): Promise<boolean | null> {
  const token = sessionStorage.getItem(CLAVE_TOKEN)
  if (!token) return false
  try {
    const d = await llamar({ accion: 'gestion_verificar', token })
    if (d.ok === true) return true
    sessionStorage.removeItem(CLAVE_TOKEN)
    return false
  } catch {
    return null
  }
}

export async function cerrarSesion(): Promise<void> {
  const token = sessionStorage.getItem(CLAVE_TOKEN)
  sessionStorage.removeItem(CLAVE_TOKEN)
  if (!token) return
  try {
    await llamar({ accion: 'gestion_salir', token })
  } catch {
    /* el token vence solo a las 2 horas */
  }
}
