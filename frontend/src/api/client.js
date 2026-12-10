// Cliente HTTP centralizado.
// - Agrega el token guardado en el header Authorization.
// - Normaliza los errores del backend ({ mensaje }).
// - En desarrollo, BASE queda vacío y Vite hace proxy de /auth y /api.
// - Si se despliega separado, se puede definir VITE_API_URL.

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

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
    const error = new Error(datos.mensaje || 'Error en la petición')
    error.status = respuesta.status
    error.detalles = datos.errores
    throw error
  }

  return datos
}
