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
        Frontend en React conectado al backend Express. El catálogo, el carrito y
        los pedidos se irán integrando en las siguientes etapas.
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

      <div className="tarjetas">
        <article className="tarjeta">
          <h2>Autenticación</h2>
          <p>Registro, login y JWT integrados con Express.</p>
        </article>
        <article className="tarjeta">
          <h2>Catálogo</h2>
          <p>Pendiente de integrar por el Integrante 2.</p>
        </article>
        <article className="tarjeta">
          <h2>Pedidos</h2>
          <p>Pendiente de integrar por los Integrantes 3 y 4.</p>
        </article>
      </div>
    </section>
  )
}
