// ============================================================
// PRUEBAS DE PEDIDOS DEL CLIENTE
// ------------------------------------------------------------
// Usan el router y los middlewares reales, con los modelos Pedido
// y Producto mockeados: no se conectan a MongoDB ni modifican
// datos reales.
// Ejecutar con: node --test
// ============================================================

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');

const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');
const pedidoRoutes = require('../routes/pedidoRoutes');

const SECRETO = 'clave-exclusiva-para-pruebas-de-pedidos-de-cliente';
const ID_USUARIO = '64a000000000000000000001';
const ID_PRODUCTO = '64a000000000000000000011';
const ID_PRODUCTO_2 = '64a000000000000000000012';

const secretoAnterior = process.env.JWT_SECRET;

before(() => {
    process.env.JWT_SECRET = SECRETO;
});

after(() => {
    if (secretoAnterior === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = secretoAnterior;
    }
});

const crearToken = (id = ID_USUARIO) => jwt.sign({ id, rol: 'cliente' }, SECRETO);

// Levanta una app Express mínima con las rutas reales de pedidos.
const iniciarApi = async (t) => {
    const app = express();
    app.use(express.json());
    app.use('/pedidos', pedidoRoutes);

    const servidor = app.listen(0, '127.0.0.1');
    t.after(() => new Promise((cerrar) => servidor.close(cerrar)));
    await once(servidor, 'listening');

    return `http://127.0.0.1:${servidor.address().port}`;
};

const solicitar = async (base, ruta, { token, metodo = 'GET', cuerpo } = {}) => {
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
        cuerpo: await respuesta.json().catch(() => ({}))
    };
};

const productoFalso = (extra = {}) => ({
    _id: ID_PRODUCTO,
    nombre: 'Teclado Mecánico',
    precio: 1000,
    stock: 10,
    ...extra
});

// ------------------------------------------------------------
// POST /pedidos
// ------------------------------------------------------------

test('pedido válido: 201 y total calculado con el precio de MongoDB', async (t) => {
    const producto = productoFalso({ stock: 8 });
    const llamadas = [];

    t.mock.method(Producto, 'findOneAndUpdate', async (filtro, cambio, opciones) => {
        llamadas.push({ filtro, cambio, opciones });
        return producto;
    });
    const crear = t.mock.method(Pedido, 'create', async (datos) => ({ _id: 'pedido-1', ...datos }));

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        // El precio y el nombre del body deben ignorarse.
        cuerpo: { items: [{ producto: ID_PRODUCTO, cantidad: 2, precio: 1, nombre: 'Falso' }] }
    });

    assert.equal(respuesta.estadoHttp, 201);
    assert.equal(respuesta.cuerpo.mensaje, 'Pedido realizado correctamente');
    assert.ok(respuesta.cuerpo.pedido);

    assert.equal(llamadas.length, 1);
    assert.deepEqual(llamadas[0], {
        filtro: { _id: ID_PRODUCTO, stock: { $gte: 2 } },
        cambio: { $inc: { stock: -2 } },
        opciones: { new: true }
    });

    assert.equal(crear.mock.callCount(), 1);
    const datos = crear.mock.calls[0].arguments[0];
    assert.equal(datos.usuario, ID_USUARIO);
    assert.equal(datos.total, 2000);
    assert.deepEqual(datos.items, [{
        producto: ID_PRODUCTO,
        nombre: 'Teclado Mecánico',
        precio: 1000,
        cantidad: 2
    }]);
});

test('producto repetido: se fusiona y se valida con la suma', async (t) => {
    const producto = productoFalso({ stock: 7 });
    const llamadas = [];

    t.mock.method(Producto, 'findOneAndUpdate', async (filtro, cambio) => {
        llamadas.push({ filtro, cambio });
        return producto;
    });
    const crear = t.mock.method(Pedido, 'create', async (datos) => ({ _id: 'pedido-2', ...datos }));

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: {
            items: [
                { producto: ID_PRODUCTO, cantidad: 1 },
                { producto: ID_PRODUCTO, cantidad: 2 }
            ]
        }
    });

    assert.equal(respuesta.estadoHttp, 201);
    assert.equal(llamadas.length, 1);
    assert.deepEqual(llamadas[0].filtro, { _id: ID_PRODUCTO, stock: { $gte: 3 } });
    assert.deepEqual(llamadas[0].cambio, { $inc: { stock: -3 } });

    const datos = crear.mock.calls[0].arguments[0];
    assert.equal(datos.items.length, 1);
    assert.equal(datos.items[0].cantidad, 3);
    assert.equal(datos.total, 3000);
});

test('stock insuficiente: 400 y ningún descuento definitivo', async (t) => {
    t.mock.method(Producto, 'findOneAndUpdate', async () => null);
    t.mock.method(Producto, 'findById', async () => productoFalso({ stock: 1 }));
    const crear = t.mock.method(Pedido, 'create', async () => {
        throw new Error('No debería crear el pedido');
    });
    const revertir = t.mock.method(Producto, 'updateOne', async () => ({}));

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: { items: [{ producto: ID_PRODUCTO, cantidad: 5 }] }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.match(respuesta.cuerpo.mensaje, /Stock insuficiente/);
    assert.match(respuesta.cuerpo.mensaje, /Teclado Mecánico/);
    assert.equal(crear.mock.callCount(), 0);
    // No hubo descuentos previos que reponer.
    assert.equal(revertir.mock.callCount(), 0);
});

