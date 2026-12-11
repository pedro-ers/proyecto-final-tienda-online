// ============================================
// RUTAS DE PEDIDOS DEL CLIENTE
// ============================================

const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const { crearPedido, misPedidos } = require('../controllers/pedidoController');

const router = express.Router();

// POST /pedidos  (requiere token)
router.post('/', authMiddleware, crearPedido);

// GET /pedidos/mis-pedidos  (requiere token)
router.get('/mis-pedidos', authMiddleware, misPedidos);

module.exports = router;
