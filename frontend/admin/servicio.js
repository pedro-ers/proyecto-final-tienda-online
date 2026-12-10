import { listarPedidos } from './pedidos.js';
import { listarProductos } from './productos.js';

export const demostracion = import.meta.env.DEV && new URLSearchParams(location.search).get('demo') === '1';

export async function cargarRegistros(seccion, token) {
    if (demostracion) {
        const datos = await import('./demostracion.js');
        return { disponible: true, registros: datos[seccion] };
    }

    try {
        const listar = seccion === 'productos' ? listarProductos : listarPedidos;
        return { disponible: true, registros: await listar(token) };
    } catch (error) {
        if (error.codigo === 404 && !error.respuestaJson) return { disponible: false, registros: [] };
        throw error;
    }
}
