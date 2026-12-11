// ============================================================
// MIDDLEWARE DE AUTENTICACIÓN
// ------------------------------------------------------------
// Comprueba que la petición traiga un JWT válido en la cabecera
// "Authorization: Bearer <token>".
//
// Si el token es válido:
//   - deja los datos del token en req.usuario = { id, rol }
//   - llama a next() para que continúe la cadena
//
// Si falta, está mal formado, es inválido o ha expirado:
//   - responde 401 y NO se ejecuta el controlador
//
// Contrato del proyecto (ver authController.js):
//   - El login firma el token con { id, rol }.
//   - Aquí solo se leen esas dos propiedades.
// ============================================================

const jwt = require('jsonwebtoken');

// Roles admitidos por el modelo Usuario. Un token firmado con otro
// rol no cumple el contrato y se rechaza.
const ROLES_VALIDOS = ['cliente', 'admin'];

const responderNoAutorizado = (res, mensaje) => {
    return res.status(401).json({ mensaje });
};

const authMiddleware = (req, res, next) => {
    // 1. Leer la cabecera. Express la normaliza a minúsculas.
    const cabecera = req.headers.authorization;

    if (!cabecera) {
        return responderNoAutorizado(res, 'Token no proporcionado');
    }

    // 2. Separar esquema y token. 
    const partes = cabecera.trim().split(/\s+/);

    if (partes.length !== 2 || !/^Bearer$/i.test(partes[0]) || !partes[1]) {
        return responderNoAutorizado(
            res,
            'Formato de token inválido. Se espera "Bearer <token>"'
        );
    }

    const token = partes[1];

    // 3. Sin secreto no se puede verificar nada.
    if (!process.env.JWT_SECRET) {
        console.error('Falta JWT_SECRET en el archivo .env');
        return res.status(500).json({
            mensaje: 'Error interno del servidor'
        });
    }

    // 4. Verificar firma y expiración. jwt.verify lanza una excepción si algo no cuadra, por eso va dentro de try.
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        // 5. Validar el contrato: el token debe traer id y rol,
        //    y el rol debe ser uno de los admitidos.
        if (
            !payload ||
            typeof payload !== 'object' ||
            typeof payload.id !== 'string' ||
            !payload.id ||
            !ROLES_VALIDOS.includes(payload.rol)
        ) {
            return responderNoAutorizado(res, 'Token inválido');
        }

        // 6. Exponer los datos al resto de la cadena. 
        req.usuario = {
            id: payload.id,
            rol: payload.rol
        };

        return next();

    } catch (error) {
        // La expiración se distingue para dar un mensaje útil.
        if (error.name === 'TokenExpiredError') {
            return responderNoAutorizado(res, 'El token ha expirado');
        }

        return responderNoAutorizado(res, 'Token inválido');
    }
};

// Exportación por defecto y alias con nombre, para poder usar tanto require('./authMiddleware') como { authMiddleware }.
module.exports = authMiddleware;
module.exports.authMiddleware = authMiddleware;
