// ============================================================
// SEED DE USUARIOS DE PRUEBA
// ------------------------------------------------------------
// Crea o actualiza ÚNICAMENTE estos dos usuarios:
//   - admin@tienda.com    / admin123    / rol admin
//   - cliente@tienda.com  / cliente123  / rol cliente
//
// No borra ningún usuario (los productos sí se reemplazan, ver
// bloque de productos). Si un email ya existe, actualiza sus
// datos para garantizar que las credenciales documentadas
// funcionen siempre.
//
// Uso:
//   npm run seed
// ============================================================

require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Usuario = require('./models/Usuario');
const Producto = require('./models/Producto');

// Mismas rondas que usa authController.js para no introducir
// hashes con coste distinto.
const SALT_ROUNDS = 10;

// Datos de prueba acordados. Las contraseñas solo viven aquí
// en texto plano; en la base de datos se guarda su hash.
const USUARIOS = [
    {
        nombre: 'Administrador',
        email: 'admin@tienda.com',
        password: 'admin123',
        rol: 'admin'
    },
    {
        nombre: 'Cliente Prueba',
        email: 'cliente@tienda.com',
        password: 'cliente123',
        rol: 'cliente'
    }
];

// Crea el usuario o, si el email ya existe, actualiza nombre,
// contraseña y rol. Devuelve la acción realizada para el log.
const guardarUsuario = async (datos) => {
    // Hashear SIEMPRE antes de guardar. Nunca texto plano.
    const passwordHash = await bcrypt.hash(datos.password, SALT_ROUNDS);

    const existente = await Usuario.findOne({ email: datos.email });

    if (existente) {
        existente.nombre = datos.nombre;
        existente.password = passwordHash;
        existente.rol = datos.rol;
        await existente.save();
        return 'actualizado';
    }

    await Usuario.create({
        nombre: datos.nombre,
        email: datos.email,
        password: passwordHash,
        rol: datos.rol
    });
    return 'creado';
};

// ============================================================
// BLOQUE DE PRODUCTOS (integrante 2)
// ============================================================

// Las fotos están en backend/uploads/.
const PRODUCTOS = [
    {
        nombre: 'Mouse Gamer',
        descripcion: 'Mouse óptico para gaming con diseño ergonómico y botones programables.',
        precio: 2495,
        categoria: 'perifericos',
        stock: 20,
        imagen: 'uploads/mouse-gamer.jpg'
    },
    {
        nombre: 'Teclado Mecánico',
        descripcion: 'Teclado mecánico con iluminación RGB y teclas diseñadas para videojuegos.',
        precio: 3850,
        categoria: 'perifericos',
        stock: 15,
        imagen: 'uploads/teclado-mecanico.jpg'
    },
    {
        nombre: 'Audífonos Gaming',
        descripcion: 'Audífonos con sonido envolvente, micrófono integrado y almohadillas acolchadas.',
        precio: 2200,
        categoria: 'perifericos',
        stock: 18,
        imagen: 'uploads/audifonos-gaming.jpg'
    },
    {
        nombre: 'Tarjeta Gráfica',
        descripcion: 'Tarjeta gráfica dedicada para videojuegos y aplicaciones de alto rendimiento.',
        precio: 18500,
        categoria: 'componentes',
        stock: 5,
        imagen: 'uploads/tarjeta-grafica.jpg'
    },
    {
        nombre: 'SSD 1 TB',
        descripcion: 'Unidad de almacenamiento de estado sólido NVMe de 1 TB.',
        precio: 4500,
        categoria: 'componentes',
        stock: 12,
        imagen: 'uploads/ssd-1tb.jpg'
    },
    {
        nombre: 'Memoria RAM 16 GB',
        descripcion: 'Módulo de memoria RAM DDR4 de 16 GB para computadoras de escritorio.',
        precio: 3200,
        categoria: 'componentes',
        stock: 10,
        imagen: 'uploads/memoria-ram.jpg'
    }
];

// Borra los productos anteriores para no duplicarlos y crea los nuevos.
const sembrarProductos = async () => {
    await Producto.deleteMany({});
    const creados = await Producto.insertMany(PRODUCTOS);
    console.log(`- ${creados.length} productos creados`);
};

const ejecutarSeed = async () => {
    if (!process.env.MONGODB_URI) {
        console.error('Error: la variable MONGODB_URI no está definida en el archivo .env');
        process.exitCode = 1;
        return;
    }

    try {
        // Reutiliza la misma URI y el mismo modelo que la API.
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB conectado para el seed');

        for (const usuario of USUARIOS) {
            const accion = await guardarUsuario(usuario);
            console.log(`- ${usuario.email} (${usuario.rol}): ${accion}`);
        }

        await sembrarProductos();

        console.log('Seed completado. No se borró ningún usuario.');
        console.log('Credenciales: admin@tienda.com / admin123 y cliente@tienda.com / cliente123');

    } catch (error) {
        if (error.code === 11000) {
            console.error('Error: ya existe un usuario con ese email (índice único).');
        } else {
            console.error('Error al ejecutar el seed:', error.message);
        }
        process.exitCode = 1;

    } finally {
        // Cerrar siempre, tanto si funcionó como si falló.
        await mongoose.connection.close();
        console.log('Conexión a MongoDB cerrada');
    }
};

ejecutarSeed();
