// ============================================================
// PRUEBAS DEL MÓDULO DE AUTENTICACIÓN
// ------------------------------------------------------------
// Usan el router y los middlewares reales, con el modelo Usuario
// mockeado: no se conectan a MongoDB ni modifican datos reales.
// Ejecutar con: node --test
// ============================================================

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const Usuario = require('../models/Usuario');
const authRoutes = require('../routes/authRoutes');
const { hashearPassword } = require('../utils/password');

const SECRETO = 'clave-exclusiva-para-pruebas-de-autenticacion';
const ID_USUARIO = '64a000000000000000000001';
const secretoAnterior = process.env.JWT_SECRET;
const expiracionAnterior = process.env.JWT_EXPIRES_IN;

before(() => {
    process.env.JWT_SECRET = SECRETO;
    process.env.JWT_EXPIRES_IN = '7d';
});

after(() => {
    if (secretoAnterior === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = secretoAnterior;

    if (expiracionAnterior === undefined) delete process.env.JWT_EXPIRES_IN;
    else process.env.JWT_EXPIRES_IN = expiracionAnterior;
});

// Levanta una app Express mínima con las rutas reales de auth.
const iniciarApi = async (t) => {
    const app = express();
    app.use(express.json());
    app.use('/auth', authRoutes);

    const servidor = app.listen(0, '127.0.0.1');
    t.after(() => new Promise((cerrar) => servidor.close(cerrar)));
    await once(servidor, 'listening');

    return `http://127.0.0.1:${servidor.address().port}`;
};

const pedir = async (base, ruta, { metodo = 'GET', cuerpo, token } = {}) => {
    const headers = {};

    if (token) headers.Authorization = `Bearer ${token}`;
    if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';

    const respuesta = await fetch(base + ruta, {
        method: metodo,
        headers,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
    });

    return {
        estadoHttp: respuesta.status,
        cuerpo: await respuesta.json().catch(() => ({})),
        cabeceras: respuesta.headers
    };
};

const usuarioFalso = (extra = {}) => ({
    _id: { toString: () => ID_USUARIO },
    nombre: 'Usuario Prueba',
    email: 'prueba@tienda.com',
    rol: 'cliente',
    fechaRegistro: new Date('2026-01-01T00:00:00.000Z'),
    ...extra
});

// Simula Usuario.findOne(...).select('+password') para el login.
const simularBusquedaLogin = (t, usuario, alConsultar) => {
    t.mock.method(Usuario, 'findOne', (filtro) => {
        if (alConsultar) alConsultar(filtro);
        return {
            select: async () => usuario
        };
    });
};

// ------------------------------------------------------------
// Registro
// ------------------------------------------------------------

test('registro: 400 si faltan campos obligatorios', async (t) => {
    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/registro', {
        metodo: 'POST',
        cuerpo: { email: 'sin-nombre@tienda.com' }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.match(respuesta.cuerpo.mensaje, /obligatorios/i);
});

test('registro: 400 con email inválido', async (t) => {
    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/registro', {
        metodo: 'POST',
        cuerpo: { nombre: 'Ana', email: 'no-es-email', password: '123456' }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.match(respuesta.cuerpo.mensaje, /email/i);
});

test('registro: 400 con contraseña demasiado corta', async (t) => {
    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/registro', {
        metodo: 'POST',
        cuerpo: { nombre: 'Ana', email: 'ana@tienda.com', password: '123' }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.match(respuesta.cuerpo.mensaje, /6 caracteres/i);
});

test('registro: 409 si el email ya existe', async (t) => {
    t.mock.method(Usuario, 'findOne', async () => usuarioFalso());
    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/registro', {
        metodo: 'POST',
        cuerpo: { nombre: 'Ana', email: 'ana@tienda.com', password: '123456' }
    });

    assert.equal(respuesta.estadoHttp, 409);
    assert.match(respuesta.cuerpo.mensaje, /ya está registrado/i);
});

test('registro: normaliza datos y siempre asigna rol cliente', async (t) => {
    t.mock.method(Usuario, 'findOne', async () => null);

    let capturado;
    t.mock.method(Usuario, 'create', async (datos) => {
        capturado = datos;
        return usuarioFalso({ ...datos });
    });

    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/registro', {
        metodo: 'POST',
        cuerpo: {
            nombre: '  Ana  ',
            email: '  ANA@TIENDA.COM ',
            password: 'secreta123',
            rol: 'admin' // intento de escalar privilegios
        }
    });

    assert.equal(respuesta.estadoHttp, 201);
    assert.equal(capturado.nombre, 'Ana');
    assert.equal(capturado.email, 'ana@tienda.com');
    assert.equal(capturado.rol, 'cliente');
    assert.notEqual(capturado.password, 'secreta123');
    assert.equal(await bcrypt.compare('secreta123', capturado.password), true);

    assert.equal(respuesta.cuerpo.usuario.rol, 'cliente');
    assert.equal(respuesta.cuerpo.usuario.password, undefined);
});

// ------------------------------------------------------------
// Login
// ------------------------------------------------------------

test('login: 400 sin email ni contraseña', async (t) => {
    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/login', {
        metodo: 'POST',
        cuerpo: {}
    });

    assert.equal(respuesta.estadoHttp, 400);
});

