import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../src/context/useAuth'
import { DetallePedido, FormularioProducto, RevisarEliminacion } from './dialogos.jsx'
import { Icono } from './elementos.jsx'
import { disponibilidad, disponibilidades, estadosPedido, numero } from './formato.js'
import { cargarRegistros, demostracion } from './servicio.js'
import { TablaPedidos, TablaProductos } from './tablas.jsx'
import adminCss from '../css/admin.css?url'

const titulos = {
    productos: { menu: 'Productos', titulo: 'Inventario', descripcion: 'Administra el catálogo, los precios y las existencias.' },
    pedidos: { menu: 'Pedidos', titulo: 'Pedidos', descripcion: 'Consulta cada compra y revisa su estado de entrega.' }
};

const normalizar = (valor) => valor.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');

// El CSS del panel está pensado como documento independiente y define
// variables y reglas globales. Para no romper los estilos de la tienda,
// se carga solo mientras el panel está montado y se retira al salir.
function useEstilosAdmin() {
    useEffect(() => {
        const tituloAnterior = document.title;
        const enlace = document.createElement('link');
        enlace.rel = 'stylesheet';
        enlace.href = adminCss;
        enlace.dataset.estilosAdmin = 'true';
        document.head.append(enlace);
        document.title = 'NEXO | Administración';
        return () => {
            enlace.remove();
            document.title = tituloAnterior;
        };
    }, []);
}

function EstadoVista({ fase, seccion, reintentar, limpiar, error }) {
    if (fase === 'carga') {
        return <div className="tabla-esqueleto" role="status">
            <span className="solo-lectores">Cargando registros</span>
            {[0, 1, 2, 3].map((fila) => <div className="esqueleto-fila" key={fila} aria-hidden="true"><i /><i /><i /><i /></div>)}
        </div>;
    }

    const mensajes = {
        error: ['No se pudieron cargar los registros', error || 'Intenta cargarlos de nuevo.'],
        pendiente: [`API de ${seccion} pendiente`, 'Los registros aparecerán cuando el servicio esté conectado.'],
        sinRegistros: [`Aún no hay ${seccion}`, 'Los registros nuevos aparecerán aquí.'],
        sinResultados: ['No hay coincidencias', 'Cambia la búsqueda o restablece los filtros.']
    };
    const [titulo, descripcion] = mensajes[fase];

    return (
        <div className={`estado-vista${fase === 'error' ? ' estado-vista--error' : ''}`} role={fase === 'error' ? 'alert' : 'status'}>
            <span className="estado-vista-icono"><Icono tipo={fase === 'sinResultados' ? 'buscar' : 'lista'} /></span>
            <strong>{titulo}</strong><p>{descripcion}</p>
            {fase === 'error' && <button className="boton boton--secundario" type="button" onClick={reintentar}>Reintentar</button>}
            {fase === 'sinResultados' && <button className="boton boton--secundario" type="button" onClick={limpiar}>Limpiar filtros</button>}
        </div>
    );
}

function ResumenRegistros({ esProductos, registros }) {
    const conteo = (valor) => registros.filter((registro) => (
        esProductos ? disponibilidad(registro.stock) : registro.estado
    ) === valor).length;
    const indicadores = esProductos
        ? [
            ['Referencias', registros.length, 'caja'],
            ['Unidades en stock', registros.reduce((suma, { stock }) => suma + stock, 0), 'capas'],
            ['Stock bajo', conteo('bajo'), 'alerta', 'ambar'],
            ['Agotados', conteo('agotado'), 'menos', 'rojo']
        ]
        : [
            ['Todos los pedidos', registros.length, 'lista'],
            ['Pendientes', conteo('pendiente'), 'reloj', 'ambar'],
            ['Enviados', conteo('enviado'), 'flecha', 'azul'],
            ['Entregados', conteo('entregado'), 'marca', 'verde']
        ];

    return <dl className="resumen" aria-label={esProductos ? 'Resumen de existencias' : 'Resumen de pedidos'}>
        {indicadores.map(([etiqueta, valor, icono, tono = 'neutro']) => (
            <div className="resumen-dato" key={etiqueta}>
                <span className={`resumen-icono resumen-icono--${tono}`} aria-hidden="true"><Icono tipo={icono} /></span>
                <dt>{etiqueta}</dt><dd>{numero(valor)}</dd>
            </div>
        ))}
    </dl>;
}