test('stock insuficiente en el segundo producto: revierte el primero', async (t) => {
    t.mock.method(Producto, 'findOneAndUpdate', async (filtro) => {
        if (filtro._id === ID_PRODUCTO) return productoFalso({ stock: 9 });
        return null;
    });

    const existentes = {
        [ID_PRODUCTO_2]: productoFalso({ _id: ID_PRODUCTO_2, nombre: 'Mouse Gamer', stock: 0 })
    };
    t.mock.method(Producto, 'findById', async (id) => existentes[id] || null);

    const crear = t.mock.method(Pedido, 'create', async () => {
        throw new Error('No debería crear el pedido');
    });
    const revertir = t.mock.method(Producto, 'updateOne', async () => ({}));

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: {
            items: [
                { producto: ID_PRODUCTO, cantidad: 1 },
                { producto: ID_PRODUCTO_2, cantidad: 2 }
            ]
        }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.match(respuesta.cuerpo.mensaje, /Mouse Gamer/);
    assert.equal(crear.mock.callCount(), 0);
    assert.deepEqual(revertir.mock.calls.map(({ arguments: args }) => args), [
        [{ _id: ID_PRODUCTO }, { $inc: { stock: 1 } }]
    ]);
});

test('si falla la creación del pedido: 500 y revierte todos los descuentos', async (t) => {
    t.mock.method(Producto, 'findOneAndUpdate', async (filtro) => {
        if (filtro._id === ID_PRODUCTO) return productoFalso({ stock: 9 });
        return productoFalso({
            _id: ID_PRODUCTO_2,
            nombre: 'Mouse Gamer',
            precio: 500,
            stock: 3
        });
    });
    t.mock.method(Pedido, 'create', async () => {
        throw new Error('Fallo de prueba al guardar el pedido');
    });
    const revertir = t.mock.method(Producto, 'updateOne', async () => ({}));

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: {
            items: [
                { producto: ID_PRODUCTO, cantidad: 1 },
                { producto: ID_PRODUCTO_2, cantidad: 2 }
            ]
        }
    });

    assert.equal(respuesta.estadoHttp, 500);
    assert.equal(respuesta.cuerpo.mensaje, 'Error interno del servidor');
    assert.deepEqual(revertir.mock.calls.map(({ arguments: args }) => args), [
        [{ _id: ID_PRODUCTO }, { $inc: { stock: 1 } }],
        [{ _id: ID_PRODUCTO_2 }, { $inc: { stock: 2 } }]
    ]);
});

test('producto inexistente: 404', async (t) => {
    t.mock.method(Producto, 'findOneAndUpdate', async () => null);
    t.mock.method(Producto, 'findById', async () => null);
    const crear = t.mock.method(Pedido, 'create', async () => {
        throw new Error('No debería crear el pedido');
    });

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: { items: [{ producto: ID_PRODUCTO, cantidad: 1 }] }
    });

    assert.equal(respuesta.estadoHttp, 404);
    assert.equal(respuesta.cuerpo.mensaje, 'Producto no encontrado');
    assert.equal(crear.mock.callCount(), 0);
});

test('id con formato inválido: 400 sin consultar el stock', async (t) => {
    const buscar = t.mock.method(Producto, 'findOneAndUpdate', async () => {
        throw new Error('No debería consultar el stock');
    });

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: { items: [{ producto: 'no-es-un-id', cantidad: 1 }] }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.equal(respuesta.cuerpo.mensaje, 'Id de producto inválido');
    assert.equal(buscar.mock.callCount(), 0);
});

test('items vacíos: 400', async (t) => {
    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos', {
        token: crearToken(),
        metodo: 'POST',
        cuerpo: { items: [] }
    });

    assert.equal(respuesta.estadoHttp, 400);
    assert.equal(respuesta.cuerpo.mensaje, 'El pedido debe incluir al menos un producto');
});

// ------------------------------------------------------------
// GET /pedidos/mis-pedidos
// ------------------------------------------------------------

test('mis-pedidos: filtra por el usuario del token y ordena por fecha descendente', async (t) => {
    let filtro;
    let orden;
    const find = t.mock.method(Pedido, 'find', (consulta) => {
        filtro = consulta;
        return {
            sort: async (criterio) => {
                orden = criterio;
                return [];
            }
        };
    });

    const base = await iniciarApi(t);
    const respuesta = await solicitar(base, '/pedidos/mis-pedidos', { token: crearToken() });

    assert.equal(respuesta.estadoHttp, 200);
    assert.deepEqual(respuesta.cuerpo, { pedidos: [] });
    assert.deepEqual(filtro, { usuario: ID_USUARIO });
    assert.deepEqual(orden, { fecha: -1 });
    assert.equal(find.mock.callCount(), 1);
});
