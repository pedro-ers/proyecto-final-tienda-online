import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Registro() {
  const { registrar } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ nombre: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cambiar = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')

    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    setEnviando(true)

    try {
      await registrar(form.nombre.trim(), form.email.trim(), form.password)
      navigate('/login', {
        replace: true,
        state: { mensaje: 'Cuenta creada. Ya puedes iniciar sesión.' },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="panel">
      <h1>Crear cuenta</h1>
      <p className="panel-texto">
        El registro siempre crea usuarios con rol <strong>cliente</strong>.
      </p>

      {error && <p className="alerta alerta-error">{error}</p>}

      <form className="formulario" onSubmit={enviar}>
        <label>
          Nombre
          <input
            type="text"
            name="nombre"
            value={form.nombre}
            onChange={cambiar}
            minLength={2}
            maxLength={100}
            autoComplete="name"
            required
          />
        </label>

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
            minLength={6}
            autoComplete="new-password"
            required
          />
        </label>

        <button className="btn btn-primario" type="submit" disabled={enviando}>
          {enviando ? 'Creando cuenta...' : 'Registrarme'}
        </button>
      </form>

      <p className="panel-pie">
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </section>
  )
}
