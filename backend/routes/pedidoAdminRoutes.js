const express = require('express');
const { crearListarPedidos } = require('../controllers/pedidoAdminController');
const authMiddleware = require('../middlewares/authMiddleware');
const soloRol = require('../middlewares/rolMiddleware');

const crearPedidoAdminRouter = (Pedido) => {
    const router = express.Router();

    router.get('/', authMiddleware, soloRol('admin'), crearListarPedidos(Pedido));

    return router;
};

module.exports = crearPedidoAdminRouter;
