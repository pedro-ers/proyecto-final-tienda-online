import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Perfil() {
  const { usuario, esAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const cerrarSesion = () => {
    logout()
    // Cierre de sesión explícito: no depende de que RutaProtegida
    // reaccione al cambio de estado.
    navigate('/login', { replace: true })
  }

  return (
    <section className="panel">
      <h1>Mi perfil</h1>
      <p className="panel-texto">
        Datos públicos devueltos por el backend después del login.
      </p>

      <dl className="datos">
        <div>
          <dt>Nombre</dt>
          <dd>{usuario.nombre}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{usuario.email}</dd>
        </div>
        <div>
          <dt>Rol</dt>
          <dd>
            <span className={`badge badge-${usuario.rol}`}>{usuario.rol}</span>
          </dd>
        </div>
        <div>
          <dt>Fecha de registro</dt>
          <dd>
            {usuario.fechaRegistro
              ? new Date(usuario.fechaRegistro).toLocaleDateString('es')
              : '—'}
          </dd>
        </div>
      </dl>

      <div className="acciones">
        {esAdmin && (
          <Link className="btn btn-secundario" to="/admin">
            Ir al panel
          </Link>
        )}
        <button className="btn btn-peligro" onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </div>
    </section>
  )
}
