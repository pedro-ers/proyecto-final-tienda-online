// ============================================
// IMPORTACIÓN DE DEPENDENCIAS
// ============================================

require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const { conectarDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const pedidoRoutes = require('./routes/pedidoRoutes');
const crearPedidoAdminRouter = require('./routes/pedidoAdminRoutes');
const Pedido = require('./models/Pedido');
const sesionAdminRoutes = require('./routes/sesionAdminRoutes');
const productoRoutes = require('./routes/productoRoutes');
const Pedido = require('./models/Pedido');

// ============================================
// CONFIGURACIÓN INICIAL
// ============================================

const app = express();

const PORT = process.env.PORT || 3000;

// Oculta la cabecera que revela que el servidor usa Express.
app.disable('x-powered-by');

// ============================================
// MIDDLEWARES GLOBALES
// ============================================

// Permite recibir solicitudes con contenido JSON.
app.use(express.json());

// Permite solicitudes desde otros orígenes (frontend React + Vite).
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

// Pedidos del administrador (GET /pedidos y PUT /pedidos/:id/estado).
// Se monta antes que el router del cliente, pero sus rutas no se
// solapan: el cliente usa POST / y GET /mis-pedidos.
app.use('/pedidos', crearPedidoAdminRouter(Pedido));

// Pedidos del cliente (POST /pedidos y GET /pedidos/mis-pedidos).
app.use('/pedidos', pedidoRoutes);

// Rutas de pedidos del admin: GET /pedidos y PUT /pedidos/:id/estado.
app.use('/pedidos', crearPedidoAdminRouter(Pedido));

// Rutas de productos.
app.use('/productos', productoRoutes);

// ============================================
// MANEJO DE RUTAS Y ERRORES
// ============================================

// Cualquier ruta desconocida responde en JSON, igual que la API.
app.use((req, res) => {
    res.status(404).json({
        mensaje: 'Ruta no encontrada'
    });
});

// Manejador central de errores. Evita devolver HTML o detalles
// internos cuando falla el parseo del JSON o algo inesperado.
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            mensaje: 'JSON inválido en el cuerpo de la solicitud'
        });
    }

    console.error('Error no controlado:', error);
    return res.status(500).json({
        mensaje: 'Error interno del servidor'
    });
});

// ============================================
// CONEXIÓN A MONGODB E INICIO DEL SERVIDOR
// ============================================

const iniciarServidor = async () => {
    try {
        // Validar variables críticas antes de conectar con MongoDB.
        const obligatorias = ['MONGODB_URI', 'JWT_SECRET'];
        const faltantes = obligatorias.filter((clave) => !process.env[clave]);

        if (faltantes.length > 0) {
            throw new Error(
                `Faltan variables obligatorias en el archivo .env: ${faltantes.join(', ')}`
            );
        }

        // Único punto de conexión, compartido con el seed.
        await conectarDB();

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
