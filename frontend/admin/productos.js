import { pedir, urlFotografia } from './api.js';

const baseProductos = import.meta.env.VITE_PRODUCTOS_RUTA || '/productos';

function adaptarProducto({ _id, nombre, descripcion, precio, categoria, stock, imagen }) {
    const url = imagen && urlFotografia(imagen);
    return { id: _id, nombre, descripcion, precio, categoria, stock, imagen: url ? { url } : undefined };
}

export async function listarProductos(token) {
    const { data } = await pedir(baseProductos, { token });
    return data.map(adaptarProducto);
}

export async function guardarProducto(token, id, campos, archivo) {
    const datos = new FormData();
    for (const nombre of ['nombre', 'descripcion', 'precio', 'categoria', 'stock']) {
        datos.append(nombre, campos.get(nombre));
    }
    if (archivo) datos.append('imagen', archivo);

    const ruta = id ? `${baseProductos}/${encodeURIComponent(id)}` : baseProductos;
    const respuesta = await pedir(ruta, { token, metodo: id ? 'PUT' : 'POST', datos });
    const mensaje = respuesta.mensaje || (id ? 'Producto actualizado' : 'Producto creado');
    return { registro: adaptarProducto(respuesta.data), mensaje };
}

export function eliminarProducto(token, id) {
    return pedir(`${baseProductos}/${encodeURIComponent(id)}`, { token, metodo: 'DELETE' });
}
