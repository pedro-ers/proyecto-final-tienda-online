import { useState } from 'react'
import { apiFetch } from '../api/client'
import { AuthContext } from './useAuth'

// Lee el usuario guardado en localStorage de forma segura.
function leerUsuarioGuardado() {
  try {
    const guardado = localStorage.getItem('usuario')
    return guardado ? JSON.parse(guardado) : null
  } catch {
    localStorage.removeItem('usuario')
    localStorage.removeItem('token')
    return null
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerUsuarioGuardado)

  const guardarSesion = (token, usuarioLogueado) => {
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify(usuarioLogueado))
    setUsuario(usuarioLogueado)
  }

  // POST /auth/login -> { token, usuario }
  const login = async (email, password) => {
    const datos = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    guardarSesion(datos.token, datos.usuario)
    return datos.usuario
  }

  // POST /auth/registro -> { mensaje, usuario }
  const registrar = async (nombre, email, password) => {
    return apiFetch('/auth/registro', {
      method: 'POST',
      body: JSON.stringify({ nombre, email, password }),
    })
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    setUsuario(null)
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        estaAutenticado: Boolean(usuario),
        esAdmin: usuario?.rol === 'admin',
        login,
        registrar,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
