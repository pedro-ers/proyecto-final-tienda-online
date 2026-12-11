// CONTROLADOR DE PEDIDOS DEL CLIENTE

const mongoose = require('mongoose');
const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');

// Devuelve al inventario los descuentos ya aplicados. Se usa como
// compensación manual: si un producto posterior no alcanza o si falla
// el guardado del pedido, el stock no debe quedar rebajado.
const revertirDescuentos = async (descuentos) => {
    // Se extraen de la lista para que una segunda llamada no reponga
    // dos veces el mismo stock.
    const pendientes = descuentos.splice(0);

    for (const { id, cantidad } of pendientes) {
        try {
            await Producto.updateOne(
                { _id: id },
                { $inc: { stock: cantidad } }
            );
        } catch (error) {
            // No se relanza: el error original es el que se responde.
            console.error(`No se pudo revertir el stock de ${id}:`, error.message);
        }
    }
};

// ------------------------------------------------------------
// POST /pedidos
// Body esperado: { items: [{ producto: "<id>", cantidad: 2 }] }
// ------------------------------------------------------------
const crearPedido = async (req, res) => {
    const descuentos = [];

    try {
        const { items } = req.body;
        const usuarioId = req.usuario.id;

        // 1. items debe ser un arreglo con al menos un elemento.
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                mensaje: 'El pedido debe incluir al menos un producto'
            });
        }

        // 2. Validar la forma de cada item y fusionar los repetidos
        //    sumando sus cantidades ANTES de tocar el stock.
        const cantidadesPorProducto = new Map();

        for (const item of items) {
            const cantidad = Number(item && item.cantidad);

            if (!item || !item.producto || !Number.isInteger(cantidad) || cantidad < 1) {
                return res.status(400).json({
                    mensaje: 'Cada producto debe tener un id y una cantidad entera mayor que 0'
                });
            }

            if (!mongoose.Types.ObjectId.isValid(item.producto)) {
                return res.status(400).json({
                    mensaje: 'Id de producto inválido'
                });
            }

            const id = String(item.producto);
            cantidadesPorProducto.set(id, (cantidadesPorProducto.get(id) || 0) + cantidad);
        }

        let total = 0;
        const itemsPedido = [];

        // 3. Descontar stock de forma atómica por producto. El filtro
        //    incluye stock >= cantidad, así dos compras simultáneas no
        //    pueden llevarse la misma unidad.
        for (const [id, cantidad] of cantidadesPorProducto) {
            const producto = await Producto.findOneAndUpdate(
                { _id: id, stock: { $gte: cantidad } },
                { $inc: { stock: -cantidad } },
                { new: true }
            );

            if (!producto) {
                // Deshacer lo ya descontado antes de responder.
                await revertirDescuentos(descuentos);

                // Distinguir producto inexistente (404) de stock insuficiente (400).
                const existente = await Producto.findById(id);

                if (!existente) {
                    return res.status(404).json({
                        mensaje: 'Producto no encontrado'
                    });
                }

                return res.status(400).json({
                    mensaje: `Stock insuficiente para "${existente.nombre}". Disponible: ${existente.stock}`
                });
            }

            descuentos.push({ id, cantidad });

            // 4. Nombre, precio y total salen del documento de MongoDB,
            //    nunca de los datos enviados por el navegador.
            total += producto.precio * cantidad;

            // Snapshot: si el precio cambia luego, el historial no cambia.
            itemsPedido.push({
                producto: producto._id,
                nombre: producto.nombre,
                precio: producto.precio,
                cantidad
            });
        }

        // 5. Guardar el pedido. Si falla, se revierte todo el stock.
        let pedido;
        try {
            pedido = await Pedido.create({
                usuario: usuarioId,
                items: itemsPedido,
                total
            });
        } catch (error) {
            await revertirDescuentos(descuentos);
            console.error('Error en crearPedido:', error.message);
            return res.status(500).json({
                mensaje: 'Error interno del servidor'
            });
        }

        return res.status(201).json({
            mensaje: 'Pedido realizado correctamente',
            pedido
        });

    } catch (error) {
        // Cualquier fallo inesperado también repone el stock descontado.
        await revertirDescuentos(descuentos);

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
