const obtenerIdReferencia = (referencia) => {
    const id = referencia?._id ?? referencia;
    return typeof id === 'object' && id !== null ? id.toHexString?.() : id;
};

const crearListarPedidos = (Pedido) => async (req, res) => {
    try {
        const pedidos = await Pedido.find({});
        const pedidosPublicos = pedidos.map(({ _id, usuario, items, total, estado, fecha }) => ({
            _id,
            usuario: obtenerIdReferencia(usuario),
            items: items.map(({ producto, nombre, precio, cantidad }) => ({
                producto: obtenerIdReferencia(producto),
                nombre,
                precio,
                cantidad
            })),
            total,
            estado,
            fecha
        }));

        return res.status(200).json(pedidosPublicos);
    } catch {
        return res.status(500).json({
            mensaje: 'No se pudieron consultar los pedidos'
        });
    }
};

module.exports = { crearListarPedidos };
