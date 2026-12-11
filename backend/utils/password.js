// ============================================================
// UTILIDAD DE CONTRASEÑAS
// ------------------------------------------------------------
// Centraliza el hashing para que el controlador de registro y el
// seed usen exactamente las mismas rondas de bcrypt. Así no hay
// dos implementaciones que puedan quedar desincronizadas.
// ============================================================

const bcrypt = require('bcryptjs');

// 10 rondas: estándar para un proyecto académico.
const SALT_ROUNDS = 10;

// Devuelve el hash de una contraseña en texto plano.
const hashearPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

module.exports = { SALT_ROUNDS, hashearPassword };
