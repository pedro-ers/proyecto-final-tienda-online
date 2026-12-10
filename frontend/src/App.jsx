import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import RutaProtegida from './components/RutaProtegida'
import Home from './pages/Home'
import Login from './pages/Login'
import Registro from './pages/Registro'
import Perfil from './pages/Perfil'
import './App.css'

// Barra de navegación compartida por todas las páginas.
function Navbar() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  const cerrarSesion = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="navbar">
      <Link className="marca" to="/">
        <span className="marca-icono" aria-hidden="true">
          ▲
        </span>
        <span>Tienda Online</span>
      </Link>

      <nav className="navbar-enlaces">
        <NavLink to="/" end>
          Inicio
        </NavLink>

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

// Pie de página simple.
function Footer() {
  return (
    <footer className="footer">
      <p>Proyecto Final · Programación Web Full Stack</p>
      <p>React + Vite · Express · MongoDB</p>
    </footer>
  )
}

export default function App() {
  return (
    <div className="app">
      <Navbar />

      <main className="contenido">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route
            path="/perfil"
            element={
              <RutaProtegida>
                <Perfil />
              </RutaProtegida>
            }
          />
          {/* Ruta de ejemplo para el futuro panel de administración.
              La seguridad real la aplica el backend con rolMiddleware. */}
          <Route
            path="*"
            element={
              <section className="panel">
                <h1>Página no encontrada</h1>
                <p className="panel-texto">
                  La ruta solicitada no existe en esta aplicación.
                </p>
                <Link className="btn btn-primario" to="/">
                  Volver al inicio
                </Link>
              </section>
            }
          />
        </Routes>
      </main>

      <Footer />
    </div>
  )
}
