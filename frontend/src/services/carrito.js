import { Carrito } from '../../cliente/almacen.js'

// Avisa a la barra y al aviso flotante cuando cambia el carrito
export const EVENTO_CARRITO = 'carrito:cambio'

export function agregarAlCarrito(producto, cantidad = 1) {
  const agregado = Carrito.agregar(producto, cantidad)
  if (agregado) {
    window.dispatchEvent(
      new CustomEvent(EVENTO_CARRITO, { detail: { nombre: producto.nombre, cantidad } }),
    )
  }
  return agregado
}

export const unidadesCarrito = () => Carrito.unidades()