function Registros({ seccion, abrir, token, revision, alDisponibilidad }) {
    const esProductos = seccion === 'productos';
    const [datos, fijarDatos] = useState({ fase: 'carga', registros: [] });
    const [consulta, fijarConsulta] = useState('');
    const [categoria, fijarCategoria] = useState('');
    const [estado, fijarEstado] = useState('');
    const [intento, fijarIntento] = useState(0);

    useEffect(() => {
        let vigente = true;
        cargarRegistros(seccion, token).then(({ disponible, registros }) => {
            if (!vigente) return;
            fijarDatos({ fase: disponible ? 'listo' : 'pendiente', registros });
            alDisponibilidad(disponible ? seccion : null);
        }).catch((error) => {
            if (!vigente) return;
            fijarDatos({ fase: 'error', registros: [], error: error.message });
            alDisponibilidad(null);
        });
        return () => { vigente = false; };
    }, [seccion, intento, token, revision, alDisponibilidad]);

    const { registros } = datos;
    const mayorStock = esProductos ? registros.reduce((mayor, registro) => Math.max(mayor, registro.stock), 0) : 0;
    const categorias = esProductos ? [...new Set(registros.map(({ categoria }) => categoria))].sort() : [];
    const filtros = esProductos ? disponibilidades : estadosPedido;
    const texto = normalizar(consulta.trim());
    const visibles = registros.filter((registro) => {
        const textoRegistro = esProductos
            ? `${registro.nombre} ${registro.categoria} ${registro.descripcion}`
            : `${registro._id} ${registro.usuario} ${registro.items.map(({ nombre }) => nombre).join(' ')}`;
        const condicion = esProductos ? disponibilidad(registro.stock) : registro.estado;
        return normalizar(textoRegistro).includes(texto) && (!categoria || registro.categoria === categoria) && (!estado || condicion === estado);
    });

    function limpiar() {
        fijarConsulta('');
        fijarCategoria('');
        fijarEstado('');
    }

    function reintentar() {
        fijarDatos({ fase: 'carga', registros: [] });
        fijarIntento((anterior) => anterior + 1);
    }

    const faseVista = datos.fase !== 'listo' ? datos.fase
        : registros.length === 0 ? 'sinRegistros' : visibles.length === 0 ? 'sinResultados' : 'listo';

    return (
        <>
            {datos.fase === 'listo' && <ResumenRegistros esProductos={esProductos} registros={registros} />}
            <section className="registros" aria-labelledby="titulo-registros" aria-busy={datos.fase === 'carga'}>
                <div className="registros-barra">
                    <header className="registros-cabecera">
                        <h2 id="titulo-registros">{esProductos ? 'Productos' : 'Listado de pedidos'}</h2>
                        {datos.fase === 'listo' && <span className="total-registros" aria-live="polite">
                            {visibles.length === registros.length ? registros.length : `${visibles.length} de ${registros.length}`}
                        </span>}
                    </header>
                    <div className="herramientas">
                        <label className="buscador"><Icono tipo="buscar" />
                            <span className="solo-lectores">{esProductos ? 'Buscar productos' : 'Buscar pedidos'}</span>
                            <input type="search" value={consulta} disabled={datos.fase !== 'listo'} onChange={(evento) => fijarConsulta(evento.target.value)}
                                placeholder={esProductos ? 'Buscar por producto…' : 'Buscar por pedido, cliente o producto…'} />
                        </label>
                        <div className="filtros">
                            {esProductos && <label><span className="solo-lectores">Categoría</span>
                                <select value={categoria} disabled={datos.fase !== 'listo'} onChange={(evento) => fijarCategoria(evento.target.value)}>
                                    <option value="">Todas las categorías</option>
                                    {categorias.map((opcion) => <option key={opcion}>{opcion}</option>)}
                                </select></label>}
                            <label><span className="solo-lectores">{esProductos ? 'Disponibilidad' : 'Estado del pedido'}</span>
                                <select value={estado} disabled={datos.fase !== 'listo'} onChange={(evento) => fijarEstado(evento.target.value)}>
                                    <option value="">{esProductos ? 'Disponibilidad' : 'Todos los estados'}</option>
                                    {Object.entries(filtros).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
                                </select></label>
                        </div>
                        {(consulta || categoria || estado) && <button type="button" className="boton boton--texto" onClick={limpiar}>Limpiar</button>}
                    </div>
                </div>
                {faseVista === 'listo' ? (
                    <>
                        <p className="ayuda-tabla">Desliza la tabla para ver más columnas.</p>
                        <div className="tabla-contenedor" role="region" aria-label={`Tabla de ${seccion}`} tabIndex="0">
                            {esProductos ? <TablaProductos productos={visibles} mayorStock={mayorStock}
                                editar={(registro) => abrir({ tipo: 'producto', registro })} revisarEliminacion={(registro) => abrir({ tipo: 'eliminar', registro })} />
                                : <TablaPedidos pedidos={visibles} mostrarDetalle={(registro) => abrir({ tipo: 'pedido', registro })} />}
                        </div>
                    </>
                ) : <EstadoVista fase={faseVista} seccion={seccion} reintentar={reintentar} limpiar={limpiar} error={datos.error} />}
                {datos.fase === 'listo' && <footer className="registros-pie">
                    {visibles.length} {visibles.length === 1 ? esProductos ? 'producto' : 'pedido' : seccion}
                </footer>}
            </section>
        </>
    );
}

function Panel({ seccion, token, salir }) {
    const [dialogo, fijarDialogo] = useState(null);
    const [disponible, fijarDisponible] = useState(null);
    const [revision, fijarRevision] = useState(0);
    const [aviso, fijarAviso] = useState('');

    const { titulo, descripcion } = titulos[seccion];
    const cerrar = () => fijarDialogo(null);
    function alCompletar(mensaje) {
        fijarAviso(mensaje);
        fijarRevision((anterior) => anterior + 1);
        cerrar();
    }

    return (
        <>
            <a className="saltar" href="#contenido">Saltar al contenido</a>
            <header className="barra">
                <div className="ancho barra-contenido">
                    <Link to="/" className="marca" aria-label="NEXO, ir al inicio del panel" title="Ir al inicio del panel">
                        <span aria-hidden="true" className="marca-signo">N</span><span>NEXO</span>
                    </Link>
                    <nav aria-label="Secciones administrativas" className="navegacion">
                        {Object.entries(titulos).map(([id, datos]) => <NavLink key={id} to={`/admin/${id}`}>
                            <Icono tipo={id === 'productos' ? 'caja' : 'lista'} />{datos.menu}
                        </NavLink>)}
                    </nav>
                    {demostracion ? <span className="entorno entorno--demo">Demostración local</span>
                        : <button type="button" className="entorno" onClick={salir}>Cerrar sesión</button>}
                </div>
            </header>
            <main id="contenido" tabIndex="-1">
                <div key={seccion} className="vista">
                    <div className="encabezado">
                        <div className="ancho encabezado-contenido">
                            <div><h1>{titulo}</h1><p>{descripcion}</p></div>
                            {seccion === 'productos' && <button type="button" className="boton boton--primario" disabled={disponible !== seccion} onClick={() => fijarDialogo({ tipo: 'producto' })}>
                                <span aria-hidden="true" className="mas">+</span> Nuevo producto
                            </button>}
                        </div>
                    </div>
                    <div className="ancho cuerpo">
                        {aviso && <div className="aviso-exito" role="status">{aviso}</div>}
                        <Registros key={seccion} seccion={seccion} abrir={fijarDialogo} token={token} revision={revision} alDisponibilidad={fijarDisponible} />
                    </div>
                </div>
            </main>
            {dialogo?.tipo === 'producto' && <FormularioProducto producto={dialogo.registro} token={token} cerrar={cerrar} alCompletar={alCompletar} />}
            {dialogo?.tipo === 'eliminar' && <RevisarEliminacion producto={dialogo.registro} token={token} cerrar={cerrar} alCompletar={alCompletar} />}
            {dialogo?.tipo === 'pedido' && <DetallePedido pedido={dialogo.registro} token={token} cerrar={cerrar} alCompletar={alCompletar} />}
        </>
    );
}

// Componente que la SPA monta en /admin/productos y /admin/pedidos.
// La sesión la gestiona AuthContext; el backend sigue validando el rol.
export default function AdminPanel({ seccion = 'productos' }) {
    useEstilosAdmin();
    const { token, logout } = useAuth();
    const navigate = useNavigate();

    const salir = () => {
        logout();
        navigate('/login', { replace: true });
    };

    // key={seccion} reinicia diálogos, avisos y scroll al cambiar de sección.
    return <Panel key={seccion} seccion={seccion} token={token} salir={salir} />;
}
