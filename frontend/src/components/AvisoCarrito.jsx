import { useEffect, useState } from 'react'
import { EVENTO_CARRITO } from '../services/carrito'

export default function AvisoCarrito() {
  const [aviso, setAviso] = useState(null)

  useEffect(() => {
    let espera
    const mostrar = (evento) => {
      const { nombre, cantidad } = evento.detail
      setAviso(`${cantidad > 1 ? `${cantidad} × ` : ''}${nombre} agregado al carrito`)
      clearTimeout(espera)
      espera = setTimeout(() => setAviso(null), 2500)
    }

    window.addEventListener(EVENTO_CARRITO, mostrar)
    return () => {
      window.removeEventListener(EVENTO_CARRITO, mostrar)
      clearTimeout(espera)
    }
  }, [])

  return (
    <div className="aviso-carrito-zona" role="status" aria-live="polite">
      {aviso && (
        <div className="aviso-carrito">
          <span>{aviso}</span>
          <a href="/pages/carrito.html">Ver carrito</a>
        </div>
      )}
    </div>
  )
}
