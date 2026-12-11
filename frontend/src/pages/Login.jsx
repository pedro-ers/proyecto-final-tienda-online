import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cambiar = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setEnviando(true)

    try {
      await login(form.email.trim(), form.password)
      // Si venías de una ruta protegida (por ejemplo /admin), vuelve allí.
      navigate(location.state?.desde || '/perfil', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="panel">
      <h1>Iniciar sesión</h1>
      <p className="panel-texto">Accede con tu correo y contraseña.</p>

      {location.state?.mensaje && (
        <p className="alerta alerta-exito">{location.state.mensaje}</p>
      )}

      {error && <p className="alerta alerta-error">{error}</p>}

      <form className="formulario" onSubmit={enviar}>
        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={cambiar}
            autoComplete="email"
            required
          />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={cambiar}
            autoComplete="current-password"
            required
          />
        </label>

        <button className="btn btn-primario" type="submit" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p className="panel-pie">
        ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
      </p>
    </section>
  )
}
