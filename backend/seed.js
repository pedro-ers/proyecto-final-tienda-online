// ============================================================
// SEED DE USUARIOS DE PRUEBA
// ------------------------------------------------------------
// Crea o actualiza ÚNICAMENTE estos dos usuarios:
//   - admin@tienda.com    / admin123    / rol admin
//   - cliente@tienda.com  / cliente123  / rol cliente
//
// No borra ninguna colección, ni ningún usuario, ni ningún
// documento de productos. Si un email ya existe, actualiza sus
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

        console.log('Seed de usuarios completado. No se borró ningún dato.');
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
