// ============================================================
// CONTROLADOR DE AUTENTICACIÓN
// ------------------------------------------------------------
// Capa "Controller" del MVC. Recibe las peticiones HTTP, valida
// los datos, usa el modelo Usuario y responde con el código
// correcto. NO define rutas ni verifica tokens: eso corresponde
// a authRoutes.js y a los middlewares.
//
// Endpoints:
//   POST /registro  -> crear un usuario con rol "cliente"
//   POST /login     -> validar credenciales y entregar un JWT
//   GET  /sesion    -> devolver el usuario dueño del token (protegido)
//
// Reglas del proyecto que se respetan aquí:
//   - El registro SIEMPRE crea rol "cliente" (se ignora el body).
//   - Email repetido responde 409.
//   - Login incorrecto responde 401 con mensaje genérico.
//   - La contraseña se guarda hasheada con bcryptjs.
//   - La contraseña NUNCA se devuelve en ninguna respuesta.
//   - Contrato de login: { token, usuario }
//   - Payload del JWT:    { id, rol }
//   - Datos públicos:     { id, nombre, email, rol, fechaRegistro }
// ============================================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const { hashearPassword } = require('../utils/password');

// ------------------------------------------------------------
// Configuración
// ------------------------------------------------------------

// Debe coincidir con la regla de negocio del proyecto. El modelo
// no impone un mínimo al password porque guarda el hash, así que
// la longitud real se valida aquí, antes de hashear.
const MIN_PASSWORD_LENGTH = 6;

// Expiración por defecto del token. Se puede cambiar sin tocar el
// código con JWT_EXPIRES_IN en el .env (ej.: 7d, 12h, 30m).
const JWT_EXPIRES_IN_POR_DEFECTO = '7d';

// Rol único permitido en el registro público.
const ROL_CLIENTE = 'cliente';

// Mismo formato que valida el modelo Usuario. Se replica aquí para
// responder 400 sin llegar a la base de datos.
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

// Comprueba que un valor sea realmente un string. Evita que
// objetos, arrays o números pasen como "datos válidos".
const esTexto = (valor) => typeof valor === 'string';

// Limpia y normaliza el email una sola vez.
const normalizarEmail = (email) => email.trim().toLowerCase();

// Construye el objeto público del usuario. Centralizarlo evita
// olvidar excluir el password en alguna respuesta.
const datosPublicos = (usuario) => ({
    id: usuario._id.toString(),
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    fechaRegistro: usuario.fechaRegistro
});

// Respuesta única para errores no controlados. Solo se registra
// el mensaje técnico en el servidor; al cliente no se le exponen
// detalles internos.
const responderErrorInterno = (res, contexto, error) => {
    console.error(`Error en ${contexto}:`, error.message);
    return res.status(500).json({
        mensaje: 'Error interno del servidor'
    });
};

// ------------------------------------------------------------
// POST /registro
// Body esperado: { nombre, email, password }
//   201 -> usuario creado (sin password)
//   400 -> datos ausentes, de tipo incorrecto o inválidos
//   409 -> email ya registrado
//   500 -> error inesperado
// ------------------------------------------------------------
const registro = async (req, res) => {
    try {
        const { nombre, email, password } = req.body || {};

        // 1. Validar tipos antes de cualquier otra cosa. Sin esto,
        //    un objeto o un array podría colarse y convertirse en
        //    "[object Object]" al guardarse.
        if (!esTexto(nombre) || !esTexto(email) || !esTexto(password)) {
            return res.status(400).json({
                mensaje: 'Nombre, email y contraseña son obligatorios y deben ser texto'
            });
        }

        // 2. Limpiar el nombre y normalizar el email. El password
        //    NO se recorta: los espacios pueden ser intencionales.
        const nombreLimpio = nombre.trim();
        const emailNormalizado = normalizarEmail(email);

        // 3. Comprobar que no queden vacíos tras la limpieza.
        if (!nombreLimpio || !emailNormalizado || !password) {
            return res.status(400).json({
                mensaje: 'Nombre, email y contraseña son obligatorios'
            });
        }

        // 4. Validar formato del email en el controlador para dar
        //    un 400 claro sin consultar la base de datos.
        if (!EMAIL_REGEX.test(emailNormalizado)) {
            return res.status(400).json({
                mensaje: 'El email no tiene un formato válido'
            });
        }

        // 5. Validar la contraseña real (antes del hash).
        if (password.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                mensaje: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
            });
        }

        // 6. Comprobar duplicados. La comprobación previa mejora el
        //    mensaje; el índice único del modelo sigue siendo la
        //    garantía real ante condiciones de carrera.
        const existe = await Usuario.findOne({ email: emailNormalizado });
        if (existe) {
            return res.status(409).json({
                mensaje: 'El email ya está registrado'
            });
        }

        // 7. Hashear la contraseña. Nunca se guarda texto plano.
        const passwordHash = await hashearPassword(password);

        // 8. Crear el usuario con rol fijo. El rol que venga en el
        //    body se ignora por completo: nadie se autoasigna admin.
        const usuario = await Usuario.create({
            nombre: nombreLimpio,
            email: emailNormalizado,
            password: passwordHash,
            rol: ROL_CLIENTE
        });

        // 9. Responder 201 con datos públicos (sin password).
        return res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            usuario: datosPublicos(usuario)
        });

    } catch (error) {
        // Índice único de MongoDB: otra petición registró el mismo
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El email ya está registrado'
            });
        }

        // Errores de validación del esquema (longitudes, formato, etc.).
        if (error.name === 'ValidationError') {
            const mensajes = Object.values(error.errors).map((e) => e.message);
            return res.status(400).json({
                mensaje: mensajes[0] || 'Datos inválidos',
                errores: mensajes
            });
        }

        return responderErrorInterno(res, 'registro', error);
    }
};

