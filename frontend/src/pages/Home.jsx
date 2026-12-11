import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Home() {
  const { usuario, logout } = useAuth()

  return (
    <section className="hero">
      <p className="eyebrow">Proyecto Final · Programación Web Full Stack</p>

      <h1>
        Electrónica y gaming,
        <br />
        al siguiente nivel.
      </h1>

      <p className="hero-texto">
        Productos de electrónica y gaming seleccionados para armar el setup que
        buscas.
      </p>

      <div className="acciones">
        {usuario ? (
          <>
            <Link className="btn btn-primario" to="/perfil">
              Ver mi perfil
            </Link>
            <button className="btn btn-secundario" onClick={logout}>
              Cerrar sesión
            </button>
          </>
        ) : (
          <>
            <Link className="btn btn-primario" to="/registro">
              Crear cuenta
            </Link>
            <Link className="btn btn-secundario" to="/login">
              Iniciar sesión
            </Link>
          </>
        )}
      </div>
    </section>
  )
}
