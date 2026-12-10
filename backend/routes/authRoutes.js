// ============================================
// RUTAS DE AUTENTICACIÓN
// ============================================

const express = require('express');
const { registro, login } = require('../controllers/authController');

const router = express.Router();

// POST /auth/registro
router.post('/registro', registro);

// POST /auth/login
router.post('/login', login);

module.exports = router;
