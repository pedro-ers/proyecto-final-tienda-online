import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { estadosPedido } from './formato.js';

export function Icono({ tipo }) {
    return <span aria-hidden="true" className={`icono icono--${tipo}`} />;
}

export function Foto({ imagen, grande = false }) {
    const estilo = imagen ? {
        backgroundImage: `url(${JSON.stringify(imagen.url)})`,
        backgroundPosition: imagen.posicion,
        backgroundSize: imagen.mosaico ? '300% 200%' : 'contain'
    } : undefined;

    return (
        <div className={`foto${grande ? ' foto--grande' : ''}`} style={estilo} aria-hidden={!grande || undefined}
            role={grande && imagen ? 'img' : undefined} aria-label={grande && imagen ? 'Previsualización de la fotografía' : undefined}>
            {!imagen && <><Icono tipo="foto" />{grande && <span>Vista previa de la fotografía</span>}</>}
        </div>
    );
}

export function Estado({ valor, etiquetas }) {
    return <span className={`estado estado--${valor}`}>{etiquetas[valor]}</span>;
}

const etapas = Object.entries(estadosPedido);

export function ProgresoPedido({ estado, compacto = false }) {
    const actual = etapas.findIndex(([valor]) => valor === estado);
    if (compacto) {
        return <span className="progreso-compacto" aria-hidden="true">
            {etapas.map(([valor], indice) => <i key={valor} className={indice <= actual ? `progreso-lleno progreso-lleno--${estado}` : ''} />)}
        </span>;
    }

    return <ol className={`progreso-pedido progreso-pedido--${estado}`} aria-label="Progreso del pedido">
        {etapas.map(([valor, etiqueta], indice) => (
            <li key={valor} className={indice < actual ? 'etapa-completa' : undefined} aria-current={indice === actual ? 'step' : undefined}>
                <span className="etapa-icono" aria-hidden="true"><Icono tipo={indice < actual ? 'marca' : ['reloj', 'flecha', 'marca'][indice]} /></span>
                <span>{etiqueta}</span>
            </li>
        ))}
    </ol>;
}

export function Dialogo({ titulo, descripcion, cerrar, children, amplio = false, detalle = false, ocupado = false }) {
    const dialogo = useRef(null);
    const espera = useRef(null);
    const tituloId = useId();
    const descripcionId = useId();

    useEffect(() => {
        dialogo.current.showModal();
        return () => window.clearTimeout(espera.current);
    }, []);

    function solicitarCierre() {
        if (ocupado || espera.current !== null) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            dialogo.current.close();
            return;
        }
        dialogo.current.classList.add('dialogo--cerrando');
        espera.current = window.setTimeout(() => dialogo.current?.close(), 180);
    }

    return (
        <dialog ref={dialogo} className={`dialogo${amplio ? ' dialogo--amplio' : ''}${detalle ? ' dialogo--detalle' : ''}`}
            aria-labelledby={tituloId} aria-describedby={descripcionId}
            onClose={cerrar} onCancel={(evento) => { evento.preventDefault(); solicitarCierre(); }}
            onClick={(evento) => { if (evento.target === evento.currentTarget) solicitarCierre(); }}>
            <div className="dialogo-contenido">
                <header className="dialogo-cabecera">
                    <div><h2 id={tituloId}>{titulo}</h2><p id={descripcionId}>{descripcion}</p></div>
                    <button type="button" className="boton-icono" aria-label="Cerrar" disabled={ocupado} onClick={solicitarCierre} autoFocus>×</button>
                </header>
                {children(solicitarCierre)}
            </div>
        </dialog>
    );
}

export function MenuProducto({ nombre, editar, revisarEliminacion }) {
    const id = useId();
    const disparador = useRef(null);
    const menu = useRef(null);
    const [posicion, fijarPosicion] = useState(null);

    useEffect(() => {
        if (!posicion) return;
        menu.current.querySelector('button').focus();

        const cerrarFuera = (evento) => {
            if (!menu.current?.contains(evento.target) && !disparador.current?.contains(evento.target)) fijarPosicion(null);
        };
        const cerrarAlMover = () => fijarPosicion(null);
        document.addEventListener('pointerdown', cerrarFuera);
        window.addEventListener('resize', cerrarAlMover);
        window.addEventListener('scroll', cerrarAlMover, true);
        return () => {
            document.removeEventListener('pointerdown', cerrarFuera);
            window.removeEventListener('resize', cerrarAlMover);
            window.removeEventListener('scroll', cerrarAlMover, true);
        };
    }, [posicion]);

    function alternar() {
        const rect = disparador.current.getBoundingClientRect();
        fijarPosicion(posicion ? null : {
            right: window.innerWidth - rect.right,
            ...(window.innerHeight - rect.bottom > 104 ? { top: rect.bottom + 6 } : { bottom: window.innerHeight - rect.top + 6 })
        });
    }

    function elegir(accion) {
        fijarPosicion(null);
        disparador.current.focus();
        accion?.();
    }

    return (
        <>
            <button type="button" ref={disparador} className="boton-icono puntos" aria-label={`Acciones para ${nombre}`}
                aria-expanded={Boolean(posicion)} aria-controls={posicion ? id : undefined} onClick={alternar}>···</button>
            {posicion && createPortal(
                <div ref={menu} id={id} className="menu-producto" style={posicion} aria-label={`Acciones para ${nombre}`}
                    onBlur={(evento) => { if (!evento.currentTarget.contains(evento.relatedTarget)) fijarPosicion(null); }}
                    onKeyDown={(evento) => { if (evento.key === 'Escape') elegir(); }}>
                    <button type="button" onClick={() => elegir(editar)}><Icono tipo="editar" />Editar producto</button>
                    <button type="button" className="texto-peligro" onClick={() => elegir(revisarEliminacion)}><Icono tipo="papelera" />Eliminar producto</button>
                </div>, document.body
            )}
        </>
    );
}
