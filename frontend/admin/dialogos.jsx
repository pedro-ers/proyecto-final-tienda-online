import { useState } from 'react';
import { Dialogo, Estado, Foto, Icono, ProgresoPedido } from './elementos.jsx';
import { FotoProducto } from './foto-producto.jsx';
import { dia, estadosPedido, precio } from './formato.js';

function Campo({ nombre, etiqueta, error, children }) {
    return <label className="campo-producto">
        <span>{etiqueta}</span>
        {children({ name: nombre, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${nombre}-error` : undefined })}
        {error && <span className="error-campo" id={`${nombre}-error`}>{error}</span>}
    </label>;
}

export function FormularioProducto({ producto, cerrar }) {
    const [errores, fijarErrores] = useState({});
    const [validado, fijarValidado] = useState(false);

    function validar(evento) {
        evento.preventDefault();
        const campos = evento.currentTarget.elements;
        const invalidos = {};

        if (!campos.nombre.value.trim()) invalidos.nombre = 'Escribe el nombre del producto.';
        if (!campos.categoria.value.trim()) invalidos.categoria = 'Escribe una categoría.';
        if (!campos.precio.validity.valid) invalidos.precio = 'Indica un precio desde RD$0, con hasta dos decimales.';
        if (!campos.stock.validity.valid) invalidos.stock = 'Indica una cantidad entera desde cero.';

        fijarErrores(invalidos);
        const [primero] = Object.keys(invalidos);
        fijarValidado(!primero);
        if (primero) campos[primero].focus();
    }

    function limpiarError(evento) {
        const { name } = evento.target;
        if (errores[name]) fijarErrores({ ...errores, [name]: undefined });
        if (validado) fijarValidado(false);
    }

    return (
        <Dialogo titulo={producto ? 'Editar producto' : 'Nuevo producto'}
            descripcion="Prepara la ficha del producto en un borrador local." cerrar={cerrar} amplio>
            {(salir) => (
                <form className="formulario-editor" noValidate onSubmit={validar} onInput={limpiarError}>
                    <div className="formulario-desplazable">
                        <div className="formulario-producto">
                            <FotoProducto inicial={producto?.imagen} alCambiar={() => fijarValidado(false)} />
                            <section className="formulario-campos" aria-label="Datos del producto">
                                <div className="formulario-titulo"><h3>Datos del producto</h3></div>
                                <Campo nombre="nombre" etiqueta="Nombre" error={errores.nombre}>{(atributos) => (
                                    <input {...atributos} defaultValue={producto?.nombre} placeholder="Ej. Teclado mecánico Atlas 75" required />
                                )}</Campo>
                                <Campo nombre="categoria" etiqueta="Categoría" error={errores.categoria}>{(atributos) => (
                                    <input {...atributos} defaultValue={producto?.categoria} placeholder="Ej. Teclados" required />
                                )}</Campo>
                                <div className="campos-pareados">
                                    <Campo nombre="precio" etiqueta="Precio (RD$)" error={errores.precio}>{(atributos) => (
                                        <input {...atributos} type="number" min="0" step="0.01" defaultValue={producto?.precio} placeholder="0.00" required />
                                    )}</Campo>
                                    <Campo nombre="stock" etiqueta="Stock" error={errores.stock}>{(atributos) => (
                                        <input {...atributos} type="number" min="0" step="1" defaultValue={producto?.stock} placeholder="0" required />
                                    )}</Campo>
                                </div>
                                <label className="campo-producto"><span>Descripción <small>Opcional</small></span>
                                    <textarea name="descripcion" rows="3" defaultValue={producto?.descripcion} placeholder="Añade características relevantes del producto." />
                                </label>
                            </section>
                        </div>
                        <div className="aviso-formulario" role="status">{validado && <div className="aviso-exito">
                            <Icono tipo="marca" /><p><strong>Borrador validado.</strong> Puedes seguir revisándolo antes de conectar el inventario.</p>
                        </div>}</div>
                    </div>
                    <footer className="dialogo-pie">
                        <button type="button" className="boton boton--secundario" onClick={salir}>Cerrar</button>
                        <button type="submit" className="boton boton--primario">Validar borrador</button>
                    </footer>
                </form>
            )}
        </Dialogo>
    );
}

export function RevisarEliminacion({ producto, cerrar }) {
    return (
        <Dialogo titulo="Eliminar producto" descripcion="Revisa qué producto se eliminaría del inventario." cerrar={cerrar}>
            {(salir) => <>
                <div className="producto-confirmacion"><Foto imagen={producto.imagen} /><strong>{producto.nombre}</strong></div>
                <p className="mensaje-peligro"><Icono tipo="alerta" />La eliminación estará disponible cuando se conecte la API de productos.</p>
                <footer className="dialogo-pie">
                    <button type="button" className="boton boton--secundario" onClick={salir}>Cancelar</button>
                    <button type="button" className="boton boton--peligro" disabled>Eliminar producto</button>
                </footer>
            </>}
        </Dialogo>
    );
}

export function DetallePedido({ pedido, cerrar }) {
    const [estado, fijarEstado] = useState(pedido.estado);
    const [vistaPrevia, fijarVistaPrevia] = useState('');

    return (
        <Dialogo titulo={`Pedido #${pedido._id}`} descripcion={`${pedido.usuario} · ${dia(pedido.fecha)}`} cerrar={cerrar} detalle>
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
                        <label>Nuevo estado <select value={estado} onChange={(evento) => { fijarEstado(evento.target.value); fijarVistaPrevia(''); }}>
                            {Object.entries(estadosPedido).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
                        </select></label>
                        <button type="button" className="boton boton--secundario" disabled={estado === pedido.estado}
                            onClick={() => fijarVistaPrevia(estado)}>Previsualizar cambio <Icono tipo="flecha" /></button>
                        <p className="ayuda-campo">El cambio se guarda cuando la API está conectada.</p>
                    </section>
                </div>
                <div className="aviso-formulario" role="status">{vistaPrevia && <div className="aviso-vista-previa">
                    <Icono tipo="lista" /><p><strong>Vista previa: {estadosPedido[vistaPrevia]}.</strong> El estado actual es {estadosPedido[pedido.estado].toLowerCase()}.</p>
                </div>}</div>
                <footer className="dialogo-pie"><button type="button" className="boton boton--secundario" onClick={salir}>Cerrar detalle</button></footer>
            </>}
        </Dialogo>
    );
}
