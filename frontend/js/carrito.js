// ============================================================
// CARRITO DEL CLIENTE (Integrante 3)
// ------------------------------------------------------------
// - Guarda el carrito en localStorage (clave "carrito").
// - Expone window.Carrito para que el catálogo y el detalle
//   (Integrante 2) agreguen productos:
//       Carrito.agregar(producto)   // producto = objeto de GET /productos
// - Si la página tiene #carrito-cuerpo, dibuja el carrito y
//   permite realizar el pedido (POST /pedidos).
// ============================================================

// Ajustar si el equipo acuerda otra URL base o clave de token.
const API_URL = 'http://localhost:3001';
const CLAVE_TOKEN = 'token';
const CLAVE_CARRITO = 'carrito';

// ---------- Utilidades compartidas (también las usa pedidos.js) ----------
const Cliente = {
    API_URL,

    token() {
        try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; }
    },

    dinero(valor) {
        return 'RD$' + Number(valor).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    },

    // Las imágenes llegan como "uploads/archivo.jpg" o como URL pública.
    imagenUrl(ruta) {
        if (!ruta) return '';
        return /^https?:\/\//i.test(ruta) ? ruta : `${API_URL}/${ruta.replace(/^\//, '')}`;
    },

    // Crea un elemento sin usar innerHTML (evita inyección de HTML).
    el(etiqueta, atributos = {}, ...hijos) {
        const nodo = document.createElement(etiqueta);
        for (const [clave, valor] of Object.entries(atributos)) {
            if (valor == null) continue;
            if (clave === 'class') nodo.className = valor;
            else if (clave === 'text') nodo.textContent = valor;
            else if (clave.startsWith('on')) nodo.addEventListener(clave.slice(2), valor);
            else nodo.setAttribute(clave, valor);
        }
        for (const hijo of hijos) {
            if (hijo != null) nodo.append(hijo);
        }
        return nodo;
    },

    irALogin() {
        window.location.href = 'login.html';
    }
};

// ---------- Lógica del carrito ----------
const Carrito = {
    leer() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
            return Array.isArray(datos) ? datos : [];
        } catch {
            return [];
        }
    },

    guardar(items) {
        try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
    },

    // Devuelve false si el producto no tiene stock disponible.
    agregar(producto, cantidad = 1) {
        const id = producto._id || producto.id;
        const stock = Number(producto.stock);
        const items = this.leer();
        const existente = items.find((item) => item.id === id);
        const nueva = (existente ? existente.cantidad : 0) + cantidad;

        if (!id || stock < 1 || nueva > stock) return false;

        if (existente) {
            existente.cantidad = nueva;
            existente.stock = stock;
        } else {
            items.push({
                id,
                nombre: producto.nombre,
                precio: Number(producto.precio),
                imagen: producto.imagen,
                stock,
                cantidad
            });
        }
        this.guardar(items);
        return true;
    },

    cambiarCantidad(id, delta) {
        const items = this.leer();
        const item = items.find((i) => i.id === id);
        if (!item) return;
        item.cantidad = Math.min(Math.max(item.cantidad + delta, 1), item.stock);
        this.guardar(items);
    },

    quitar(id) {
        this.guardar(this.leer().filter((item) => item.id !== id));
    },

    vaciar() {
        this.guardar([]);
    },

    // Solo para mostrar. El servidor recalcula el total con los precios de MongoDB.
    total() {
        return this.leer().reduce((suma, i) => suma + i.precio * i.cantidad, 0);
    },

    unidades() {
        return this.leer().reduce((suma, i) => suma + i.cantidad, 0);
    }
};

window.Cliente = Cliente;
window.Carrito = Carrito;

// ---------- Pantalla del carrito ----------
document.addEventListener('DOMContentLoaded', () => {
    const cuerpo = document.getElementById('carrito-cuerpo');
    if (!cuerpo) return;

    const { el, dinero, imagenUrl } = Cliente;
    const contenedor = document.getElementById('carrito-contenido');
    const avisos = document.getElementById('avisos');

    function mostrarAviso(texto, tipo) {
        avisos.replaceChildren(el('div', { class: `aviso aviso-${tipo}`, role: 'alert', text: texto }));
    }

    function dibujar() {
        const items = Carrito.leer();
        cuerpo.replaceChildren();
        document.getElementById('carrito-contador').textContent = items.length;

        if (items.length === 0) {
            contenedor.hidden = true;
            document.getElementById('carrito-vacio').hidden = false;
            return;
        }
        contenedor.hidden = false;
        document.getElementById('carrito-vacio').hidden = true;

        for (const item of items) {
            const subtotal = item.precio * item.cantidad;

            const foto = el('img', { class: 'foto', src: imagenUrl(item.imagen), alt: item.nombre });
            foto.addEventListener('error', () => { foto.style.visibility = 'hidden'; });

            const controles = el('div', { class: 'cantidad' },
                el('button', {
                    type: 'button',
                    'aria-label': `Quitar una unidad de ${item.nombre}`,
                    text: '−',
                    onclick: () => { Carrito.cambiarCantidad(item.id, -1); dibujar(); }
                }),
                el('span', { text: String(item.cantidad) }),
                el('button', {
                    type: 'button',
                    'aria-label': `Agregar una unidad de ${item.nombre}`,
                    text: '+',
                    disabled: item.cantidad >= item.stock ? '' : null,
                    onclick: () => { Carrito.cambiarCantidad(item.id, 1); dibujar(); }
                })
            );

            cuerpo.append(el('tr', {},
                el('td', {}, el('div', { class: 'celda-producto' }, foto,
                    el('div', {},
                        el('div', { class: 'nombre', text: item.nombre }),
                        el('div', { class: 'secundario', text: `Disponibles: ${item.stock}` })
                    )
                )),
                el('td', { class: 'num', text: dinero(item.precio) }),
                el('td', {}, controles),
                el('td', { class: 'num', text: dinero(subtotal) }),
                el('td', {}, el('button', {
                    type: 'button',
                    class: 'boton boton-quitar',
                    'aria-label': `Quitar ${item.nombre} del carrito`,
                    text: 'Quitar',
                    onclick: () => { Carrito.quitar(item.id); dibujar(); }
                }))
            ));
        }

        document.getElementById('carrito-total').textContent = dinero(Carrito.total());
        document.getElementById('carrito-pie').textContent =
            `${Carrito.unidades()} unidades en ${items.length} productos`;
    }

    async function realizarPedido() {
        const token = Cliente.token();
        if (!token) return Cliente.irALogin();

        const boton = document.getElementById('btn-pedido');
        boton.disabled = true;
        avisos.replaceChildren();

        try {
            // Solo se envían id y cantidad: el servidor decide precios y stock.
            const items = Carrito.leer().map((i) => ({ producto: i.id, cantidad: i.cantidad }));

            const respuesta = await fetch(`${API_URL}/pedidos`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ items })
            });
            const datos = await respuesta.json().catch(() => ({}));

            if (respuesta.status === 401) return Cliente.irALogin();

            if (!respuesta.ok) {
                mostrarAviso(datos.mensaje || 'No se pudo realizar el pedido', 'error');
                return;
            }

            Carrito.vaciar();
            window.location.href = 'mis-pedidos.html?nuevo=1';
        } catch {
            mostrarAviso('No se pudo conectar con el servidor', 'error');
        } finally {
            boton.disabled = false;
        }
    }

    document.getElementById('btn-pedido').addEventListener('click', realizarPedido);
    document.getElementById('btn-vaciar').addEventListener('click', () => {
        Carrito.vaciar();
        dibujar();
    });

    dibujar();
});
