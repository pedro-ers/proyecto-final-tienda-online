import { apiFetch } from './api'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function listarProductos({ buscar = '', categoria = '' } = {}) {
  const parametros = new URLSearchParams()
  if (buscar.trim()) parametros.set('buscar', buscar.trim())
  if (categoria) parametros.set('categoria', categoria)

  const consulta = parametros.toString()
  const { data } = await apiFetch(`/productos${consulta ? `?${consulta}` : ''}`)
  return data
}

export async function listarCategorias() {
  const { data } = await apiFetch('/productos/categorias')
  return data
}

export async function obtenerProducto(id) {
  const { data } = await apiFetch(`/productos/${encodeURIComponent(id)}`)
  return data
}

// La API guarda rutas relativas como "uploads/mouse-gamer.jpg"
export function urlImagen(ruta) {
  if (!ruta) return ''
  if (/^https?:\/\//i.test(ruta)) return ruta
  return `${API_URL}/${ruta.replace(/^\//, '')}`
}

export const precio = (valor) =>
  'RD$' +
  Number(valor).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
