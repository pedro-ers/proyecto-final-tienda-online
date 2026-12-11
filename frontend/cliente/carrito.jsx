import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { pedir } from '../admin/api.js';
import { Barra } from './Barra.jsx';
import { Carrito } from './almacen.js';
import { dinero, fotoUrl, irALogin, tokenGuardado } from './utiles.js';
import '../css/cliente.css';

function Foto({ ruta, nombre }) {
    const [fallo, setFallo] = useState(false);
    const src = fotoUrl(ruta);
    return <img className={`foto${fallo || !src ? ' foto--oculta' : ''}`} src={src} alt={nombre} onError={() => setFallo(true)} />;
}

function FilaCarrito({ item, cambiar, quitar }) {
    return (
        <tr>
            <td>
                <div className="celda-producto">
                    <Foto ruta={item.imagen} nombre={item.nombre} />
                    <div>
                        <div className="nombre">{item.nombre}</div>
                        <div className="secundario">Disponibles: {item.stock}</div>
                    </div>
                </div>
            </td>
            <td className="num">{dinero(item.precio)}</td>
            <td>
                <div className="cantidad">
                    <button type="button" aria-label={`Quitar una unidad de ${item.nombre}`}
                        disabled={item.cantidad <= 1} onClick={() => cambiar(item.id, -1)}>−</button>
                    <span>{item.cantidad}</span>
                    <button type="button" aria-label={`Agregar una unidad de ${item.nombre}`}
                        disabled={item.cantidad >= item.stock} onClick={() => cambiar(item.id, 1)}>+</button>
                </div>
            </td>
            <td className="num">{dinero(item.precio * item.cantidad)}</td>
            <td>
                <button type="button" className="boton boton-quitar"
                    aria-label={`Quitar ${item.nombre} del carrito`} onClick={() => quitar(item.id)}>Quitar</button>
            </td>
        </tr>
    );
}

function PaginaCarrito() {
    const [items, setItems] = useState(() => Carrito.leer());
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);

    const refrescar = () => setItems(Carrito.leer());
    const cambiar = (id, delta) => { Carrito.cambiarCantidad(id, delta); refrescar(); };
    const quitar = (id) => { Carrito.quitar(id); refrescar(); };
    const vaciar = () => { Carrito.vaciar(); refrescar(); };

    async function realizarPedido() {
        const token = tokenGuardado();
        if (!token) return irALogin();

        setEnviando(true);
        setError('');
        try {
            // Solo se envían id y cantidad: el servidor decide precios y stock.
            const datos = { items: items.map((i) => ({ producto: i.id, cantidad: i.cantidad })) };
            await pedir('/pedidos', { token, metodo: 'POST', datos });
            Carrito.vaciar();
            window.location.href = 'mis-pedidos.html?nuevo=1';
        } catch (fallo) {
            if (fallo.codigo === 401) return irALogin();
            setError(fallo.message);
            setEnviando(false);
        }
    }

    return (
        <>
        <Barra actual="carrito" unidades={Carrito.unidades()} />
        <main className="cliente-contenedor">
            <header className="cliente-titulo">
                <h1>Carrito</h1>
                <p>Revisa tus productos antes de realizar el pedido.</p>
            </header>

            {error && <div className="aviso aviso-error" role="alert">{error}</div>}

            <section className="tarjeta" aria-labelledby="carrito-titulo">
                <div className="tarjeta-cabecera">
                    <span id="carrito-titulo">Productos</span>
                    <span className="contador">{items.length}</span>
                </div>

                {items.length === 0 ? (
                    <div className="vacio">
                        Tu carrito está vacío. <a href="../index.html">Explorar el catálogo</a>
                    </div>
                ) : (
                    <>
                        <div className="tabla-contenedor">
                            <table className="tabla">
                                <thead>
                                    <tr>
                                        <th scope="col">Producto</th>
                                        <th scope="col">Precio</th>
                                        <th scope="col">Cantidad</th>
                                        <th scope="col">Subtotal</th>
                                        <th scope="col">Acción</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item) => (
                                        <FilaCarrito key={item.id} item={item} cambiar={cambiar} quitar={quitar} />
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="pie-carrito">
                            <div className="total-carrito">
                                <span>{Carrito.unidades()} unidades en {items.length} {items.length === 1 ? 'producto' : 'productos'}</span>
                                <strong>{dinero(Carrito.total())}</strong>
                            </div>
                            <div className="herramientas">
                                <button type="button" className="boton boton-sec" onClick={vaciar}>Vaciar carrito</button>
                                <button type="button" className="boton" disabled={enviando} onClick={realizarPedido}>
                                    {enviando ? 'Enviando…' : 'Realizar pedido'}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </main>
        </>
    );
}

createRoot(document.getElementById('cliente')).render(<PaginaCarrito />);
