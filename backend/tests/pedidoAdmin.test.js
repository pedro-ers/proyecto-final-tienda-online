const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const { Types } = require('mongoose');
const crearPedidoAdminRouter = require('../routes/pedidoAdminRoutes');

const SECRETO_PRUEBA = 'clave-exclusiva-para-pruebas-de-pedidos';
const ID_PEDIDO = '64a1218b2e6bb72300abc001';
const secretoAnterior = process.env.JWT_SECRET;

before(() => {
    process.env.JWT_SECRET = SECRETO_PRUEBA;
});

after(() => {
    if (secretoAnterior === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = secretoAnterior;
    }
});

const crearToken = (rol, secreto = SECRETO_PRUEBA) => {
    return jwt.sign({ id: 'usuario-de-prueba', rol }, secreto);
};

const solicitar = async (t, Pedido, ruta, { token, metodo = 'GET', cuerpo }) => {
    const app = express();
    app.use(express.json());
    app.use('/pedidos', crearPedidoAdminRouter(Pedido));

    const servidor = app.listen(0, '127.0.0.1');
    t.after(() => new Promise((cerrar) => servidor.close(cerrar)));
    await once(servidor, 'listening');

    const headers = new Headers();
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    if (cuerpo !== undefined) {
        headers.set('Content-Type', 'application/json');
    }

    const respuesta = await fetch(`http://127.0.0.1:${servidor.address().port}/pedidos${ruta}`, {
        method: metodo,
        headers,
        body: JSON.stringify(cuerpo)
    });

    return { estadoHttp: respuesta.status, cuerpo: await respuesta.json() };
};

const solicitarPedidos = async (t, token, consultar = async () => []) => {
    const find = t.mock.fn(consultar);
    const respuesta = await solicitar(t, { find }, '', { token });
    return { ...respuesta, find };
};

const solicitarActualizacion = async (t, {
    id = ID_PEDIDO,
    token = crearToken('admin'),
    cuerpo,
    actualizar = async () => null
}) => {
    const findByIdAndUpdate = t.mock.fn(actualizar);
    const respuesta = await solicitar(t, { findByIdAndUpdate }, `/${id}/estado`, {
        token,
        metodo: 'PUT',
        cuerpo
    });
    return { ...respuesta, findByIdAndUpdate };
};

test('devuelve 401 sin token y no consulta el modelo', async (t) => {
    const { estadoHttp, find } = await solicitarPedidos(t);

    assert.equal(estadoHttp, 401);
    assert.equal(find.mock.callCount(), 0);
});

test('devuelve 401 con una firma inválida y no consulta el modelo', async (t) => {
    const token = crearToken('admin', 'otra-clave-de-prueba');
    const { estadoHttp, find } = await solicitarPedidos(t, token);

    assert.equal(estadoHttp, 401);
    assert.equal(find.mock.callCount(), 0);
});

test('devuelve 403 a un cliente autenticado y no consulta el modelo', async (t) => {
    const { estadoHttp, find } = await solicitarPedidos(t, crearToken('cliente'));

    assert.equal(estadoHttp, 403);
    assert.equal(find.mock.callCount(), 0);
});

test('devuelve 200 con todos los pedidos y solo sus campos públicos', async (t) => {
    const usuarioId = new Types.ObjectId();
    const productoId = new Types.ObjectId();
    const consultar = async () => [
        {
            _id: 'pedido-1',
            usuario: usuarioId,
            items: [{ producto: productoId, nombre: 'Teclado', precio: 1200, cantidad: 2, _id: 'item-1' }],
            total: 2400,
            estado: 'pendiente',
            fecha: new Date('2026-12-09T12:00:00.000Z'),
            __v: 0,
            password: 'dato-de-prueba'
        },
        {
            _id: 'pedido-2',
            usuario: { _id: 'usuario-2', nombre: 'Cliente de prueba', email: 'privado@example.com' },
            items: [{
                producto: { _id: 'producto-2', costoInterno: 350 },
                nombre: 'Ratón',
                precio: 800,
                cantidad: 1,
                costoInterno: 350
            }],
            total: 800,
            estado: 'enviado',
            fecha: new Date('2026-12-10T12:00:00.000Z')
        }
    ];
    const { estadoHttp, cuerpo, find } = await solicitarPedidos(t, crearToken('admin'), consultar);

    assert.equal(estadoHttp, 200);
    assert.deepEqual(find.mock.calls.map(({ arguments: argumentos }) => argumentos), [[{}]]);
    assert.deepEqual(cuerpo, [
        {
            _id: 'pedido-1',
            usuario: usuarioId.toHexString(),
            items: [{ producto: productoId.toHexString(), nombre: 'Teclado', precio: 1200, cantidad: 2 }],
            total: 2400,
            estado: 'pendiente',
            fecha: '2026-12-09T12:00:00.000Z'
        },
        {
            _id: 'pedido-2',
            usuario: 'usuario-2',
            items: [{ producto: 'producto-2', nombre: 'Ratón', precio: 800, cantidad: 1 }],
            total: 800,
            estado: 'enviado',
            fecha: '2026-12-10T12:00:00.000Z'
        }
    ]);
});

test('devuelve 200 con un arreglo vacío cuando no hay pedidos', async (t) => {
    const { estadoHttp, cuerpo } = await solicitarPedidos(t, crearToken('admin'));

    assert.equal(estadoHttp, 200);
    assert.deepEqual(cuerpo, []);
});

