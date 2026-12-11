<<<<<<< HEAD
# Tienda en línea NEXO

Proyecto final de Programación Web Full Stack del ITLA. Tienda de electrónica y gaming con API en Express, persistencia en MongoDB y panel administrativo en React con Vite.

## Instalación local

Usar Node.js 24 y una base de MongoDB de desarrollo. Instalar las dependencias desde la raíz.

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

Crear `backend/.env` a partir de `backend/.env.example`. Configurar `MONGODB_URI` con la URI de la base de desarrollo, `JWT_SECRET` con una clave propia y `PORT` con el puerto del servidor, normalmente `3000`. Ejecutar el backend desde su carpeta para que `dotenv` lea esa configuración.

```bash
cd backend
npm start
```

Iniciar el frontend desde la raíz en otra terminal.

```bash
npm --prefix frontend run dev
```

El panel está en `http://127.0.0.1:5173/pages/admin.html`. Usa la API local en `http://127.0.0.1:3000` durante el desarrollo. Si el backend corre en otro origen, configurar `VITE_API_URL` en `frontend/.env` y reiniciar Vite. El panel solicita `/productos` de forma predeterminada. Si el equipo monta productos bajo `/api/productos`, configurar `VITE_PRODUCTOS_RUTA=/api/productos`.

Para crear usuarios de prueba, ejecutar `npm run seed` desde `backend` con la conexión apuntando a una base desechable. El seed vuelve a establecer los datos de sus cuentas de prueba.

## Panel administrativo · integrante 4

| Método y ruta | Función | Estado en la rama individual |
| --- | --- | --- |
| `POST /auth/login` | Valida la contraseña con bcrypt y devuelve `{ token, usuario }`. | Montado. Implementación del integrante 1. |
| `GET /admin/sesion` | Verifica el JWT y el rol administrativo. | Montado. |
| `GET /pedidos` | Devuelve el arreglo con todos los pedidos, mediante JWT y rol `admin`. | Router y controlador listos. Pendiente el modelo compartido y el montaje. |
| `PUT /pedidos/:id/estado` | Recibe `{ estado }` y modifica exclusivamente ese campo en el pedido. | Router y controlador listos. Pendiente el modelo compartido y el montaje. |
| `GET /productos` | Lee el catálogo que consume el inventario administrativo. | Controlador publicado por Robert. Pendiente su router. |
| `POST /productos`, `PUT /productos/:id`, `DELETE /productos/:id` | Crean, editan y eliminan productos desde el panel. | Controlador y Multer publicados por Robert. Pendientes su router y el montaje de fotografías. |

El panel envía `Authorization: Bearer <token>` en las solicitudes autenticadas. La interfaz usa provisionalmente las claves `token` y `usuario` de `localStorage`. Al cerrar sesión elimina ambas. El servidor valida la firma, la vigencia y el rol antes de atender las rutas administrativas.

Los estados admitidos son `pendiente`, `enviado` y `entregado`. GET devuelve `200` con un arreglo, incluido `[]`. PUT devuelve `200` con el pedido actualizado, `400` para un ID o estado inválido y `404` si el pedido no existe. Las rutas protegidas responden `401` si el token falta o es inválido y `403` si el usuario autenticado carece del rol `admin`.

## Integración grupal

El responsable de integrar puede preparar una rama de revisión desde `origin/main`, una vez que Robert publique su router y Jofry publique su modelo y sus rutas. Sustituir `RAMA_PEDIDOS` por el nombre remoto real de Jofry antes de ejecutar los comandos.

```bash
git fetch origin --prune
git switch -c codex/integracion-entrega origin/main
git merge origin/oskar/panel-admin
git merge origin/Robel-prod-catalogo
git merge origin/RAMA_PEDIDOS
```

Revisar los siguientes puntos antes de solicitar la integración a `main`.

