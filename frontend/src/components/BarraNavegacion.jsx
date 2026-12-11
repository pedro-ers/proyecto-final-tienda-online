import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { EVENTO_CARRITO, unidadesCarrito } from '../services/carrito'

// Barra de navegación de la tienda.
// Muestra opciones según la sesión y el rol: el enlace al panel solo
// aparece para administradores y la seguridad real la valida el backend.
export default function BarraNavegacion() {
  const { usuario, esAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [unidades, setUnidades] = useState(unidadesCarrito)

  // Contador del carrito, también si cambia en otra pestaña
  useEffect(() => {
    const actualizar = () => setUnidades(unidadesCarrito())
    window.addEventListener(EVENTO_CARRITO, actualizar)
    window.addEventListener('storage', actualizar)
    return () => {
      window.removeEventListener(EVENTO_CARRITO, actualizar)
      window.removeEventListener('storage', actualizar)
    }
  }, [])

  const cerrarSesion = () => {
    logout()
    // Al cerrar sesión siempre se vuelve a la pantalla de acceso.
    navigate('/login', { replace: true })
  }

  // El logotipo lleva a la página principal de cada rol, ya que la
  // antigua página de inicio se eliminó.
  const inicio = !usuario ? '/login' : esAdmin ? '/admin' : '/catalogo'

  return (
    <header className="navbar">
      <Link
        className="marca"
        to={inicio}
        aria-label="NEXO, ir a mi página principal"
      >
        <span className="marca-icono" aria-hidden="true">
          ▲
        </span>
        <span>NEXO</span>
      </Link>

      <nav className="navbar-enlaces" aria-label="Navegación de la tienda">
        {esAdmin && <NavLink to="/admin">Panel admin</NavLink>}
        <NavLink to="/catalogo">Catálogo</NavLink>
        {!esAdmin && (
          <a href="/pages/carrito.html">
            Carrito{unidades > 0 && <span className="contador-carrito">{unidades}</span>}
          </a>
        )}

        {usuario ? (
          <>
            <NavLink to="/perfil">Mi perfil</NavLink>
            <span className="navbar-usuario">{usuario.nombre}</span>
            <button className="btn btn-secundario btn-sm" onClick={cerrarSesion}>
              Salir
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Iniciar sesión</NavLink>
            <NavLink className="btn btn-primario btn-sm" to="/registro">
              Crear cuenta
            </NavLink>
          </>
        )}
      </nav>
    </header>
  )
}
