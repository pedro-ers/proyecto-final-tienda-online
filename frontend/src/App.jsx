import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AvisoCarrito from './components/AvisoCarrito'
import BarraNavegacion from './components/BarraNavegacion'
import RutaProtegida from './components/RutaProtegida'
import { useAuth } from './context/useAuth'
import Login from './pages/Login'
import Registro from './pages/Registro'
import Perfil from './pages/Perfil'
import Catalogo from './pages/Catalogo'
import DetalleProducto from './pages/DetalleProducto'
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

// El inicio de sesión es la puerta de entrada. Si ya hay una sesión
// activa, cada usuario vuelve directamente a su página principal.
function Inicio() {
  const { usuario, esAdmin } = useAuth()

  if (!usuario) return <Navigate to="/login" replace />

  return <Navigate to={esAdmin ? '/admin' : '/catalogo'} replace />
}

export default function App() {
  const { pathname } = useLocation()
  // Normaliza la barra final para que /login/ y /registro/ se traten
  // igual que /login y /registro.
  const ruta = pathname.replace(/\/+$/, '') || '/'
  const enAdmin = ruta === '/admin' || ruta.startsWith('/admin/')
  // La portada, el login y el registro usan una pantalla propia a página
  // completa, sin la barra ni el pie de la tienda.
  const enAuth = ruta === '/' || ruta === '/login' || ruta === '/registro'

  const rutas = (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/catalogo" element={<Catalogo />} />
      <Route path="/producto/:id" element={<DetalleProducto />} />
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
      {!enAdmin && !enAuth && <BarraNavegacion />}

      {enAdmin ? (
        <div className="admin-host">{rutas}</div>
      ) : enAuth ? (
        <main className="auth-host">{rutas}</main>
      ) : (
        <main className="contenido">{rutas}</main>
      )}

      {!enAdmin && !enAuth && <Footer />}
      {!enAdmin && !enAuth && <AvisoCarrito />}
    </div>
  )
}