1. **Productos.** Montar el router de Robert en `/productos`, o conservar `/api/productos` y configurar `VITE_PRODUCTOS_RUTA` con ese prefijo. Proteger las escrituras con `authMiddleware` y `soloRol('admin')` antes de Multer. El campo `multipart/form-data` es `imagen`, obligatorio al crear y opcional al editar. Robert devuelve `{ success, data }` y almacena rutas `uploads/...`. Servirlas bajo `/uploads` desde la carpeta `backend/uploads` con `express.static`, y conservar la foto anterior si la edición llega sin archivo.
2. **Pedidos.** Verificar que el modelo de Jofry exporte un modelo Mongoose con `_id`, `usuario`, `items`, `total`, `estado` y `fecha`, y que cada ítem tenga `producto`, `nombre`, `precio` y `cantidad`. Con el modelo ya publicado, importar `Pedido` y `crearPedidoAdminRouter` en `backend/app.js` y registrar `app.use('/pedidos', crearPedidoAdminRouter(Pedido))`. Si el router del cliente comparte prefijo, acordar el orden para que sus guardas generales no intercepten los dos endpoints administrativos.
3. **Sesión.** Alinear las pantallas compartidas con `POST /auth/login` y con las claves `token` y `usuario`, o adaptar la capa de sesión del panel al contrato final. Mantener `GET /admin/sesion` en el servidor para comprobar el rol administrativo.
4. **Frontend.** Agregar `index.html` y las pantallas grupales publicadas a `build.rollupOptions.input` en `frontend/vite.config.js`, junto con `pages/admin.html`. Cambiar el script `dev` de `frontend/package.json` a `vite --open /` cuando la tienda esté lista. Confirmar que los enlaces de acceso y cierre de sesión apuntan a las pantallas correctas.
5. **Entrega.** Repetir la instalación con `npm ci`, ejecutar las pruebas y compilar. Con la base de prueba, validar login y roles, el CRUD con fotografía y la persistencia del cambio de estado del pedido antes de aprobar la rama de integración.

```bash
node --test
npm --prefix frontend run build
```

El [informe del integrante 4](docs/informe-integrante-4.md) distingue las pruebas con MongoDB real de las pruebas con un sustituto de `Pedido` e incluye la secuencia para grabar el módulo.
||||||| merged common ancestors
=======
# Tienda en línea de electrónica y gaming

## Endpoints de productos

| Método | Ruta | Acción | Acceso |
|---|---|---|---|
| GET | `/productos` | Listar productos, con búsqueda y filtro | Público |
| GET | `/productos/categorias` | Listar las categorías existentes | Público |
| GET | `/productos/:id` | Detalle de un producto | Público |
| POST | `/productos` | Crear un producto con foto | Admin |
| PUT | `/productos/:id` | Actualizar un producto (foto opcional) | Admin |
| DELETE | `/productos/:id` | Eliminar un producto y su foto | Admin |

### Búsqueda y filtro

`GET /productos` acepta dos parámetros opcionales que se pueden combinar:

- `buscar`: texto contenido en el nombre, sin distinguir mayúsculas.
- `categoria`: categoría exacta, sin distinguir mayúsculas.

```
GET /productos?buscar=mouse&categoria=perifericos
```

### Crear y actualizar

Las rutas de admin necesitan la cabecera `Authorization: Bearer <token>` de un usuario con rol `admin`.

El cuerpo se envía como `multipart/form-data`:

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | texto | Obligatorio |
| `descripcion` | texto | Obligatorio |
| `precio` | número | Obligatorio, mayor que 0 |
| `categoria` | texto | Obligatorio, se guarda en minúsculas |
| `stock` | número | Obligatorio, entero y no negativo |
| `imagen` | archivo | JPG, PNG o WEBP de 5 MB como máximo. Obligatorio al crear, opcional al actualizar |

En `PUT` solo se cambian los campos enviados. Si llega una foto nueva, la anterior se borra de `uploads/`.

La foto se guarda en `backend/uploads/` y en la base de datos queda su ruta relativa (`uploads/producto-...jpg`). Se sirve en `http://localhost:3000/uploads/...`.

### Respuestas

Éxito:

```json
{
  "success": true,
  "data": {
    "_id": "665f...",
    "nombre": "Mouse Gamer",
    "descripcion": "Mouse óptico para gaming...",
    "precio": 2495,
    "categoria": "perifericos",
    "stock": 20,
    "imagen": "uploads/mouse-gamer.jpg",
    "fechaCreacion": "2026-12-10T12:00:00.000Z"
  }
}
```

Error:

```json
{ "success": false, "message": "El precio debe ser mayor que 0" }
```

| Código | Cuándo |
|---|---|
| 200 | Consulta, actualización o eliminación correcta |
| 201 | Producto creado |
| 400 | Datos inválidos, falta la foto o formato de foto no permitido |
| 401 | Falta el token o no es válido |
| 403 | El usuario no es admin |
| 404 | El producto no existe |

### Datos de prueba

`npm run seed` reemplaza los productos por 6 de prueba en dos categorías (`perifericos` y `componentes`), con sus fotos en `backend/uploads/`.
>>>>>>> origin/Robel-prod-catalogo