// ------------------------------------------------------------
// POST /login
// Body esperado: { email, password }
//   200 -> { token, usuario } (sin password)
//   400 -> campos ausentes, de tipo incorrecto o inválidos
//   401 -> credenciales incorrectas (mensaje genérico)
//   500 -> falta JWT_SECRET o error inesperado
// ------------------------------------------------------------
const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        // 1. Tipos y presencia de ambos campos.
        if (!esTexto(email) || !esTexto(password)) {
            return res.status(400).json({
                mensaje: 'Email y contraseña son obligatorios y deben ser texto'
            });
        }

        // 2. Verificar configuración del servidor antes de tocar
        //    la base de datos. Es un fallo de configuración (500),
        //    no un error del usuario.
        if (!process.env.JWT_SECRET) {
            console.error('Falta JWT_SECRET en el archivo .env');
            return res.status(500).json({
                mensaje: 'Error interno del servidor'
            });
        }

        const emailNormalizado = normalizarEmail(email);

        // 3. Email vacío o con formato inválido: 400. No se revela
        if (!emailNormalizado || !password || !EMAIL_REGEX.test(emailNormalizado)) {
            return res.status(400).json({
                mensaje: 'Email o contraseña inválidos'
            });
        }

        // 4. Buscar al usuario. select('+password') es obligatorio
        //    porque en el esquema el password tiene select: false.
        const usuario = await Usuario.findOne({ email: emailNormalizado })
            .select('+password');

        // 5. Mismo 401 si el usuario no existe o no tiene password útil. 
        if (!usuario || !usuario.password) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        // 6. Comparar la contraseña escrita con el hash guardado.
        const coincide = await bcrypt.compare(password, usuario.password);
        if (!coincide) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        // 7. Firmar el JWT con el payload mínimo acordado.
        //    id y rol son lo único que los middlewares necesitan.
        //    La vigencia es configurable desde el .env.
        const token = jwt.sign(
            { id: usuario._id.toString(), rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || JWT_EXPIRES_IN_POR_DEFECTO }
        );

        // 8. Responder con el contrato exacto: { token, usuario }.
        return res.status(200).json({
            token,
            usuario: datosPublicos(usuario)
        });

    } catch (error) {
        return responderErrorInterno(res, 'login', error);
    }
};

// ------------------------------------------------------------
// GET /sesion
// Requiere authMiddleware, que deja req.usuario = { id, rol }.
//   200 -> { usuario } con los datos públicos (sin password)
//   401 -> token ausente, inválido o expirado (lo responde el middleware)
//   401 -> el usuario del token ya no existe en la base de datos
//   500 -> error inesperado
// ------------------------------------------------------------
const sesion = async (req, res) => {
    try {
        // El middleware ya validó el token; si faltara el id sería un
        // contrato roto, así que se responde como no autorizado.
        const { id } = req.usuario || {};

        if (!id) {
            return res.status(401).json({
                mensaje: 'No autenticado'
            });
        }

        // Se busca al usuario real: el token puede seguir firmado pero
        // la cuenta pudo haberse eliminado después de emitirlo.
        // El password tiene select:false, así que no se trae.
        const usuario = await Usuario.findById(id);

        if (!usuario) {
            return res.status(401).json({
                mensaje: 'La sesión ya no es válida'
            });
        }

        // La sesión no debe cachearse: cada validación consulta el estado real.
        res.set('Cache-Control', 'no-store');
        return res.status(200).json({
            usuario: datosPublicos(usuario)
        });

    } catch (error) {
        // Un id mal formado hace que findById lance CastError. Eso es
        // un token inválido, no un fallo del servidor: 401.
        if (error.name === 'CastError') {
            return res.status(401).json({
                mensaje: 'La sesión ya no es válida'
            });
        }

        return responderErrorInterno(res, 'sesion', error);
    }
};

module.exports = { registro, login, sesion };

// hola siclary

