export const demostracion = import.meta.env.DEV && new URLSearchParams(location.search).get('demo') === '1';

export async function cargarRegistros(seccion) {
    if (demostracion) {
        const datos = await import('./demostracion.js');
        return { disponible: true, registros: datos[seccion] };
    }

    return { disponible: false, registros: [] };
}