test('devuelve 500 sin revelar el error interno de la consulta', async (t) => {
    const consultar = async () => {
        throw new Error('Detalle interno de prueba');
    };
    const { estadoHttp, cuerpo } = await solicitarPedidos(t, crearToken('admin'), consultar);

    assert.equal(estadoHttp, 500);
    assert.deepEqual(cuerpo, { mensaje: 'No se pudieron consultar los pedidos' });
});

const pedidoPublico = {
    _id: ID_PEDIDO,
    usuario: 'usuario-1',
    items: [{ producto: 'producto-1', nombre: 'Teclado', precio: 1200, cantidad: 2 }],
    total: 2400,
    estado: 'pendiente',
    fecha: '2026-12-10T12:00:00.000Z'
};

for (const estado of ['pendiente', 'enviado', 'entregado']) {
    test(`PUT devuelve 200 al actualizar el estado a ${estado}`, async (t) => {
        const actualizar = async () => ({
            ...pedidoPublico,
            usuario: { _id: pedidoPublico.usuario, email: 'privado@example.com' },
            estado,
            __v: 0
        });
        const { estadoHttp, cuerpo, findByIdAndUpdate } = await solicitarActualizacion(t, {
            cuerpo: { estado },
            actualizar
        });

        assert.equal(estadoHttp, 200);
        assert.deepEqual(cuerpo, { ...pedidoPublico, estado });
        assert.equal(findByIdAndUpdate.mock.callCount(), 1);
        assert.deepEqual(findByIdAndUpdate.mock.calls[0].arguments, [
            ID_PEDIDO,
            { $set: { estado } },
            { returnDocument: 'after', runValidators: true, timestamps: false }
        ]);
    });
}

test('PUT devuelve 400 con un estado inválido y no actualiza el modelo', async (t) => {
    const { estadoHttp, findByIdAndUpdate } = await solicitarActualizacion(t, {
        cuerpo: { estado: 'cancelado' }
    });

    assert.equal(estadoHttp, 400);
    assert.equal(findByIdAndUpdate.mock.callCount(), 0);
});

test('PUT devuelve 400 sin estado y no actualiza el modelo', async (t) => {
    const { estadoHttp, findByIdAndUpdate } = await solicitarActualizacion(t, { cuerpo: {} });

    assert.equal(estadoHttp, 400);
    assert.equal(findByIdAndUpdate.mock.callCount(), 0);
});

test('PUT devuelve 400 con un identificador inválido y no actualiza el modelo', async (t) => {
    const { estadoHttp, findByIdAndUpdate } = await solicitarActualizacion(t, {
        id: 'id-invalido',
        cuerpo: { estado: 'enviado' }
    });

    assert.equal(estadoHttp, 400);
    assert.equal(findByIdAndUpdate.mock.callCount(), 0);
});

test('PUT devuelve 404 si el pedido no existe', async (t) => {
    const { estadoHttp, cuerpo } = await solicitarActualizacion(t, { cuerpo: { estado: 'enviado' } });

    assert.equal(estadoHttp, 404);
    assert.deepEqual(cuerpo, { mensaje: 'Pedido no encontrado' });
});

test('PUT devuelve 401 sin token y no actualiza el modelo', async (t) => {
    const { estadoHttp, findByIdAndUpdate } = await solicitarActualizacion(t, {
        token: null,
        cuerpo: { estado: 'enviado' }
    });

    assert.equal(estadoHttp, 401);
    assert.equal(findByIdAndUpdate.mock.callCount(), 0);
});

test('PUT devuelve 401 con una firma inválida y no actualiza el modelo', async (t) => {
    const { estadoHttp, findByIdAndUpdate } = await solicitarActualizacion(t, {
        token: crearToken('admin', 'otra-clave-de-prueba'),
        cuerpo: { estado: 'enviado' }
    });

    assert.equal(estadoHttp, 401);
    assert.equal(findByIdAndUpdate.mock.callCount(), 0);
});

test('PUT devuelve 403 a un cliente autenticado y no actualiza el modelo', async (t) => {
    const { estadoHttp, findByIdAndUpdate } = await solicitarActualizacion(t, {
        token: crearToken('cliente'),
        cuerpo: { estado: 'enviado' }
    });

    assert.equal(estadoHttp, 403);
    assert.equal(findByIdAndUpdate.mock.callCount(), 0);
});

test('PUT devuelve 500 sin revelar el error interno del modelo', async (t) => {
    const actualizar = async () => {
        throw new Error('Detalle interno de prueba');
    };
    const { estadoHttp, cuerpo } = await solicitarActualizacion(t, {
        cuerpo: { estado: 'enviado' },
        actualizar
    });

    assert.equal(estadoHttp, 500);
    assert.deepEqual(cuerpo, { mensaje: 'No se pudo actualizar el estado del pedido' });
});

test('PUT excluye del cambio los demás campos enviados en el cuerpo', async (t) => {
    const actualizar = async (_id, cambios) => ({ ...pedidoPublico, ...cambios.$set });
    const { estadoHttp, cuerpo, findByIdAndUpdate } = await solicitarActualizacion(t, {
        cuerpo: { estado: 'entregado', total: 1, usuario: 'otro-usuario', items: [], fecha: null },
        actualizar
    });

    assert.equal(estadoHttp, 200);
    assert.deepEqual(cuerpo, { ...pedidoPublico, estado: 'entregado' });
    assert.equal(findByIdAndUpdate.mock.callCount(), 1);
    assert.deepEqual(findByIdAndUpdate.mock.calls[0].arguments[1], { $set: { estado: 'entregado' } });
});
