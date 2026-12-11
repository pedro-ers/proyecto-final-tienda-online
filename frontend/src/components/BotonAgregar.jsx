import { useEffect, useState } from 'react'
import { agregarAlCarrito } from '../services/carrito'

const TEXTOS = {
  listo: 'Agregar al carrito',
  agregado: 'Agregado ✓',
  'sin-stock': 'Sin stock suficiente',
}

export default function BotonAgregar({ producto, cantidad = 1, className = '' }) {
  const [estado, setEstado] = useState('listo')
  const agotado = producto.stock < 1

  useEffect(() => {
    if (estado === 'listo') return
    const espera = setTimeout(() => setEstado('listo'), 1800)
    return () => clearTimeout(espera)
  }, [estado])

  const agregar = () => {
    setEstado(agregarAlCarrito(producto, cantidad) ? 'agregado' : 'sin-stock')
  }

  return (
    <button
      type="button"
      className={`btn btn-primario boton-agregar boton-agregar-${estado} ${className}`}
      onClick={agregar}
      disabled={agotado}
    >
      {agotado ? 'Agotado' : TEXTOS[estado]}
    </button>
  )
}
