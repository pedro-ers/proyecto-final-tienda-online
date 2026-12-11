const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const router = require('../routes/sesionAdminRoutes');

test('la sesión del panel exige un JWT vigente con rol admin', async (t) => {
    const secretoAnterior = process.env.JWT_SECRET;
    const secreto = 'clave-exclusiva-para-las-pruebas-de-sesion';
    process.env.JWT_SECRET = secreto;
    t.after(() => {
        if (secretoAnterior === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = secretoAnterior;
    });

    const app = express();
    app.use('/admin', router);
    const servidor = app.listen(0, '127.0.0.1');
    t.after(() => new Promise((cerrar) => servidor.close(cerrar)));
    await once(servidor, 'listening');

    const pedirSesion = (token) => fetch(`http://127.0.0.1:${servidor.address().port}/admin/sesion`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    const firmar = (rol, expiresIn = 60) => jwt.sign({ id: 'usuario-de-prueba', rol }, secreto, { expiresIn });

    assert.equal((await pedirSesion()).status, 401);
    assert.equal((await pedirSesion('token-invalido')).status, 401);
    assert.equal((await pedirSesion(firmar('admin', -1))).status, 401);
    assert.equal((await pedirSesion(firmar('cliente'))).status, 403);

    const respuesta = await pedirSesion(firmar('admin'));
    assert.equal(respuesta.status, 200);
    assert.equal(respuesta.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await respuesta.json(), { usuario: { id: 'usuario-de-prueba', rol: 'admin' } });
});
