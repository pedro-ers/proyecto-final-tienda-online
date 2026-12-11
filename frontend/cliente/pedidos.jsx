import { Fragment, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { pedir } from '../admin/api.js';
import { Barra } from './Barra.jsx';
import { codigoPedido, dinero, fechaCorta, irALogin, tokenGuardado } from './utiles.js';
import '../css/cliente.css';

const ETIQUETAS = { pendiente: 'Pendiente', enviado: 'Enviado', entregado: 'Entregado' };

const resumenProductos = (items) => {
    if (items.length === 0) return 'Sin productos';
    return items.length === 1 ? items[0].nombre : `${items[0].nombre} + ${items.length - 1}`;
};

function PaginaPedidos() {
    const [pedidos, setPedidos] = useState([]);
    const [fase, setFase] = useState('carga');
    const [error, setError] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');
    const [abiertos, setAbiertos] = useState(() => new Set());
    const nuevo = new URLSearchParams(window.location.search).get('nuevo') === '1';

    useEffect(() => {
        const token = tokenGuardado();
        if (!token) return irALogin();

        pedir('/pedidos/mis-pedidos', { token })
            .then((datos) => { setPedidos(datos.pedidos || []); setFase('listo'); })
            .catch((fallo) => {
                if (fallo.codigo === 401) return irALogin();
                setError(fallo.message);
                setFase('error');
            });
    }, []);

    const contar = (estado) => pedidos.filter((p) => p.estado === estado).length;

    const texto = busqueda.trim().toLowerCase();
    const visibles = pedidos.filter((p) => {
        if (filtro && p.estado !== filtro) return false;
        if (!texto) return true;
        return codigoPedido(p).toLowerCase().includes(texto)
            || p.items.some((i) => i.nombre.toLowerCase().includes(texto));
    });

    const alternar = (id) => setAbiertos((previo) => {
        const siguiente = new Set(previo);
        if (siguiente.has(id)) siguiente.delete(id); else siguiente.add(id);
        return siguiente;
    });

    return (
        <>
        <Barra actual="pedidos" />
        <main className="cliente-contenedor">
            <header className="cliente-titulo">
                <h1>Mis pedidos</h1>
                <p>Consulta cada compra y revisa su estado de entrega.</p>
            </header>

            {nuevo && <div className="aviso aviso-ok" role="status">Pedido realizado correctamente.</div>}
            {fase === 'error' && <div className="aviso aviso-error" role="alert">{error}</div>}

            <section className="tarjeta resumen" aria-label="Resumen de pedidos">
                <div className="resumen-dato"><span>Todos mis pedidos</span><strong>{pedidos.length}</strong></div>
                <div className="resumen-dato"><span>Pendientes</span><strong>{contar('pendiente')}</strong></div>
                <div className="resumen-dato"><span>Enviados</span><strong>{contar('enviado')}</strong></div>
                <div className="resumen-dato"><span>Entregados</span><strong>{contar('entregado')}</strong></div>
            </section>

            <section className="tarjeta" aria-labelledby="listado-titulo">
                <div className="tarjeta-cabecera">
                    <span id="listado-titulo">Listado de pedidos</span>
                    <span className="contador">{visibles.length}</span>
                    <div className="herramientas">
                        <input type="search" placeholder="Buscar por pedido o producto…"
                            aria-label="Buscar por pedido o producto"
                            value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
                        <select aria-label="Filtrar por estado" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                            <option value="">Todos los estados</option>
                            <option value="pendiente">Pendiente</option>
                            <option value="enviado">Enviado</option>
                            <option value="entregado">Entregado</option>
                        </select>
                    </div>
                </div>

                {fase === 'carga' && <div className="vacio" role="status">Cargando pedidos…</div>}

                {fase === 'listo' && visibles.length === 0 && (
                    <div className="vacio">
                        {pedidos.length === 0
                            ? <>Aún no has hecho pedidos. <a href="../index.html">Ir al catálogo</a></>
                            : 'No hay coincidencias. Cambia la búsqueda o el filtro.'}
                    </div>
                )}

                {visibles.length > 0 && (
                    <div className="tabla-contenedor">
                        <table className="tabla">
                            <thead>
                                <tr>
                                    <th scope="col">Pedido</th>
                                    <th scope="col">Fecha</th>
                                    <th scope="col">Productos</th>
                                    <th scope="col">Total</th>
                                    <th scope="col">Estado</th>
                                    <th scope="col">Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibles.map((pedido) => {
                                    const abierto = abiertos.has(pedido._id);
                                    return (
                                        <Fragment key={pedido._id}>
                                            <tr>
                                                <td className="id-pedido">{codigoPedido(pedido)}</td>
                                                <td className="num">{fechaCorta(pedido.fecha)}</td>
                                                <td>{resumenProductos(pedido.items)}</td>
                                                <td className="num">{dinero(pedido.total)}</td>
                                                <td>
                                                    <span className={`estado estado-${pedido.estado}`}>
                                                        {ETIQUETAS[pedido.estado] || pedido.estado}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button type="button" className="boton boton-sec"
                                                        aria-expanded={abierto} onClick={() => alternar(pedido._id)}>
                                                        Detalles
                                                    </button>
                                                </td>
                                            </tr>
                                            {abierto && (
                                                <tr className="fila-detalle">
                                                    <td colSpan={6}>
                                                        <ul className="detalle-lista">
                                                            {pedido.items.map((i) => (
                                                                <li key={i._id || i.producto}>
                                                                    {i.cantidad} × {i.nombre} — {dinero(i.precio)} c/u ({dinero(i.precio * i.cantidad)})
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="pie-tabla">{visibles.length} {visibles.length === 1 ? 'pedido' : 'pedidos'}</div>
            </section>
        </main>
        </>
    );
}

createRoot(document.getElementById('cliente')).render(<PaginaPedidos />);
