// ============================================
// CLIENTE HTTP CENTRALIZADO
// ============================================
// - Agrega el token guardado en el header Authorization.
// - Normaliza los errores del backend ({ mensaje }).
// - En desarrollo, API_URL queda vacío y Vite hace proxy de /auth y /api.
// - Si se despliega separado, se puede definir VITE_API_URL.
// - Avisa cuando una petición autenticada recibe 401 (sesión vencida).

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

// Evento que escucha AuthContext para limpiar la sesión cuando el
// backend invalida el token (expirado, cuenta eliminada, etc.).
export const EVENTO_SESION_EXPIRADA = 'sesion:expirada'

export async function apiFetch(ruta, opciones = {}) {
  const token = localStorage.getItem('token')

  const headers = {
    'Content-Type': 'application/json',
    ...(opciones.headers || {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let respuesta

  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor')
  }

  const datos = await respuesta.json().catch(() => ({}))

  if (!respuesta.ok) {
    // Solo se avisa si la petición llevaba token. Un 401 del login son
    // credenciales incorrectas, no una sesión vencida.
    if (respuesta.status === 401 && token) {
      window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA))
    }

    const error = new Error(datos.mensaje || 'Error en la petición')
    error.status = respuesta.status
    error.detalles = datos.errores
    throw error
  }

  return datos
}
