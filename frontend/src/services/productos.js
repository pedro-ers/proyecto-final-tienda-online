import { apiFetch } from './api'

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
