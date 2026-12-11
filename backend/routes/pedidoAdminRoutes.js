const express = require('express');
const { crearListarPedidos, crearActualizarEstadoPedido } = require('../controllers/pedidoAdminController');
const authMiddleware = require('../middlewares/authMiddleware');
const soloRol = require('../middlewares/rolMiddleware');

const crearPedidoAdminRouter = (Pedido) => {
    const router = express.Router();

    router.get('/', authMiddleware, soloRol('admin'), crearListarPedidos(Pedido));
    router.put('/:id/estado', authMiddleware, soloRol('admin'), crearActualizarEstadoPedido(Pedido));

    return router;
};

module.exports = crearPedidoAdminRouter;
