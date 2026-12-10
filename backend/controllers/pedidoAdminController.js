const { isObjectIdOrHexString } = require('mongoose');

const ESTADOS_PERMITIDOS = ['pendiente', 'enviado', 'entregado'];

const obtenerIdReferencia = (referencia) => {
    const id = referencia?._id ?? referencia;
    return typeof id === 'object' && id !== null ? id.toHexString?.() : id;
};

const datosPublicosPedido = ({ _id, usuario, items, total, estado, fecha }) => ({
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
});

const crearListarPedidos = (Pedido) => async (req, res) => {
    try {
        const pedidos = await Pedido.find({});
        return res.status(200).json(pedidos.map(datosPublicosPedido));
    } catch {
        return res.status(500).json({
            mensaje: 'No se pudieron consultar los pedidos'
        });
    }
};

const crearActualizarEstadoPedido = (Pedido) => async (req, res) => {
    const { id } = req.params;
    const estado = req.body?.estado;

    if (!isObjectIdOrHexString(id)) {
        return res.status(400).json({ mensaje: 'El identificador del pedido no es válido' });
    }

    if (!ESTADOS_PERMITIDOS.includes(estado)) {
        return res.status(400).json({ mensaje: 'El estado debe ser pendiente, enviado o entregado' });
    }

    try {
        const pedido = await Pedido.findByIdAndUpdate(
            id,
            { $set: { estado } },
            { returnDocument: 'after', runValidators: true, timestamps: false }
        );

        if (!pedido) {
            return res.status(404).json({ mensaje: 'Pedido no encontrado' });
        }

        return res.status(200).json(datosPublicosPedido(pedido));
    } catch {
        return res.status(500).json({ mensaje: 'No se pudo actualizar el estado del pedido' });
    }
};

module.exports = { crearListarPedidos, crearActualizarEstadoPedido };
