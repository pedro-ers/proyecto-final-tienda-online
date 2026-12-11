import { useCallback, useEffect, useState } from 'react'
import { EVENTO_SESION_EXPIRADA } from '../services/api'
import {
  login as loginServicio,
  obtenerSesion,
  registrar as registrarServicio,
} from '../services/autenticacion'
import { AuthContext } from './useAuth'

// Lee la sesión guardada de forma segura.
// Sin token no hay sesión: se descarta cualquier usuario huérfano.
function leerSesionGuardada() {
  const token = localStorage.getItem('token')

  if (!token) {
    localStorage.removeItem('usuario')
    return { token: null, usuario: null }
  }

  try {
    const guardado = localStorage.getItem('usuario')
    return { token, usuario: guardado ? JSON.parse(guardado) : null }
  } catch {
    localStorage.removeItem('usuario')
    localStorage.removeItem('token')
    return { token: null, usuario: null }
  }
}

export function AuthProvider({ children }) {
  // Usuario y token se guardan juntos para no desincronizarse.
  // Se inicializan desde localStorage para que una recarga no cierre
  // la sesión; después se valida contra el backend.
  const [sesion, setSesion] = useState(leerSesionGuardada)
  const { usuario, token } = sesion

  const guardarSesion = (tokenNuevo, usuarioNuevo) => {
    localStorage.setItem('token', tokenNuevo)
    localStorage.setItem('usuario', JSON.stringify(usuarioNuevo))
    setSesion({ token: tokenNuevo, usuario: usuarioNuevo })
  }

  // Limpia el estado y el almacenamiento. Es estable para poder usarla
  // dentro de efectos sin provocar renders en cascada.
  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    setSesion({ token: null, usuario: null })
  }, [])

  // POST /auth/login -> { token, usuario }
  const login = async (email, password) => {
    const datos = await loginServicio(email, password)
    guardarSesion(datos.token, datos.usuario)
    return datos.usuario
  }

  // POST /auth/registro -> { mensaje, usuario }
  const registrar = (nombre, email, password) =>
    registrarServicio(nombre, email, password)

  // Al arrancar o cambiar el token, se valida contra GET /auth/sesion.
  // Esto restaura el usuario real y detecta tokens vencidos o cuentas
  // eliminadas. Un fallo de red NO borra la sesión guardada.
  useEffect(() => {
    if (!token) return

    let vigente = true

    obtenerSesion()
      .then(({ usuario: usuarioActual }) => {
        if (!vigente) return
        localStorage.setItem('usuario', JSON.stringify(usuarioActual))
        setSesion((actual) => ({ ...actual, usuario: usuarioActual }))
      })
      .catch((error) => {
        if (!vigente || error.status !== 401) return
        logout()
      })

    return () => {
      vigente = false
    }
  }, [token, logout])

  // Si cualquier petición autenticada recibe 401, el cliente HTTP emite
  // este evento y aquí se cierra la sesión de forma automática.
  useEffect(() => {
    window.addEventListener(EVENTO_SESION_EXPIRADA, logout)
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, logout)
  }, [logout])

  // Sincroniza la sesión entre pestañas del mismo navegador.
  useEffect(() => {
    const alCambiarAlmacen = (evento) => {
      if (evento.key !== 'token' && evento.key !== 'usuario') return
      setSesion(leerSesionGuardada())
    }

    window.addEventListener('storage', alCambiarAlmacen)
    return () => window.removeEventListener('storage', alCambiarAlmacen)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        estaAutenticado: Boolean(usuario && token),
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
