// ============================================
// PANTALLA DE AUTENTICACIÓN
// ============================================
// Un único panel dividido en dos zonas: formulario a la izquierda e
// imagen a la derecha. Se usa tanto en /login como en /registro; el
// modo llega por prop y los enlaces cambian de ruta sin recargar.
//
// La autenticación real la resuelven AuthContext y los servicios:
// aquí solo se recogen los datos, se muestran errores y se navega.

import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import banner from '../assets/images/auth-banner.png'
import './PantallaAutenticacion.css'

// Iconos discretos en SVG para no añadir dependencias.
function IconoCorreo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  )
}

function IconoUsuario() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </svg>
  )
}

function IconoCandado() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="4" y="10" width="16" height="10" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function IconoOjo({ abierto = true }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {abierto ? (
        <>
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.2 3.9" />
          <path d="M6.5 6.8A17 17 0 0 0 2.5 12S6 18 12 18a9.7 9.7 0 0 0 4.3-1" />
        </>
      )}
    </svg>
  )
}

export default function PantallaAutenticacion({ modo = 'login' }) {
  const esLogin = modo === 'login'
  const { login, registrar } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ nombre: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [verPassword, setVerPassword] = useState(false)

  const cambiar = (evento) => {
    const { name, value } = evento.target
    setForm((actual) => ({ ...actual, [name]: value }))
    if (error) setError('')
  }

  const enviar = async (evento) => {
    evento.preventDefault()
    setError('')

    // Defensa extra además del minLength del input.
    if (!esLogin && form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    setEnviando(true)

    try {
      if (esLogin) {
        const usuario = await login(form.email.trim(), form.password)
        // Respeta la ruta de origen y el rol del usuario.
        const destino =
          location.state?.desde ||
          (usuario.rol === 'admin' ? '/admin' : '/perfil')
        navigate(destino, { replace: true })
      } else {
        await registrar(form.nombre.trim(), form.email.trim(), form.password)
        // El registro no inicia sesión: se vuelve al login con aviso.
        navigate('/login', {
          replace: true,
          state: {
            mensaje: 'Cuenta creada. Ya puedes iniciar sesión.',
            desde: location.state?.desde,
          },
        })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  let textoBoton = esLogin ? 'Iniciar sesión' : 'Crear cuenta'
  if (enviando) textoBoton = esLogin ? 'Entrando…' : 'Creando cuenta…'

  return (
    <section className="auth-pantalla">
      <div className="auth-panel">
        <header className="auth-barra">
          <Link
            className="auth-marca"
            to="/login"
            aria-label="NEXO, ir al inicio de sesión"
          >
            <span className="auth-marca-icono" aria-hidden="true">
              ▲
            </span>
            <span>NEXO</span>
          </Link>

          <nav className="auth-nav" aria-label="Navegación principal">
            <NavLink to="/login">Iniciar sesión</NavLink>
            <NavLink to="/registro">Crear cuenta</NavLink>
          </nav>
        </header>

        <div className="auth-contenido">
          <section className="auth-formulario" aria-labelledby="auth-titulo">
            <p className="auth-eyebrow">
              {esLogin ? 'Bienvenido de nuevo' : 'Únete a NEXO'}
            </p>
            <h1 className="auth-titulo" id="auth-titulo">
              {esLogin ? 'Inicia sesión' : 'Crea tu cuenta'}
            </h1>
            <p className="auth-subtitulo">
              {esLogin
                ? 'Accede para continuar con tus compras y pedidos.'
                : 'Crea tu cuenta de cliente y empieza a comprar.'}
            </p>

            {!error && location.state?.mensaje && (
              <p className="auth-alerta auth-alerta-exito" role="status">
                {location.state.mensaje}
              </p>
            )}

            {error && (
              <p className="auth-alerta auth-alerta-error" role="alert">
                {error}
              </p>
            )}

            <form className="auth-form" onSubmit={enviar}>
              {!esLogin && (
                <div className="auth-campo">
                  <label htmlFor="auth-nombre">Nombre</label>
                  <div className="auth-control">
                    <IconoUsuario />
                    <input
                      id="auth-nombre"
                      name="nombre"
                      type="text"
                      value={form.nombre}
                      onChange={cambiar}
                      autoComplete="name"
                      minLength={2}
                      maxLength={100}
                      placeholder="Tu nombre"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="auth-campo">
                <label htmlFor="auth-email">Correo electrónico</label>
                <div className="auth-control">
                  <IconoCorreo />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={cambiar}
                    autoComplete="email"
                    inputMode="email"
                    placeholder="tu@correo.com"
                    required
                  />
                </div>
              </div>

              <div className="auth-campo">
                <label htmlFor="auth-password">Contraseña</label>
                <div className="auth-control auth-control--password">
                  <IconoCandado />
                  <input
                    id="auth-password"
                    name="password"
                    type={verPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={cambiar}
                    autoComplete={esLogin ? 'current-password' : 'new-password'}
                    minLength={esLogin ? undefined : 6}
                    placeholder={
                      esLogin ? 'Tu contraseña' : 'Mínimo 6 caracteres'
                    }
                    required
                  />
                  <button
                    type="button"
                    className="auth-ojo"
                    onClick={() => setVerPassword((valor) => !valor)}
                    aria-label={
                      verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    aria-pressed={verPassword}
                  >
                    <IconoOjo abierto={!verPassword} />
                  </button>
                </div>
              </div>

              <button className="auth-boton" type="submit" disabled={enviando}>
                {textoBoton}
              </button>
            </form>

            <p className="auth-alternar">
              {esLogin ? (
                <>
                  ¿No tienes una cuenta?{' '}
                  <Link to="/registro" state={{ desde: location.state?.desde }}>
                    Regístrate
                  </Link>
                </>
              ) : (
                <>
                  ¿Ya tienes una cuenta?{' '}
                  <Link to="/login" state={{ desde: location.state?.desde }}>
                    Inicia sesión
                  </Link>
                </>
              )}
            </p>
          </section>

          <aside
            className="auth-visual"
            style={{ backgroundImage: `url(${banner})` }}
            aria-hidden="true"
          >
            <div className="auth-visual-texto">
              <p className="auth-visual-eyebrow">NEXO · Electrónica y gaming</p>
              <p className="auth-visual-frase">
                Tu próximo setup empieza aquí.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
