const monogoose = require('mongoose');

// Definición del esquema de pedido
const pedidoSchema = new monogoose.Schema({
    productos: [{
        producto: {
            type: monogoose.Schema.Types.ObjectId,
            ref: 'Producto',
            required: [true, 'El producto es obligatorio']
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
    total: {
        type: Number,
        required: [true, 'El total es obligatorio'],
        min: [0, 'El total no puede ser negativo']
    },
    estado: {
        type: String,
        enum: ['pendiente', 'procesando', 'completado', 'cancelado'],
        default: 'pendiente'
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    }
})

module.exports = monogoose.model('Pedido', pedidoSchema);
