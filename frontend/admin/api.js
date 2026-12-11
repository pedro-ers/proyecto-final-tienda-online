const base = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:3000' : location.origin)).replace(/\/+$/, '');

export const rechazoSesion = 'nexo:sesion-rechazada';

export class ErrorApi extends Error {
    constructor(mensaje, codigo, respuestaJson = false) {
        super(mensaje);
        this.codigo = codigo;
        this.respuestaJson = respuestaJson;
    }
}

export async function pedir(ruta, { token, metodo = 'GET', datos, validarSesion = true } = {}) {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    let body = datos;
    if (datos !== undefined && !(datos instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(datos);
    }

    let respuesta;
    try {
        respuesta = await fetch(`${base}${ruta}`, { method: metodo, headers, body });
    } catch {
        throw new ErrorApi('No se pudo conectar con la API.', 0);
    }

    const json = respuesta.headers.get('content-type')?.includes('application/json');
    const contenido = json ? await respuesta.json() : null;
    if (!respuesta.ok) {
        if (token && validarSesion && [401, 403].includes(respuesta.status)) {
            window.dispatchEvent(new CustomEvent(rechazoSesion, { detail: { token, codigo: respuesta.status } }));
        }
        throw new ErrorApi(contenido?.mensaje || contenido?.message || `La API respondió con HTTP ${respuesta.status}.`, respuesta.status, json);
    }

    if (!json) throw new ErrorApi('La API devolvió una respuesta inesperada.', respuesta.status);
    return contenido;
}

export function urlFotografia(ruta) {
    const url = new URL(ruta, `${base}/`);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
}
