// ============================================
// RUTAS DE AUTENTICACIÓN
// ============================================

const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const { registro, login, sesion } = require('../controllers/authController');

const router = express.Router();

// POST /auth/registro
router.post('/registro', registro);

// POST /auth/login
router.post('/login', login);

// GET /auth/sesion
// authMiddleware exige un JWT válido antes de llegar al controlador.
router.get('/sesion', authMiddleware, sesion);

module.exports = router;
