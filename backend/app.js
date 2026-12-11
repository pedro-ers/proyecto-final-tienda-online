
// ============================================
// IMPORTACIÓN DE DEPENDENCIAS
// ============================================

require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/authRoutes');
const pedidoRoutes = require('./routes/pedidoRoutes');
const sesionAdminRoutes = require('./routes/sesionAdminRoutes');
const productoRoutes = require('./routes/productoRoutes');


// ============================================
// CONFIGURACIÓN INICIAL
// ============================================

const app = express();

const PORT = process.env.PORT || 3001;

// ============================================
// MIDDLEWARES GLOBALES
// ============================================

// Permite recibir solicitudes con contenido JSON.
app.use(express.json());

// Permite solicitudes desde otros orígenes (frontend).
app.use(cors());

// Permite acceder a las fotografías almacenadas en uploads.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ============================================
// RUTA DE VERIFICACIÓN
// ============================================

// Comprueba que el servidor está funcionando.
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Servidor funcionando correctamente',
        database: mongoose.connection.readyState === 1
            ? 'Conectada'
            : 'Desconectada'
    });
});

// ============================================
// RUTAS DEL PROYECTO
// ============================================

// Rutas de autenticación.
app.use('/auth', authRoutes);
app.use('/admin', sesionAdminRoutes);

// Rutas de pedidos del cliente (mismo estilo que /auth: sin prefijo /api).
app.use('/pedidos', pedidoRoutes);

// Rutas de productos.
app.use('/productos', productoRoutes);

// Rutas pendientes de implementar (sin prefijo /api, según el enunciado):
//
// app.use('/pedidos', pedidoRoutes);
//
// Importar los archivos correspondientes cuando estén creados.

// ============================================
// CONEXIÓN A MONGODB E INICIO DEL SERVIDOR
// ============================================

const iniciarServidor = async () => {
    try {
        // Verificar que exista la URI de conexión.
        if (!process.env.MONGODB_URI) {
            throw new Error('La variable MONGODB_URI no está definida en el archivo .env');
        }

        // Establecer conexión con MongoDB.
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('MongoDB conectado correctamente');

        // Iniciar Express únicamente después de conectar MongoDB.
        app.listen(PORT, () => {
            console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Error al iniciar el servidor:', error.message);

        // Finalizar el proceso si la conexión falla.
        process.exit(1);
    }
};

// Ejecutar el proceso de inicio.
iniciarServidor();
