import { disponibilidad, disponibilidades, dia, estadosPedido, numero, precio } from './formato.js';
import { Estado, Foto, Icono, MenuProducto, ProgresoPedido } from './elementos.jsx';

export function TablaProductos({ productos, mayorStock, editar, revisarEliminacion }) {
    return (
        <table className="tabla tabla-productos" aria-label="Inventario de productos">
            <thead><tr>
                <th scope="col">Producto</th><th scope="col">Categoría</th><th scope="col">Precio</th>
                <th scope="col">Stock</th><th scope="col">Disponibilidad</th><th scope="col" className="columna-accion">Acciones</th>
            </tr></thead>
            <tbody>{productos.map((producto) => (
                <tr key={producto.id}>
                    <th scope="row"><div className="celda-producto">
                        <Foto imagen={producto.imagen} />
                        <div><strong>{producto.nombre}</strong><small>{producto.descripcion}</small>
                            <span className="dato-compacto" aria-hidden="true">{precio(producto.precio)} · {numero(producto.stock)} en stock</span>
                        </div>
                    </div></th>
                    <td><span className="categoria">{producto.categoria}</span></td>
                    <td className="valor">{precio(producto.precio)}</td>
                    <td className="valor">
                        <div className={`stock stock--${disponibilidad(producto.stock)}`}>
                            <span>{numero(producto.stock)} <small>uds.</small></span>
                            <span className="stock-pista" aria-hidden="true"><i style={{ '--cantidad': mayorStock ? producto.stock / mayorStock : 0 }} /></span>
                        </div>
                    </td>
                    <td><Estado valor={disponibilidad(producto.stock)} etiquetas={disponibilidades} /></td>
                    <td className="columna-accion"><MenuProducto nombre={producto.nombre}
                        editar={() => editar(producto)} revisarEliminacion={() => revisarEliminacion(producto)} /></td>
                </tr>
            ))}</tbody>
        </table>
    );
}

export function TablaPedidos({ pedidos, mostrarDetalle }) {
    return (
        <table className="tabla tabla-pedidos" aria-label="Listado de pedidos">
            <thead><tr>
                <th scope="col">Pedido</th><th scope="col">Fecha</th><th scope="col">Cliente</th>
                <th scope="col">Productos</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col" className="columna-accion">Acción</th>
            </tr></thead>
            <tbody>{pedidos.map((pedido) => {
                const articulos = pedido.items.length;
                const extra = articulos > 1 ? ` + ${articulos - 1}` : '';
                return (
                    <tr key={pedido._id}>
                        <th scope="row" className="referencia">#{pedido._id}
                            <span className="dato-compacto" aria-hidden="true"><Estado valor={pedido.estado} etiquetas={estadosPedido} /></span>
                        </th>
                        <td className="valor"><time dateTime={pedido.fecha}>{dia(pedido.fecha)}</time></td>
                        <td className="cliente">{pedido.usuario}</td>
                        <td className="celda-items">
                            <div className="pedido-producto" title={pedido.items.map(({ nombre }) => nombre).join(', ')}>
                                {pedido.items[0]?.imagen && <Foto imagen={pedido.items[0].imagen} />}
                                <span>{pedido.items[0]?.nombre ?? '—'}{extra}</span>
                            </div>
                        </td>
                        <td className="valor">{precio(pedido.total)}</td>
                        <td><div className="estado-pedido"><Estado valor={pedido.estado} etiquetas={estadosPedido} /><ProgresoPedido estado={pedido.estado} compacto /></div></td>
                        <td className="columna-accion"><button type="button" className="boton boton--detalle"
                            aria-label={`Ver detalle de ${pedido._id}`} onClick={() => mostrarDetalle(pedido)}><span>Detalles</span><Icono tipo="flecha" /></button></td>
                    </tr>
                );
            })}</tbody>
        </table>
    );
}
