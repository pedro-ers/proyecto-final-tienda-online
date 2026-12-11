// ============================================================
// MIS PEDIDOS (Integrante 3)
// ------------------------------------------------------------
// Consulta GET /pedidos/mis-pedidos y muestra fecha, productos,
// total y estado. Requiere cargar carrito.js antes (usa Cliente).
// ============================================================

document.addEventListener('DOMContentLoaded', async () => {
    const cuerpo = document.getElementById('pedidos-cuerpo');
    if (!cuerpo) return;

    const { el, dinero, API_URL } = Cliente;
    const avisos = document.getElementById('avisos');

    const ETIQUETAS = { pendiente: 'Pendiente', enviado: 'Enviado', entregado: 'Entregado' };
    let pedidos = [];

    const token = Cliente.token();
    if (!token) return Cliente.irALogin();

    if (new URLSearchParams(window.location.search).get('nuevo') === '1') {
        avisos.replaceChildren(el('div', {
            class: 'aviso aviso-ok',
            role: 'status',
            text: 'Pedido realizado correctamente.'
        }));
    }

    const fechaCorta = (valor) => new Date(valor).toLocaleDateString('es-DO', {
        day: 'numeric', month: 'short', year: 'numeric'
    });

    const codigo = (pedido) => '#' + pedido._id.slice(-6).toUpperCase();

    const resumenProductos = (items) => {
        if (items.length === 0) return 'Sin productos';
        return items.length === 1 ? items[0].nombre : `${items[0].nombre} + ${items.length - 1}`;
    };

    function contarEstados() {
        const total = (estado) => pedidos.filter((p) => p.estado === estado).length;
        document.getElementById('res-todos').textContent = pedidos.length;
        document.getElementById('res-pendiente').textContent = total('pendiente');
        document.getElementById('res-enviado').textContent = total('enviado');
        document.getElementById('res-entregado').textContent = total('entregado');
    }

    function filaDetalle(pedido) {
        const lista = el('ul', { class: 'detalle-lista' },
            ...pedido.items.map((i) => el('li', {
                text: `${i.cantidad} × ${i.nombre} — ${dinero(i.precio)} c/u (${dinero(i.precio * i.cantidad)})`
            }))
        );
        const fila = el('tr', { class: 'fila-detalle', hidden: '' },
            el('td', { colspan: '6' }, lista));
        return fila;
    }

    function dibujar() {
        const texto = document.getElementById('buscar').value.trim().toLowerCase();
        const estado = document.getElementById('filtro-estado').value;

        const visibles = pedidos.filter((p) => {
            if (estado && p.estado !== estado) return false;
            if (!texto) return true;
            return codigo(p).toLowerCase().includes(texto)
                || p.items.some((i) => i.nombre.toLowerCase().includes(texto));
        });

        cuerpo.replaceChildren();
        document.getElementById('pedidos-vacio').hidden = visibles.length > 0;
        document.getElementById('pedidos-tabla').hidden = visibles.length === 0;
        document.getElementById('pedidos-contador').textContent = visibles.length;
        document.getElementById('pedidos-pie').textContent =
            `${visibles.length} ${visibles.length === 1 ? 'pedido' : 'pedidos'}`;

        for (const pedido of visibles) {
            const detalle = filaDetalle(pedido);
            const boton = el('button', {
                type: 'button',
                class: 'boton boton-sec',
                'aria-expanded': 'false',
                text: 'Detalles',
                onclick: () => {
                    const abierto = detalle.hidden;
                    detalle.hidden = !abierto;
                    boton.setAttribute('aria-expanded', String(abierto));
                }
            });

            cuerpo.append(
                el('tr', {},
                    el('td', { class: 'id-pedido', text: codigo(pedido) }),
                    el('td', { class: 'num', text: fechaCorta(pedido.fecha) }),
                    el('td', { text: resumenProductos(pedido.items) }),
                    el('td', { class: 'num', text: dinero(pedido.total) }),
                    el('td', {}, el('span', {
                        class: `estado estado-${pedido.estado}`,
                        text: ETIQUETAS[pedido.estado] || pedido.estado
                    })),
                    el('td', {}, boton)
                ),
                detalle
            );
        }
    }

    try {
        const respuesta = await fetch(`${API_URL}/pedidos/mis-pedidos`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (respuesta.status === 401) return Cliente.irALogin();

        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudieron cargar los pedidos');

        pedidos = datos.pedidos || [];
        contarEstados();
        dibujar();
    } catch (error) {
        avisos.replaceChildren(el('div', {
            class: 'aviso aviso-error',
            role: 'alert',
            text: error.message === 'Failed to fetch'
                ? 'No se pudo conectar con el servidor'
                : error.message
        }));
    }

    document.getElementById('buscar').addEventListener('input', dibujar);
    document.getElementById('filtro-estado').addEventListener('change', dibujar);
});
