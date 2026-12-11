// CONTROLADOR DE PEDIDOS DEL CLIENTE

const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');

// ------------------------------------------------------------
// POST /pedidos
// Body esperado: { items: [{ producto: "<id>", cantidad: 2 }] }
// ------------------------------------------------------------
const crearPedido = async (req, res) => {
    try {
        const { items } = req.body;
        const usuarioId = req.usuario.id;

        // 1. items debe ser un arreglo con al menos un elemento.
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                mensaje: 'El pedido debe incluir al menos un producto'
            });
        }

        let total = 0;
        const itemsPedido = [];
        const productosAActualizar = [];

        // 2. Validar cada item contra MongoDB (NO contra el navegador).
        for (const item of items) {
            const cantidad = Number(item.cantidad);

            if (!item.producto || !Number.isInteger(cantidad) || cantidad < 1) {
                return res.status(400).json({
                    mensaje: 'Cada producto debe tener un id y una cantidad entera mayor que 0'
                });
            }

            // findById lanza CastError si el id no tiene formato válido.
            const producto = await Producto.findById(item.producto);

            if (!producto) {
                return res.status(404).json({
                    mensaje: 'Producto no encontrado'
                });
            }

            // 3. Stock insuficiente -> 400 con mensaje claro.
            if (producto.stock < cantidad) {
                return res.status(400).json({
                    mensaje: `Stock insuficiente para "${producto.nombre}". Disponible: ${producto.stock}`
                });
            }

            // 4. El precio sale de la base de datos, nunca del body.
            total += producto.precio * cantidad;

            // Snapshot: si el precio cambia luego, el historial no cambia.
            itemsPedido.push({
                producto: producto._id,
                nombre: producto.nombre,
                precio: producto.precio,
                cantidad
            });

            productosAActualizar.push({ producto, cantidad });
        }

        // 5. Descontar stock solo cuando TODOS los items son válidos,
        //    para no dejar descuentos a medias si uno falla.
        for (const { producto, cantidad } of productosAActualizar) {
            producto.stock -= cantidad;
            await producto.save();
        }

        // 6. Guardar el pedido.
        const pedido = await Pedido.create({
            usuario: usuarioId,
            items: itemsPedido,
            total
        });

        return res.status(201).json({
            mensaje: 'Pedido realizado correctamente',
            pedido
        });

    } catch (error) {
        // Id de producto con formato inválido
        if (error.name === 'CastError') {
            return res.status(400).json({
                mensaje: 'Id de producto inválido'
            });
        }

        console.error('Error en crearPedido:', error.message);
        return res.status(500).json({
            mensaje: 'Error interno del servidor'
        });
    }
};

// ------------------------------------------------------------
// GET /pedidos/mis-pedidos
// Filtra por el id del token: cada cliente ve solo lo suyo.
// ------------------------------------------------------------
const misPedidos = async (req, res) => {
    try {
        const pedidos = await Pedido.find({ usuario: req.usuario.id })
            .sort({ fecha: -1 });

        return res.status(200).json({ pedidos });

    } catch (error) {
        console.error('Error en misPedidos:', error.message);
        return res.status(500).json({
            mensaje: 'Error interno del servidor'
        });
    }
};

module.exports = { crearPedido, misPedidos };