test('login: 401 si el usuario no existe', async (t) => {
    simularBusquedaLogin(t, null);
    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/login', {
        metodo: 'POST',
        cuerpo: { email: 'nadie@tienda.com', password: '123456' }
    });

    assert.equal(respuesta.estadoHttp, 401);
    assert.match(respuesta.cuerpo.mensaje, /Credenciales incorrectas/i);
});

test('login: 401 con contraseña incorrecta', async (t) => {
    const hash = await hashearPassword('correcta123');
    simularBusquedaLogin(t, usuarioFalso({ password: hash }));

    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/login', {
        metodo: 'POST',
        cuerpo: { email: 'prueba@tienda.com', password: 'incorrecta' }
    });

    assert.equal(respuesta.estadoHttp, 401);
    assert.match(respuesta.cuerpo.mensaje, /Credenciales incorrectas/i);
});

test('login: normaliza el email y devuelve { token, usuario } sin password', async (t) => {
    const hash = await hashearPassword('correcta123');
    let consulta;

    simularBusquedaLogin(
        t,
        usuarioFalso({ email: 'prueba@tienda.com', password: hash }),
        (filtro) => { consulta = filtro; }
    );

    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/login', {
        metodo: 'POST',
        cuerpo: { email: '  PRUEBA@TIENDA.COM ', password: 'correcta123' }
    });

    assert.equal(respuesta.estadoHttp, 200);
    assert.equal(consulta.email, 'prueba@tienda.com');
    assert.ok(respuesta.cuerpo.token);
    assert.equal(respuesta.cuerpo.usuario.email, 'prueba@tienda.com');
    assert.equal(respuesta.cuerpo.usuario.password, undefined);

    const payload = jwt.verify(respuesta.cuerpo.token, SECRETO);
    assert.equal(payload.id, ID_USUARIO);
    assert.equal(payload.rol, 'cliente');
    // 7d por defecto (configurado en before).
    assert.equal(payload.exp - payload.iat, 7 * 24 * 60 * 60);
});

test('login: respeta JWT_EXPIRES_IN del entorno', async (t) => {
    process.env.JWT_EXPIRES_IN = '1h';
    t.after(() => { process.env.JWT_EXPIRES_IN = '7d'; });

    const hash = await hashearPassword('correcta123');
    simularBusquedaLogin(t, usuarioFalso({ password: hash }));

    const base = await iniciarApi(t);
    const respuesta = await pedir(base, '/auth/login', {
        metodo: 'POST',
        cuerpo: { email: 'prueba@tienda.com', password: 'correcta123' }
    });

    assert.equal(respuesta.estadoHttp, 200);
    const payload = jwt.verify(respuesta.cuerpo.token, SECRETO);
    assert.equal(payload.exp - payload.iat, 60 * 60);
});

// ------------------------------------------------------------
// Sesión protegida (GET /auth/sesion)
// ------------------------------------------------------------

const firmar = (payload, opciones = { expiresIn: '1h' }) =>
    jwt.sign(payload, SECRETO, opciones);

test('sesion: 401 sin token o con token malformado', async (t) => {
    const base = await iniciarApi(t);

    assert.equal((await pedir(base, '/auth/sesion')).estadoHttp, 401);
    assert.equal(
        (await pedir(base, '/auth/sesion', { token: 'token-invalido' })).estadoHttp,
        401
    );
    assert.equal(
        (await pedir(base, '/auth/sesion', {
            token: jwt.sign({ id: ID_USUARIO, rol: 'cliente' }, 'otro-secreto')
        })).estadoHttp,
        401
    );
});

test('sesion: 401 con token expirado', async (t) => {
    const base = await iniciarApi(t);
    const token = firmar({ id: ID_USUARIO, rol: 'cliente' }, { expiresIn: -10 });

    assert.equal((await pedir(base, '/auth/sesion', { token })).estadoHttp, 401);
});

test('sesion: 401 con un rol fuera del contrato', async (t) => {
    const base = await iniciarApi(t);
    const token = firmar({ id: ID_USUARIO, rol: 'superadmin' });

    assert.equal((await pedir(base, '/auth/sesion', { token })).estadoHttp, 401);
});

test('sesion: 401 si el usuario del token ya no existe', async (t) => {
    t.mock.method(Usuario, 'findById', async () => null);
    const base = await iniciarApi(t);
    const token = firmar({ id: ID_USUARIO, rol: 'cliente' });

    const respuesta = await pedir(base, '/auth/sesion', { token });

    assert.equal(respuesta.estadoHttp, 401);
    assert.match(respuesta.cuerpo.mensaje, /sesión ya no es válida/i);
});

test('sesion: 200 con token válido y datos públicos', async (t) => {
    t.mock.method(Usuario, 'findById', async () => usuarioFalso({
        email: 'admin@tienda.com',
        rol: 'admin'
    }));

    const base = await iniciarApi(t);
    const token = firmar({ id: ID_USUARIO, rol: 'admin' });
    const respuesta = await pedir(base, '/auth/sesion', { token });

    assert.equal(respuesta.estadoHttp, 200);
    assert.equal(respuesta.cabeceras.get('cache-control'), 'no-store');
    assert.equal(respuesta.cuerpo.usuario.id, ID_USUARIO);
    assert.equal(respuesta.cuerpo.usuario.email, 'admin@tienda.com');
    assert.equal(respuesta.cuerpo.usuario.rol, 'admin');
    assert.equal(respuesta.cuerpo.usuario.password, undefined);
});
