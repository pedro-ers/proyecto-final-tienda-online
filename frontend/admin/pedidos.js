import { pedir } from './api.js';

export function listarPedidos(token) {
    return pedir('/pedidos', { token });
}

export function cambiarEstadoPedido(token, id, estado) {
    return pedir(`/pedidos/${encodeURIComponent(id)}/estado`, { token, metodo: 'PUT', datos: { estado } });
}
