const mongoose = require('mongoose');

// Contrato compartido con el panel admin (Integrante 4):
//   _id, usuario, items[{ producto, nombre, precio, cantidad }],
//   total, estado (pendiente | enviado | entregado), fecha.
const pedidoSchema = new mongoose.Schema({
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: [true, 'El usuario es obligatorio']
    },
    items: {
        type: [{
            producto: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Producto',
                required: [true, 'El producto es obligatorio']
            },
            // Copia del momento de la compra: si el admin cambia el
            // nombre o el precio después, el historial no se altera.
            nombre: {
                type: String,
                required: [true, 'El nombre del producto es obligatorio']
            },
            precio: {
                type: Number,
                required: [true, 'El precio es obligatorio'],
                min: [0, 'El precio no puede ser negativo']
            },
            cantidad: {
                type: Number,
                required: [true, 'La cantidad es obligatoria'],
                min: [1, 'La cantidad debe ser al menos 1'],
                validate: {
                    validator: Number.isInteger,
                    message: 'La cantidad debe ser un número entero'
                }
            }
        }],
        validate: {
            validator: (items) => items.length > 0,
            message: 'El pedido debe tener al menos un producto'
        }
    },
    total: {
        type: Number,
        required: [true, 'El total es obligatorio'],
        min: [0, 'El total no puede ser negativo']
    },
    estado: {
        type: String,
        enum: ['pendiente', 'enviado', 'entregado'],
        default: 'pendiente'
    },
    fecha: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Pedido', pedidoSchema);
