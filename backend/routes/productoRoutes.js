const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productoController');
const authMiddleware = require('../middlewares/authMiddleware');
const soloRol = require('../middlewares/rolMiddleware');
const subirImagen = require('../middlewares/uploadMiddleware');

// Rutas públicas de consulta
router.get('/', ctrl.listar);
router.get('/categorias', ctrl.categorias); // siempre antes de '/:id'
router.get('/:id', ctrl.obtener);

// Solo admin. La foto se sube después de validar el token.
router.post('/', authMiddleware, soloRol('admin'), subirImagen, ctrl.crear);
router.put('/:id', authMiddleware, soloRol('admin'), subirImagen, ctrl.actualizar);
router.delete('/:id', authMiddleware, soloRol('admin'), ctrl.eliminar);

module.exports = router;
