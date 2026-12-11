import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { dinero } from '../../cliente/utiles.js'
import BotonAgregar from '../components/BotonAgregar'
import FotoProducto from '../components/FotoProducto'
import { obtenerProducto } from '../services/productos'
import './Catalogo.css'

export default function DetalleProducto() {
  const { id } = useParams()
  const [resultado, setResultado] = useState({ id: null, producto: null, error: '' })
  const [cantidad, setCantidad] = useState(1)

  const { producto, error } = resultado
  const estado = resultado.id !== id ? 'cargando' : error ? 'error' : 'listo'

  useEffect(() => {
    let vigente = true

    obtenerProducto(id)
      .then((datos) => {
        if (vigente) setResultado({ id, producto: datos, error: '' })
      })
      .catch((err) => {
        if (!vigente) return
        const mensaje = err.status === 404 ? 'Este producto no existe o fue eliminado.' : err.message
        setResultado({ id, producto: null, error: mensaje })
      })

    return () => {
      vigente = false
    }
  }, [id])

  const volver = (
    <Link className="detalle-volver" to="/catalogo">
      ← Volver al catálogo
    </Link>
  )

  if (estado === 'cargando') return <p className="cargando">Cargando producto…</p>

  if (estado === 'error') {
    return (
      <section className="panel">
        <h1>Producto no disponible</h1>
        <p className="panel-texto">{error}</p>
        {volver}
      </section>
    )
  }

  const agotado = producto.stock < 1
  const cambiar = (delta) =>
    setCantidad((c) => Math.min(Math.max(c + delta, 1), producto.stock))

  return (
    <section className="detalle">
      {volver}

      <div className="detalle-grilla">
        <div className="detalle-foto">
          <FotoProducto producto={producto} />
        </div>

        <div className="detalle-info">
          <span className="tarjeta-categoria">{producto.categoria}</span>
          <h1>{producto.nombre}</h1>
          <p className="detalle-precio">{dinero(producto.precio)}</p>
          <p className="detalle-descripcion">{producto.descripcion}</p>

          <p className={`detalle-stock ${agotado ? 'detalle-stock-agotado' : ''}`}>
            {agotado ? 'Agotado' : `${producto.stock} disponibles`}
          </p>

          <div className="detalle-compra">
            {!agotado && (
              <div className="cantidad" aria-label="Cantidad">
                <button
                  type="button"
                  onClick={() => cambiar(-1)}
                  disabled={cantidad <= 1}
                  aria-label="Quitar uno"
                >
                  −
                </button>
                <span aria-live="polite">{cantidad}</span>
                <button
                  type="button"
                  onClick={() => cambiar(1)}
                  disabled={cantidad >= producto.stock}
                  aria-label="Agregar uno"
                >
                  +
                </button>
              </div>
            )}
            <BotonAgregar producto={producto} cantidad={cantidad} />
          </div>

          <a className="detalle-carrito" href="/pages/carrito.html">
            Ver carrito
          </a>
        </div>
      </div>
    </section>
  )
}
