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

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Usuario = require('./models/Usuario');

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
        await mongoose.connection.close();
        console.log('Conexión a MongoDB cerrada');
    }
};

ejecutarSeed();
