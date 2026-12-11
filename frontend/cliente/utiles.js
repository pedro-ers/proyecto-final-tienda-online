import { urlFotografia } from '../admin/api.js';

export const dinero = (valor) => 'RD$' + Number(valor).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

export const fechaCorta = (valor) => new Date(valor).toLocaleDateString('es-DO', {
    day: 'numeric', month: 'short', year: 'numeric'
});

export const codigoPedido = (pedido) => '#' + pedido._id.slice(-6).toUpperCase();

export const tokenGuardado = () => {
    try { return localStorage.getItem('token'); } catch { return null; }
};

export const irALogin = () => { window.location.href = 'login.html'; };

// Una ruta mal formada no debe romper la pantalla.
export const fotoUrl = (ruta) => {
    try { return ruta ? urlFotografia(ruta) : undefined; } catch { return undefined; }
};
