import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Protege rutas en el cliente. Si se indica un rol, también lo valida.
// La seguridad real la aplica el backend con authMiddleware/rolMiddleware.
export default function RutaProtegida({ children, rol }) {
  const { usuario } = useAuth()

  if (!usuario) {
    return <Navigate to="/login" replace />
  }

  if (rol && usuario.rol !== rol) {
    return <Navigate to="/" replace />
  }

  return children
}
