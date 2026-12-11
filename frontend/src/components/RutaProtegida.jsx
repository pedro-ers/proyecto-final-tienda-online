import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Protege rutas en el cliente. Si se indica un rol, también lo valida.
// La seguridad real la aplica el backend con authMiddleware/rolMiddleware.
export default function RutaProtegida({ children, rol }) {
  const { usuario } = useAuth()
  const location = useLocation()

  if (!usuario) {
    // Guarda la ruta de destino para volver después del login.
    return (
      <Navigate
        to="/login"
        replace
        state={{ desde: `${location.pathname}${location.search}` }}
      />
    )
  }

  if (rol && usuario.rol !== rol) {
    return <Navigate to="/" replace />
  }

  return children
}
