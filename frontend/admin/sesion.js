import { pedir } from './api.js';

export const tokenGuardado = () => localStorage.getItem('token');

export function cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
}

export async function comprobarSesion(token) {
    const { usuario } = await pedir('/admin/sesion', { token, validarSesion: false });
    return usuario;
}

export async function iniciarSesion(datos) {
    const { token, usuario } = await pedir('/auth/login', { metodo: 'POST', datos });
    await comprobarSesion(token);
    localStorage.setItem('usuario', JSON.stringify(usuario));
    localStorage.setItem('token', token);
    return token;
}

export function venceEn(token) {
    const contenido = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(contenido)).exp * 1000;
}
