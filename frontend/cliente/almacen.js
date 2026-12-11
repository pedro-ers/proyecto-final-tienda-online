// ============================================================
// ALMACÉN DEL CARRITO (Integrante 3)
// ------------------------------------------------------------
// Guarda el carrito en localStorage (clave "carrito"). El catálogo
// y el detalle del producto (Integrante 2) lo usan así:
//
//     import { Carrito } from '../cliente/almacen.js';
//     Carrito.agregar(producto);   // producto = objeto de GET /productos
//
// Devuelve false si no hay stock suficiente.
// ============================================================

const CLAVE = 'carrito';

const guardar = (items) => {
    try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
};

export const Carrito = {
    leer() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE));
            return Array.isArray(datos) ? datos : [];
        } catch {
            return [];
        }
    },

    agregar(producto, cantidad = 1) {
        const id = producto._id || producto.id;
        const stock = Number(producto.stock);
        const items = this.leer();
        const existente = items.find((item) => item.id === id);
        const nueva = (existente ? existente.cantidad : 0) + cantidad;

        if (!id || !(stock >= 1) || nueva > stock) return false;

        if (existente) {
            existente.cantidad = nueva;
            existente.stock = stock;
        } else {
            items.push({
                id,
                nombre: producto.nombre,
                precio: Number(producto.precio),
                imagen: producto.imagen,
                stock,
                cantidad
            });
        }
        guardar(items);
        return true;
    },

    cambiarCantidad(id, delta) {
        const items = this.leer();
        const item = items.find((i) => i.id === id);
        if (!item) return;
        item.cantidad = Math.min(Math.max(item.cantidad + delta, 1), item.stock);
        guardar(items);
    },

    quitar(id) {
        guardar(this.leer().filter((item) => item.id !== id));
    },

    vaciar() {
        guardar([]);
    },

    // Solo para mostrar: el servidor recalcula el total con los precios de MongoDB.
    total() {
        return this.leer().reduce((suma, i) => suma + i.precio * i.cantidad, 0);
    },

    unidades() {
        return this.leer().reduce((suma, i) => suma + i.cantidad, 0);
    }
};
