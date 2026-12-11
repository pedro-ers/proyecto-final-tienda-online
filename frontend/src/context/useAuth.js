import { createContext, useContext } from 'react'

// Contexto compartido y hook de acceso.
// Se separan del componente AuthProvider para que Vite pueda aplicar
// Fast Refresh sin advertencias.
export const AuthContext = createContext(null)

export function useAuth() {
  const contexto = useContext(AuthContext)

  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }

  return contexto
}
