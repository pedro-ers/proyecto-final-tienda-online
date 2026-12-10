import { useState } from 'react';
import { Dialogo, Estado, Foto, Icono, ProgresoPedido } from './elementos.jsx';
import { dia, estadosPedido, precio } from './formato.js';
import { cambiarEstadoPedido } from './pedidos.js';

export { FormularioProducto, RevisarEliminacion } from './producto-dialogos.jsx';

export function DetallePedido({ pedido, token, cerrar, alCompletar }) {
    const [estado, fijarEstado] = useState(pedido.estado);
    const [vistaPrevia, fijarVistaPrevia] = useState('');
    const [enviando, fijarEnviando] = useState(false);
    const [fallo, fijarFallo] = useState('');

    async function actualizar() {
        if (!token) {
            fijarVistaPrevia(estado);
            return;
        }
        fijarEnviando(true);
        fijarFallo('');
        try {
            const actualizado = await cambiarEstadoPedido(token, pedido._id, estado);
            alCompletar(`Estado actualizado a ${estadosPedido[actualizado.estado].toLowerCase()}.`);
        } catch (error) {
            fijarFallo(error.message);
        } finally {
            fijarEnviando(false);
        }
    }

    return (
        <Dialogo titulo={`Pedido #${pedido._id}`} descripcion={`${pedido.usuario} · ${dia(pedido.fecha)}`} cerrar={cerrar} ocupado={enviando} detalle>
            {(salir) => <>
                <div className="detalle-cabecera"><strong>Estado actual</strong><Estado valor={pedido.estado} etiquetas={estadosPedido} /></div>
                <div className="detalle-progreso"><ProgresoPedido estado={vistaPrevia || pedido.estado} /></div>
                <div className="detalle-contenido">
                    <section aria-label="Productos del pedido">
                        <h3>Productos del pedido</h3>
                        <ul className="detalle-articulos">{pedido.items.map((item) => (
                            <li key={item.producto}><Foto imagen={item.imagen} /><span>{item.nombre}
                                <small>{item.cantidad} × {precio(item.precio)}</small></span><strong>{precio(item.precio * item.cantidad)}</strong></li>
                        ))}</ul>
                        <div className="detalle-total"><strong>Total</strong><strong>{precio(pedido.total)}</strong></div>
                    </section>
                    <section className="detalle-estado">
                        <h3>Actualizar estado</h3>
                        <label>Nuevo estado <select value={estado} disabled={enviando} onChange={(evento) => { fijarEstado(evento.target.value); fijarVistaPrevia(''); fijarFallo(''); }}>
                            {Object.entries(estadosPedido).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
                        </select></label>
                        <button type="button" className="boton boton--secundario" disabled={enviando || estado === pedido.estado}
                            onClick={actualizar}>{enviando ? 'Guardando…' : token ? 'Guardar estado' : 'Previsualizar cambio'} <Icono tipo="flecha" /></button>
                        {!token && <p className="ayuda-campo">El cambio se guarda cuando la API está conectada.</p>}
                        {fallo && <p className="error-campo" role="alert">{fallo}</p>}
                    </section>
                </div>
                <div className="aviso-formulario" role="status">{vistaPrevia && <div className="aviso-vista-previa">
                    <Icono tipo="lista" /><p><strong>Vista previa: {estadosPedido[vistaPrevia]}.</strong> El estado actual es {estadosPedido[pedido.estado].toLowerCase()}.</p>
                </div>}</div>
                <footer className="dialogo-pie"><button type="button" className="boton boton--secundario" onClick={salir} disabled={enviando}>Cerrar detalle</button></footer>
            </>}
        </Dialogo>
    );
}
