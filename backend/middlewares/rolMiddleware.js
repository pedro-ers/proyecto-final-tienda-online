// ============================================================
// MIDDLEWARE DE ROLES
// ------------------------------------------------------------
// Restringe una ruta según el rol del usuario autenticado.
//
// Uso:
//   router.get('/admin', authMiddleware, soloRol('admin'), controlador)
//
// Debe colocarse SIEMPRE después de authMiddleware, porque lee
// req.usuario.rol, que es lo que authMiddleware deja preparado.
// ============================================================

// Fábrica de middlewares: recibe los roles permitidos y devuelve el middleware configurado.
const soloRol = (...rolesPermitidos) => {
    // flat() permite pasar un array o una lista de argumentos.
    const permitidos = rolesPermitidos.flat();

    // Sin roles, la ruta bloquearía a todos con 403; fallamos al definirla.
    if (permitidos.length === 0) {
        throw new TypeError('soloRol necesita al menos un rol permitido');
    }

    // Validar que todos sean textos no vacíos.
    const rolesValidos = permitidos.every(
        (rol) => typeof rol === 'string' && rol.trim() !== ''
    );

    if (!rolesValidos) {
        throw new TypeError('Los roles permitidos deben ser textos no vacíos');
    }

    // Normalizar una sola vez, al crear el middleware.
    const rolesNormalizados = permitidos.map((rol) => rol.trim());

    // Middleware que se ejecutará en cada petición.
    return (req, res, next) => {
        // 1. Sin usuario autenticado no se puede comprobar el rol.
        if (!req.usuario || !req.usuario.rol) {
            return res.status(401).json({
                mensaje: 'No autenticado'
            });
        }

        // 2. Comprobar el rol contra la lista permitida.
        if (!rolesNormalizados.includes(req.usuario.rol)) {
            return res.status(403).json({
                mensaje: 'No tienes permisos para realizar esta acción'
            });
        }

        // 3. Rol autorizado: continuar con el controlador.
        return next();
    };
};

// Exportación por defecto y alias con nombre, para poder usar tanto require('./rolMiddleware') como { soloRol }.
module.exports = soloRol;
module.exports.soloRol = soloRol;
