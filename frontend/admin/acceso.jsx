import { useEffect, useState } from 'react';
import { rechazoSesion } from './api.js';
import { cerrarSesion, comprobarSesion, iniciarSesion, tokenGuardado, venceEn } from './sesion.js';
import '../css/acceso.css';

const mensajeSesion = (codigo) => codigo === 403
    ? 'Esta cuenta no tiene permisos de administrador.'
    : 'Tu sesión venció. Inicia sesión de nuevo.';

function FormularioAcceso({ autenticar, enviando, aviso }) {
    const [visible, fijarVisible] = useState(false);
    const [errores, fijarErrores] = useState({});

    function validar(campo) {
        const { name, validity } = campo;
        let mensaje = '';
        if (validity.valueMissing) mensaje = name === 'email' ? 'Escribe tu correo electrónico.' : 'Escribe tu contraseña.';
        else if (validity.typeMismatch) mensaje = 'Escribe un correo electrónico válido.';
        fijarErrores((anteriores) => ({ ...anteriores, [name]: mensaje }));
    }

    return <form className="acceso-formulario" onSubmit={autenticar} onInvalidCapture={(evento) => validar(evento.target)}>
        <div className="acceso-campo">
            <label htmlFor="acceso-email">Correo electrónico</label>
            <div className="acceso-entrada">
                <span className="acceso-icono acceso-icono--correo" aria-hidden="true" />
                <input id="acceso-email" name="email" type="email" autoComplete="username" required
                    aria-invalid={errores.email ? true : undefined} aria-describedby={errores.email ? 'acceso-error-email' : undefined}
                    onBlur={(evento) => { if (evento.currentTarget.value) validar(evento.currentTarget); }}
                    onChange={(evento) => { if (errores.email) validar(evento.currentTarget); }} />
            </div>
            {errores.email && <p id="acceso-error-email" className="acceso-error-campo">{errores.email}</p>}
        </div>
        <div className="acceso-campo">
            <label htmlFor="acceso-password">Contraseña</label>
            <div className="acceso-entrada">
                <span className="acceso-icono acceso-icono--candado" aria-hidden="true" />
                <input id="acceso-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required
                    aria-invalid={errores.password ? true : undefined} aria-describedby={errores.password ? 'acceso-error-password' : undefined}
                    onChange={(evento) => { if (errores.password) validar(evento.currentTarget); }} />
                <button type="button" className="acceso-revelar" aria-controls="acceso-password"
                    aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => fijarVisible(!visible)}>
                    <span className={`acceso-icono acceso-icono--${visible ? 'oculto' : 'ojo'}`} aria-hidden="true" />
                    {visible ? 'Ocultar' : 'Mostrar'}
                </button>
            </div>
            {errores.password && <p id="acceso-error-password" className="acceso-error-campo">{errores.password}</p>}
        </div>
        {aviso && <p className="acceso-aviso" role="alert">{aviso}</p>}
        <button className="boton boton--primario acceso-entrar" disabled={enviando} aria-busy={enviando}>
            {enviando ? 'Ingresando…' : 'Iniciar sesión'}
            {enviando ? <span className="acceso-cargando" aria-hidden="true" /> : <span className="acceso-flecha" aria-hidden="true">→</span>}
        </button>
    </form>;
}

export function AccesoAdmin({ children }) {
    const [token, fijarToken] = useState(tokenGuardado);
    const [verificado, fijarVerificado] = useState(null);
    const [aviso, fijarAviso] = useState('');
    const [enviando, fijarEnviando] = useState(false);
    const [reintento, fijarReintento] = useState(0);

    function salir(mensaje = '') {
        cerrarSesion();
        fijarToken(null);
        fijarVerificado(null);
        fijarAviso(mensaje);
    }

    useEffect(() => {
        if (!token) return;
        let vigente = true;
        let vencimiento;

        comprobarSesion(token).then(() => {
            if (!vigente) return;
            fijarVerificado(token);
            vencimiento = window.setTimeout(() => salir(mensajeSesion(401)), Math.max(0, venceEn(token) - Date.now()));
        }).catch((error) => {
            if (!vigente) return;
            if ([401, 403].includes(error.codigo)) salir(mensajeSesion(error.codigo));
            else fijarAviso(error.message);
        });

        const rechazar = ({ detail }) => {
            if (detail.token === token && tokenGuardado() === token) salir(mensajeSesion(detail.codigo));
        };
        window.addEventListener(rechazoSesion, rechazar);
        return () => {
            vigente = false;
            window.clearTimeout(vencimiento);
            window.removeEventListener(rechazoSesion, rechazar);
        };
    }, [token, reintento]);

    useEffect(() => {
        const sincronizar = (evento) => {
            if (evento.key === 'token' || evento.key === null) {
                fijarVerificado(null);
                fijarAviso('');
                fijarToken(tokenGuardado());
            }
        };
        window.addEventListener('storage', sincronizar);
        return () => window.removeEventListener('storage', sincronizar);
    }, []);

    async function autenticar(evento) {
        evento.preventDefault();
        const credenciales = Object.fromEntries(new FormData(evento.currentTarget));
        fijarEnviando(true);
        fijarAviso('');
        try {
            fijarToken(await iniciarSesion(credenciales));
        } catch (error) {
            fijarAviso(error.codigo === 403 ? mensajeSesion(403) : error.message);
        } finally {
            fijarEnviando(false);
        }
    }

    if (token && verificado === token) return children({ token, salir: () => salir() });

    return <main className="acceso">
        <section className="acceso-columna" aria-labelledby="acceso-admin">
            <div className="acceso-marca"><span className="acceso-simbolo" aria-hidden="true">N</span><span>NEXO</span></div>
            <div className="acceso-contenido">
                <header className="acceso-titulo">
                    <h1 id="acceso-admin">Acceso administrativo</h1>
                    <p className="acceso-intro">Usa tu cuenta para gestionar productos y pedidos.</p>
                </header>
                {token ? <div className="acceso-verificacion">
                    {aviso ? <>
                        <p className="acceso-aviso" role="alert">{aviso}</p>
                        <div className="acceso-acciones">
                            <button type="button" className="boton boton--primario" onClick={() => { fijarAviso(''); fijarReintento(reintento + 1); }}>Reintentar</button>
                            <button type="button" className="boton boton--secundario" onClick={() => salir()}>Cerrar sesión</button>
                        </div>
                    </> : <p role="status">Verificando sesión…</p>}
                </div> : <FormularioAcceso autenticar={autenticar} enviando={enviando} aviso={aviso} />}
            </div>
            <footer className="acceso-pie"><span className="acceso-icono acceso-icono--candado" aria-hidden="true" />
                Solo para cuentas de administración
            </footer>
        </section>
        <aside className="acceso-hero" aria-labelledby="acceso-operaciones">
            <div className="acceso-editorial">
                <p>NEXO <span aria-hidden="true">/</span> Operaciones</p>
                <h2 id="acceso-operaciones">Gestión comercial</h2>
            </div>
        </aside>
    </main>;
}
