import { useState } from 'react';
import { Dialogo, Foto, Icono } from './elementos.jsx';
import { FotoProducto } from './foto-producto.jsx';
import { eliminarProducto, guardarProducto } from './productos.js';

function Campo({ nombre, etiqueta, error, children }) {
    return <label className="campo-producto">
        <span>{etiqueta}</span>
        {children({ name: nombre, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${nombre}-error` : undefined })}
        {error && <span className="error-campo" id={`${nombre}-error`}>{error}</span>}
    </label>;
}

export function FormularioProducto({ producto, token, cerrar, alCompletar }) {
    const [errores, fijarErrores] = useState({});
    const [validado, fijarValidado] = useState(false);
    const [archivo, fijarArchivo] = useState(null);
    const [preparandoFoto, fijarPreparandoFoto] = useState(false);
    const [enviando, fijarEnviando] = useState(false);
    const [fallo, fijarFallo] = useState('');

    async function validar(evento) {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        const campos = formulario.elements;
        const invalidos = {};

        if (!campos.nombre.value.trim()) invalidos.nombre = 'Escribe el nombre del producto.';
        if (!campos.categoria.value.trim()) invalidos.categoria = 'Escribe una categoría.';
        if (!campos.precio.validity.valid) invalidos.precio = 'Indica un precio mayor que RD$0, con hasta dos decimales.';
        if (!campos.stock.validity.valid) invalidos.stock = 'Indica una cantidad entera desde cero.';
        if (token && !campos.descripcion.value.trim()) invalidos.descripcion = 'Escribe la descripción del producto.';

        fijarErrores(invalidos);
        const [primero] = Object.keys(invalidos);
        if (primero) {
            campos[primero].focus();
            return;
        }
        if (!token) {
            fijarValidado(true);
            return;
        }
        if (!producto && !archivo) {
            fijarFallo('La foto del producto es obligatoria.');
            return;
        }

        fijarEnviando(true);
        fijarFallo('');
        try {
            const { mensaje } = await guardarProducto(token, producto?.id, new FormData(formulario), archivo);
            alCompletar(mensaje);
        } catch (error) {
            fijarFallo(error.message);
        } finally {
            fijarEnviando(false);
        }
    }

    function limpiarError(evento) {
        const { name } = evento.target;
        if (errores[name]) fijarErrores({ ...errores, [name]: undefined });
        if (validado) fijarValidado(false);
        if (fallo) fijarFallo('');
    }

    return (
        <Dialogo titulo={producto ? 'Editar producto' : 'Nuevo producto'}
            descripcion={token ? 'Completa la ficha del producto.' : 'Prepara la ficha del producto en un borrador local.'} cerrar={cerrar} ocupado={enviando} amplio>
            {(salir) => (
                <form className="formulario-editor" noValidate onSubmit={validar} onInput={limpiarError}>
                    <div className="formulario-desplazable">
                        <div className="formulario-producto">
                            <FotoProducto inicial={producto?.imagen} conservarInicial={Boolean(token && producto)}
                                alCargar={fijarPreparandoFoto} alCambiar={(seleccion) => { fijarArchivo(seleccion); fijarValidado(false); fijarFallo(''); }} />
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
                                        <input {...atributos} type="number" min="0.01" step="0.01" defaultValue={producto?.precio} placeholder="0.00" required />
                                    )}</Campo>
                                    <Campo nombre="stock" etiqueta="Stock" error={errores.stock}>{(atributos) => (
                                        <input {...atributos} type="number" min="0" step="1" defaultValue={producto?.stock} placeholder="0" required />
                                    )}</Campo>
                                </div>
                                <Campo nombre="descripcion" etiqueta="Descripción" error={errores.descripcion}>{(atributos) => (
                                    <textarea {...atributos} rows="3" defaultValue={producto?.descripcion} placeholder="Añade características relevantes del producto." required={Boolean(token)} />
                                )}</Campo>
                            </section>
                        </div>
                        <div className="aviso-formulario" role="status">{validado && <div className="aviso-exito">
                            <Icono tipo="marca" /><p><strong>Borrador validado.</strong> Puedes seguir revisándolo antes de conectar el inventario.</p>
                        </div>}</div>
                        {fallo && <p className="error-campo" role="alert">{fallo}</p>}
                    </div>
                    <footer className="dialogo-pie">
                        <button type="button" className="boton boton--secundario" onClick={salir} disabled={enviando}>Cerrar</button>
                        <button type="submit" className="boton boton--primario" disabled={enviando || preparandoFoto}>
                            {enviando ? 'Guardando…' : token ? 'Guardar producto' : 'Validar borrador'}
                        </button>
                    </footer>
                </form>
            )}
        </Dialogo>
    );
}

export function RevisarEliminacion({ producto, token, cerrar, alCompletar }) {
    const [enviando, fijarEnviando] = useState(false);
    const [fallo, fijarFallo] = useState('');

    async function eliminar() {
        fijarEnviando(true);
        fijarFallo('');
        try {
            const { mensaje } = await eliminarProducto(token, producto.id);
            alCompletar(mensaje || 'Producto eliminado');
        } catch (error) {
            fijarFallo(error.message);
        } finally {
            fijarEnviando(false);
        }
    }

    return (
        <Dialogo titulo="Eliminar producto" descripcion="Confirma el producto que deseas retirar del inventario." cerrar={cerrar} ocupado={enviando}>
            {(salir) => <>
                <div className="producto-confirmacion"><Foto imagen={producto.imagen} /><strong>{producto.nombre}</strong></div>
                <p className="mensaje-peligro"><Icono tipo="alerta" />{token ? 'Esta acción es permanente.' : 'La eliminación estará disponible cuando se conecte la API de productos.'}</p>
                {fallo && <p className="error-campo" role="alert">{fallo}</p>}
                <footer className="dialogo-pie">
                    <button type="button" className="boton boton--secundario" onClick={salir} disabled={enviando}>Cancelar</button>
                    <button type="button" className="boton boton--peligro" onClick={eliminar} disabled={!token || enviando}>{enviando ? 'Eliminando…' : 'Eliminar producto'}</button>
                </footer>
            </>}
        </Dialogo>
    );
}
