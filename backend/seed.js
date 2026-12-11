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

const Usuario = require('./models/Usuario');
const { conectarDB, cerrarDB } = require('./config/db');
const { hashearPassword } = require('./utils/password');
const Producto = require('./models/Producto');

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

// Misma normalización que aplica el modelo y el registro.
const normalizarEmail = (email) => email.trim().toLowerCase();

// Crea el usuario o, si el email ya existe, actualiza nombre,
// contraseña y rol. Devuelve la acción realizada para el log.
const guardarUsuario = async (datos) => {
    // Hashear SIEMPRE antes de guardar. Nunca texto plano.
    const passwordHash = await hashearPassword(datos.password);
    const email = normalizarEmail(datos.email);
    const nombre = datos.nombre.trim();

    const existente = await Usuario.findOne({ email });

    if (existente) {
        existente.nombre = nombre;
        existente.password = passwordHash;
        existente.rol = datos.rol;
        await existente.save();
        return 'actualizado';
    }

    await Usuario.create({
        nombre,
        email,
        password: passwordHash,
        rol: datos.rol
    });
    return 'creado';
};

// ============================================================
// PRODUCTOS DE PRUEBA
// ============================================================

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
        // Reutiliza la misma conexión y el mismo modelo que la API.
        await conectarDB();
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
        await cerrarDB();
        console.log('Conexión a MongoDB cerrada');
    }
};

ejecutarSeed();
