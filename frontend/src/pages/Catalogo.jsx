import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { dinero } from '../../cliente/utiles.js'
import BotonAgregar from '../components/BotonAgregar'
import FotoProducto from '../components/FotoProducto'
import { listarCategorias, listarProductos } from '../services/productos'
import './Catalogo.css'

function TarjetaProducto({ producto }) {
  const pocas = producto.stock > 0 && producto.stock <= 5

  return (
    <article className="tarjeta">
      <Link className="tarjeta-enlace" to={`/producto/${producto._id}`}>
        <div className="tarjeta-foto">
          <FotoProducto producto={producto} lazy />
        </div>
        <div className="tarjeta-cuerpo">
          <span className="tarjeta-categoria">{producto.categoria}</span>
          <h2 className="tarjeta-nombre">{producto.nombre}</h2>
        </div>
      </Link>
      <div className="tarjeta-pie">
        <div>
          <p className="tarjeta-precio">{dinero(producto.precio)}</p>
          {pocas && <p className="tarjeta-stock">Quedan {producto.stock}</p>}
        </div>
        <BotonAgregar producto={producto} className="btn-sm" />
      </div>
    </article>
  )
}

export default function Catalogo() {
  const [parametros, setParametros] = useSearchParams()
  const buscar = parametros.get('buscar') || ''
  const categoria = parametros.get('categoria') || ''

  const [texto, setTexto] = useState(buscar)
  const [categorias, setCategorias] = useState([])
  const [resultado, setResultado] = useState({ clave: null, productos: [], error: '' })
  const espera = useRef()

  const clave = `${buscar}|${categoria}`
  const { productos, error } = resultado
  const estado = resultado.clave !== clave ? 'cargando' : error ? 'error' : 'listo'

  // Parte de la URL actual para no perder un filtro recién cambiado
  const cambiarFiltro = (clave, valor) => {
    const nuevos = new URLSearchParams(window.location.search)
    if (valor) nuevos.set(clave, valor)
    else nuevos.delete(clave)
    setParametros(nuevos, { replace: true })
  }

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]))
  }, [])

  useEffect(() => () => clearTimeout(espera.current), [])

  useEffect(() => {
    let vigente = true
    const actual = `${buscar}|${categoria}`

    listarProductos({ buscar, categoria })
      .then((lista) => {
        if (vigente) setResultado({ clave: actual, productos: lista, error: '' })
      })
      .catch((err) => {
        if (vigente) setResultado({ clave: actual, productos: [], error: err.message })
      })

    return () => {
      vigente = false
    }
  }, [buscar, categoria])

  // Espera a que el usuario deje de escribir
  const escribir = (valor) => {
    setTexto(valor)
    clearTimeout(espera.current)
    espera.current = setTimeout(() => cambiarFiltro('buscar', valor.trim()), 300)
  }

  const limpiar = () => {
    clearTimeout(espera.current)
    setTexto('')
    setParametros({}, { replace: true })
  }

  return (
    <section className="catalogo">
      <header className="catalogo-cabecera">
        <h1>Catálogo</h1>
        <p className="panel-texto">Periféricos y componentes para tu setup.</p>
      </header>

      <div className="catalogo-filtros" role="search">
        <label className="filtro filtro-buscar">
          <span className="solo-lectores">Buscar productos</span>
          <input
            type="search"
            placeholder="Buscar por nombre…"
            value={texto}
            onChange={(e) => escribir(e.target.value)}
          />
        </label>
        <label className="filtro">
          <span className="solo-lectores">Categoría</span>
          <select
            value={categoria}
            onChange={(e) => cambiarFiltro('categoria', e.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {estado === 'cargando' && <p className="cargando">Cargando productos…</p>}

      {estado === 'error' && (
        <div className="alerta alerta-error" role="alert">
          {error}
        </div>
      )}

      {estado === 'listo' && productos.length === 0 && (
        <div className="catalogo-vacio">
          <p>No hay productos que coincidan con la búsqueda.</p>
          {(buscar || categoria) && (
            <button type="button" className="btn btn-secundario btn-sm" onClick={limpiar}>
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      {estado === 'listo' && productos.length > 0 && (
        <>
          <p className="catalogo-total">
            {productos.length} {productos.length === 1 ? 'producto' : 'productos'}
          </p>
          <div className="catalogo-grilla">
            {productos.map((p) => (
              <TarjetaProducto key={p._id} producto={p} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
