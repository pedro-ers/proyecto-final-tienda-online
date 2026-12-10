import { useEffect, useRef, useState } from 'react';
import { Foto, Icono } from './elementos.jsx';

const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];

export function FotoProducto({ inicial, alCambiar, alCargar, conservarInicial }) {
    const entrada = useRef(null);
    const botonElegir = useRef(null);
    const botonReemplazar = useRef(null);
    const urlLocal = useRef('');
    const revision = useRef(0);
    const [imagen, fijarImagen] = useState(inicial);
    const [nombreArchivo, fijarNombreArchivo] = useState('');
    const [arrastrando, fijarArrastrando] = useState(false);
    const [cargando, fijarCargando] = useState(false);
    const [error, fijarError] = useState('');

    useEffect(() => () => {
        revision.current += 1;
        URL.revokeObjectURL(urlLocal.current);
    }, []);

    async function elegir(archivos) {
        if (!archivos.length) return;
        const devolverFoco = document.activeElement === botonElegir.current;
        const solicitud = ++revision.current;
        fijarError('');

        const [archivo] = archivos;
        if (archivos.length !== 1 || !tiposPermitidos.includes(archivo.type)) {
            fijarCargando(false);
            alCargar(false);
            fijarError('Selecciona una sola imagen JPG, PNG o WebP.');
            return;
        }
        if (archivo.size > 5 * 1024 * 1024) {
            fijarCargando(false);
            alCargar(false);
            fijarError('La imagen no puede superar los 5 MB.');
            return;
        }

        fijarCargando(true);
        alCargar(true);
        const url = URL.createObjectURL(archivo);
        const candidata = new Image();
        candidata.src = url;

        try {
            await candidata.decode();
            if (solicitud !== revision.current) {
                URL.revokeObjectURL(url);
                return;
            }
            URL.revokeObjectURL(urlLocal.current);
            urlLocal.current = url;
            fijarImagen({ url });
            fijarNombreArchivo(archivo.name);
            alCambiar(archivo);
            if (devolverFoco) requestAnimationFrame(() => botonReemplazar.current?.focus());
        } catch {
            URL.revokeObjectURL(url);
            if (solicitud === revision.current) fijarError('No pudimos abrir esa imagen. Selecciona otro archivo.');
        } finally {
            if (solicitud === revision.current) {
                fijarCargando(false);
                alCargar(false);
            }
        }
    }

    function retirar() {
        revision.current += 1;
        URL.revokeObjectURL(urlLocal.current);
        urlLocal.current = '';
        fijarImagen(conservarInicial ? inicial : null);
        fijarNombreArchivo('');
        fijarError('');
        fijarCargando(false);
        alCargar(false);
        alCambiar(null);
        requestAnimationFrame(() => (botonElegir.current || botonReemplazar.current)?.focus());
    }

    return <section className="formulario-foto" aria-label="Fotografía del producto">
        <div className="formulario-titulo"><h3>Fotografía</h3><span>1 imagen</span></div>
        <input ref={entrada} hidden type="file" id="foto-local" accept={tiposPermitidos.join(',')}
            onChange={(evento) => { elegir(evento.target.files); evento.target.value = ''; }} />
        <div className={`zona-foto${arrastrando ? ' zona-foto--activa' : ''}${imagen ? ' zona-foto--con-imagen' : ''}`}
            aria-busy={cargando}
            onDragOver={(evento) => { evento.preventDefault(); fijarArrastrando(true); }}
            onDragLeave={(evento) => { if (!evento.currentTarget.contains(evento.relatedTarget)) fijarArrastrando(false); }}
            onDrop={(evento) => { evento.preventDefault(); fijarArrastrando(false); elegir(evento.dataTransfer.files); }}>
            {imagen ? <Foto key={imagen.url} imagen={imagen} grande /> : (
                <button ref={botonElegir} type="button" className="zona-elegir" onClick={() => entrada.current.click()} aria-describedby="formatos-foto">
                    <span className="zona-foto-icono"><Icono tipo="subir" /></span>
                    <strong>Seleccionar fotografía</strong><span>o arrastra una imagen aquí</span>
                </button>
            )}
            {cargando && <span className="foto-cargando" role="status">Preparando vista previa…</span>}
        </div>
        <div className="foto-herramientas">
            <span className="foto-archivo" title={nombreArchivo}>{nombreArchivo || (imagen ? 'Fotografía actual' : 'Vista previa local')}</span>
            {imagen && <div className="foto-acciones">
                <button ref={botonReemplazar} type="button" className="boton boton--texto" onClick={() => entrada.current.click()}>Reemplazar</button>
                {(!conservarInicial || nombreArchivo) && <button type="button" className="boton boton--texto texto-peligro" onClick={retirar}>Retirar</button>}
            </div>}
        </div>
        <p className="ayuda-campo" id="formatos-foto">JPG, PNG o WebP. Máximo 5 MB.</p>
        {error && <p className="error-campo" role="alert">{error}</p>}
    </section>;
}
