// ============================================
// SERVICIO DE AUTENTICACIÓN
// ============================================
// Centraliza las llamadas HTTP de autenticación. Los componentes y el
// contexto usan estas funciones y no conocen rutas ni fetch.

import { apiFetch } from './api'

// POST /auth/login
// Body: { email, password }
// Respuesta: { token, usuario }
export function login(email, password) {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

// POST /auth/registro
// Body: { nombre, email, password }
// Respuesta: { mensaje, usuario }
// El backend asigna siempre el rol "cliente": aquí no se envía rol.
export function registrar(nombre, email, password) {
  return apiFetch('/auth/registro', {
    method: 'POST',
    body: JSON.stringify({ nombre, email, password }),
  })
}

// GET /auth/sesion (protegido)
// Permite validar el token guardado y recuperar el usuario real.
// Respuesta: { usuario }
export function obtenerSesion() {
  return apiFetch('/auth/sesion')
}
