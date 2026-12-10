const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const soloRol = require('../middlewares/rolMiddleware');

const router = express.Router();

router.get('/sesion', authMiddleware, soloRol('admin'), (req, res) => {
    res.set('Cache-Control', 'no-store');
    return res.json({ usuario: req.usuario });
});

module.exports = router;
