import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import BarraNavegacion from './components/BarraNavegacion'
import RutaProtegida from './components/RutaProtegida'
import Home from './pages/Home'
import Login from './pages/Login'
import Registro from './pages/Registro'
import Perfil from './pages/Perfil'
import './App.css'

// El panel admin se carga aparte para que la tienda no arrastre su CSS ni su código.
const AdminPanel = lazy(() => import('../admin/main.jsx'))

// Pie de página simple.
function Footer() {
  return (
    <footer className="footer">
      <p>NEXO · Proyecto Final de Programación Web Full Stack</p>
      <p>React + Vite · Express · MongoDB</p>
    </footer>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const enAdmin = pathname === '/admin' || pathname.startsWith('/admin/')

  const rutas = (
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

      {/* Panel de administración: sesión + rol admin */}
      <Route
        path="/admin"
        element={
          <RutaProtegida rol="admin">
            <Navigate to="/admin/productos" replace />
          </RutaProtegida>
        }
      />
      <Route
        path="/admin/productos"
        element={
          <RutaProtegida rol="admin">
            <Suspense fallback={<p className="cargando">Cargando panel…</p>}>
              <AdminPanel seccion="productos" />
            </Suspense>
          </RutaProtegida>
        }
      />
      <Route
        path="/admin/pedidos"
        element={
          <RutaProtegida rol="admin">
            <Suspense fallback={<p className="cargando">Cargando panel…</p>}>
              <AdminPanel seccion="pedidos" />
            </Suspense>
          </RutaProtegida>
        }
      />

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
  )

  return (
    <div className="app">
      {!enAdmin && <BarraNavegacion />}

      {enAdmin ? (
        <div className="admin-host">{rutas}</div>
      ) : (
        <main className="contenido">{rutas}</main>
      )}

      {!enAdmin && <Footer />}
    </div>
  )
}
