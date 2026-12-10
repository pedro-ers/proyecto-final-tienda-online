const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productoController');

// Rutas públicas de consulta
router.get('/', ctrl.listar);
router.get('/categorias', ctrl.categorias); // siempre antes de '/:id'
router.get('/:id', ctrl.obtener);

// TODO(persona 2): agregar POST, PUT y DELETE protegidos con
// authMiddleware y rolMiddleware cuando (persona 1) pedro los tenga en la rama principal.

module.exports = router;