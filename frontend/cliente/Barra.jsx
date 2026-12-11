import { useState } from 'react';
import { Carrito } from './almacen.js';
import { tokenGuardado } from './utiles.js';

// Barra superior con la misma identidad que el panel admin (NEXO).
// `actual` marca la sección activa: "carrito" o "pedidos".
export function Barra({ actual, unidades = Carrito.unidades() }) {
    const [conSesion] = useState(() => Boolean(tokenGuardado()));

    const cerrarSesion = () => {
        try {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
        } catch { /* sin almacenamiento */ }
        window.location.href = 'login.html';
    };

    const enlace = (clave, href, texto) => (
        <a href={href} aria-current={actual === clave ? 'page' : undefined}>{texto}</a>
    );

    return (
        <header className="barra-cliente">
            <div className="barra-cliente-contenido">
                <a href="../index.html" className="marca-cliente" aria-label="Nexo, inicio">
                    <span className="marca-cliente-signo" aria-hidden="true">N</span>
                    <span>NEXO</span>
                </a>
                <nav className="navegacion-cliente" aria-label="Secciones de la tienda">
                    <a href="../index.html">Catálogo</a>
                    {enlace('carrito', 'carrito.html', unidades > 0 ? `Carrito (${unidades})` : 'Carrito')}
                    {enlace('pedidos', 'mis-pedidos.html', 'Mis pedidos')}
                </nav>
                <button type="button" className="boton boton-sec barra-sesion" onClick={conSesion ? cerrarSesion : () => { window.location.href = 'login.html'; }}>
                    {conSesion ? 'Cerrar sesión' : 'Iniciar sesión'}
                </button>
            </div>
        </header>
    );
}
