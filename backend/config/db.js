// ============================================================
// CONEXIÓN A MONGODB
// ------------------------------------------------------------
// Único punto de conexión para la API y para el seed. Evita
// duplicar la validación de MONGODB_URI y permite reutilizar la
// conexión si ya está abierta.
// ============================================================

const mongoose = require('mongoose');

// Conecta usando la URI del .env. Lanza un error claro si falta.
const conectarDB = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error('La variable MONGODB_URI no está definida en el archivo .env');
    }

    // 1 = conectado. No se abre una segunda conexión.
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    await mongoose.connect(process.env.MONGODB_URI);
    return mongoose.connection;
};

// Cierra la conexión solo si existe. El seed lo usa al terminar.
const cerrarDB = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
    }
};

module.exports = { conectarDB, cerrarDB };
