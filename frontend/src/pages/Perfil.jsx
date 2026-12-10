import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Perfil() {
  const { usuario, logout } = useAuth()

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
        <Link className="btn btn-secundario" to="/">
          Volver al inicio
        </Link>
        <button className="btn btn-peligro" onClick={logout}>
          Cerrar sesión
        </button>
      </div>
    </section>
  )
}
