# NEXO — Tienda en línea de electrónica y gaming

Proyecto Final de **Programación Web — Full Stack** (docente: Luis Soto, ITLA).

NEXO es una tienda en línea con dos tipos de usuario. El **cliente** se registra, explora el catálogo, arma un carrito, hace pedidos y consulta su historial. El **administrador** gestiona los productos (con foto) y cambia el estado de los pedidos desde un panel propio.

- **Backend:** API REST con Node.js, Express, MongoDB (Mongoose), arquitectura MVC y autenticación con JWT.
- **Frontend:** React con Vite, estilos CSS propios.

## Integrantes

| Integrante | Matrícula | Área | Responsabilidad |
| --- | --- | --- | --- |
| Pedro Emmanuel Rosario Sánchez | [MATRÍCULA] | 1 · Autenticación y usuarios | Modelo `Usuario`, registro, login, JWT, roles y middlewares; pantallas de registro e inicio de sesión; base del frontend. |
| Robert Subervi | [MATRÍCULA] | 2 · Productos y catálogo | Modelo `Producto`, CRUD con foto (multer), búsqueda y filtro; pantallas de catálogo y detalle. |
| Jolfreilyn Amancio | [MATRÍCULA] | 3 · Carrito y pedidos | Modelo `Pedido`, creación de pedidos, descuento de stock e historial; pantallas de carrito y Mis pedidos. |
| Oskarling Moises Mendez Mercedes | [MATRÍCULA] | 4 · Panel de administración y documentación | Panel admin (productos y pedidos), cambio de estado de pedidos, seed, README e informe. |

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| Backend | Node.js, Express 5, Mongoose, bcryptjs, jsonwebtoken, cors, dotenv, multer, nodemon (desarrollo) |
| Base de datos | MongoDB (local o MongoDB Atlas) |
| Frontend | React 19, react-router-dom, Vite, CSS propio |

## Requisitos

- **Node.js 20.19 o superior** (recomendado: la versión LTS 22).
- **npm** (incluido con Node.js).
- **MongoDB**, ya sea instalado en tu computadora o una base en [MongoDB Atlas](https://www.mongodb.com/atlas).

## Instalación y ejecución

Se usan dos terminales: una para el backend y otra para el frontend. Todos los comandos parten de la carpeta raíz del proyecto (la que contiene `backend/` y `frontend/`).

### 1. Backend

```bash
cd backend
npm install
```

Crea `backend/.env` a partir de `backend/.env.example` y completa al menos:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017/nexo
JWT_SECRET=una-clave-larga-y-propia
```

Después inicia la API:

```bash
npm run dev
```

El backend queda en `http://localhost:3000`. Si usas MongoDB Atlas, coloca allí tu cadena de conexión y permite tu IP en *Network Access*.

### 2. Frontend

En otra terminal, desde la raíz del proyecto:

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. En desarrollo, Vite redirige las peticiones a la API (`/auth`, `/productos`, `/pedidos`, `/admin`, `/uploads`) hacia `http://localhost:3000`, así que no hace falta configurar nada más mientras el backend use ese puerto.

El panel está en `http://localhost:5173/admin` (la ruta antigua `pages/admin.html` redirige allí). Si el backend corre en otro origen, crea `frontend/.env` con `VITE_API_URL=http://tu-servidor:puerto` y reinicia Vite. El panel solicita `/productos` de forma predeterminada; si se monta bajo otra ruta, define `VITE_PRODUCTOS_RUTA`.

### 3. Datos de prueba

En otra terminal, desde `backend`:

```bash
npm run seed
```

El seed **borra los pedidos, los usuarios y los productos existentes** y crea las dos cuentas de prueba y los 6 productos del catálogo. Úsalo solo con una base desechable.

### 4. Probar el proyecto

1. Entra a `http://localhost:5173/login` con una de las [credenciales de prueba](#credenciales-de-prueba).
2. Como cliente: explora el catálogo, agrega productos al carrito, realiza un pedido y revísalo en **Mis pedidos**.
3. Como administrador: entra al panel, crea un producto con foto y cambia el estado de un pedido.

## Backend de autenticación y usuarios

El backend usa Node.js, Express 5, MongoDB con Mongoose, JWT, bcryptjs, dotenv y cors, en CommonJS y con arquitectura MVC. Las rutas montan los middlewares, los controladores validan y responden, y el modelo `Usuario` define el esquema.

### Estructura

```text
backend/
├── app.js                       # Express, CORS, rutas y arranque
├── config/db.js                 # conexión única a MongoDB
├── controllers/authController.js
├── middlewares/authMiddleware.js
├── middlewares/rolMiddleware.js
├── models/Usuario.js
├── routes/authRoutes.js
├── routes/sesionAdminRoutes.js
├── tests/                       # pruebas con node:test
├── utils/password.js            # hashing bcrypt compartido
├── seed.js
├── .env.example
└── package.json
```

### Variables de entorno

| Variable | Obligatoria | Valor por defecto | Uso |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | Puerto del servidor |
| `MONGODB_URI` | Sí | — | Cadena de conexión de MongoDB |
| `JWT_SECRET` | Sí | — | Secreto para firmar y verificar los JWT |
| `JWT_EXPIRES_IN` | No | `7d` | Vigencia del token (`12h`, `30m`, etc.) |

La API no inicia si falta `MONGODB_URI` o `JWT_SECRET`. El archivo `.env` real no se versiona; usar `.env.example` como plantilla.

### Endpoints

| Método | Ruta | Acceso | Respuesta correcta |
| --- | --- | --- | --- |
| `POST` | `/auth/registro` | Público | `201 { mensaje, usuario }` |
| `POST` | `/auth/login` | Público | `200 { token, usuario }` |
| `GET` | `/auth/sesion` | JWT | `200 { usuario }` |
| `GET` | `/admin/sesion` | JWT + rol `admin` | `200 { usuario: { id, rol } }` |

El usuario público siempre es `{ id, nombre, email, rol, fechaRegistro }` y nunca incluye `password`.

`GET /auth/sesion` permite que el frontend React restaure y valide la sesión al recargar. El panel administrativo conserva `GET /admin/sesion`, que además exige el rol `admin`.

### Códigos HTTP

| Escenario | Código |
| --- | ---: |
| Registro correcto | `201` |
| Datos inválidos | `400` |
| JSON malformado | `400` |
| Email duplicado | `409` |
| Login correcto | `200` |
| Credenciales incorrectas | `401` |
| Sin token, token inválido o expirado | `401` |
| Cliente en una ruta administrativa | `403` |
| Ruta desconocida | `404` |
| Error interno | `500` |

### Reglas de autenticación

- El registro acepta `{ nombre, email, password }`, normaliza el email (minúsculas y sin espacios) y **siempre** asigna `rol: "cliente"`; cualquier `rol` enviado en el cuerpo se ignora.
- La contraseña debe tener al menos 6 caracteres y se guarda con bcryptjs (10 rondas). El modelo usa `select: false`, así que no se devuelve en consultas normales ni en respuestas.
- El login responde `401` con el mensaje genérico `Credenciales incorrectas` tanto si el email no existe como si la contraseña falla.
- El JWT se firma con `{ id, rol }` y se envía como `Authorization: Bearer <token>`. La vigencia se controla con `JWT_EXPIRES_IN`.
- `authMiddleware` valida el token y deja `req.usuario = { id, rol }`. Responde `401` si falta, está mal formado, es inválido o expiró.
- `soloRol('admin')` se ejecuta después de `authMiddleware` y responde `403` cuando el usuario está autenticado pero no tiene el rol permitido.
- Los errores de la API se devuelven en JSON y no exponen detalles internos.

### Ejemplos

```bash
# Registro
curl -X POST http://localhost:3000/auth/registro \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Ana","email":"ana@tienda.com","password":"123456"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@tienda.com","password":"123456"}'

# Sesión (reemplazar <token> por el token del login)
curl http://localhost:3000/auth/sesion \
  -H "Authorization: Bearer <token>"
```

## Variables de entorno

Definidas en `backend/.env` (el archivo `backend/.env.example` contiene los nombres sin valores). El archivo `.env` real **nunca** se sube al repositorio.

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `MONGODB_URI` | Sí | Cadena de conexión de MongoDB (local o Atlas). |
| `JWT_SECRET` | Sí | Clave secreta para firmar y verificar los tokens JWT. Usa una cadena larga y propia. |
| `PORT` | Recomendada | Puerto del servidor. Si se omite, se usa `3000`. |
| `JWT_EXPIRES_IN` | No | Vigencia del token (`7d`, `12h`, `30m`). Por defecto `7d`. |

El servidor no arranca si falta `MONGODB_URI` o `JWT_SECRET`, y muestra un mensaje indicando cuál.

En el frontend existe una variable opcional, `VITE_API_URL`, descrita arriba.

## Credenciales de prueba

Las crea `npm run seed`.

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@tienda.com` | `admin123` |
| Cliente | `cliente@tienda.com` | `cliente123` |

### Panel de administración

El panel envía `Authorization: Bearer <token>` en las solicitudes autenticadas. El contexto de autenticación del frontend conserva el token y el usuario en `localStorage`, valida la sesión con `GET /auth/sesion` y elimina ambos datos al cerrar sesión. El servidor valida la firma, la vigencia y el rol antes de atender las rutas administrativas.

Los estados admitidos son `pendiente`, `enviado` y `entregado`. GET devuelve `200` con un arreglo, incluido `[]`. PUT devuelve `200` con el pedido actualizado, `400` para un ID o estado inválido y `404` si el pedido no existe. Las rutas protegidas responden `401` si el token falta o es inválido y `403` si el usuario autenticado carece del rol `admin`.

## Integración

Los módulos de autenticación, catálogo, carrito/pedidos y panel de administración ya están integrados en `main`. Para incorporar una rama nueva, actualiza `main`, fusiona la rama en una rama de revisión y comprueba los puntos siguientes antes de volver a `main`.

```bash
git switch main
git pull origin main
git switch -c revision/nueva-rama
git merge origin/NOMBRE_DE_LA_RAMA
```

Revisar los siguientes puntos antes de solicitar la integración a `main`.

1. **Productos.** Router montado en `/productos` y escrituras protegidas con `authMiddleware` y `soloRol('admin')` antes de Multer. El campo `multipart/form-data` es `imagen`, obligatorio al crear y opcional al editar. El backend devuelve `{ success, mensaje, data }`, guarda las fotos en `backend/uploads/` y las sirve bajo `/uploads` con `express.static`; en la edición sin archivo se conserva la foto anterior.
2. **Pedidos.** El modelo `Pedido` expone `_id`, `usuario`, `items`, `total`, `estado` y `fecha`, y cada ítem tiene `producto`, `nombre`, `precio` y `cantidad`. `backend/app.js` importa `Pedido` y `crearPedidoAdminRouter` y monta `app.use('/pedidos', crearPedidoAdminRouter(Pedido))` antes del router del cliente; las rutas no se solapan (`POST /` y `GET /mis-pedidos` son del cliente).
3. **Sesión.** Alinear las pantallas compartidas con `POST /auth/login` y con las claves `token` y `usuario`, o adaptar la capa de sesión del panel al contrato final. Mantener `GET /admin/sesion` en el servidor para comprobar el rol administrativo.
4. **Frontend.** `frontend/vite.config.js` incluye `index.html`, `pages/admin.html`, `pages/carrito.html` y `pages/mis-pedidos.html` en `build.rollupOptions.input`. El proxy cubre `/auth`, `/productos`, `/pedidos`, `/admin` y `/uploads`.
5. **Entrega.** Repetir la instalación con `npm ci`, ejecutar las pruebas y compilar. Con la base de prueba, validar login y roles, el CRUD con fotografía y la persistencia del cambio de estado del pedido antes de aprobar la rama de integración.

```bash
node --test
npm --prefix frontend run build
```

El [informe del integrante 4](docs/informe-integrante-4.md) distingue las pruebas con MongoDB real de las pruebas con un sustituto de `Pedido` e incluye la secuencia para grabar el módulo.

## Endpoints de la API

| Método | Ruta | Acción | Acceso |
| --- | --- | --- | --- |
| `POST` | `/auth/registro` | Registrar un cliente | Público |
| `POST` | `/auth/login` | Iniciar sesión; devuelve el token | Público |
| `GET` | `/auth/sesion` | Datos del usuario del token | Sesión iniciada |
| `GET` | `/admin/sesion` | Verifica el token y el rol admin | Admin |
| `GET` | `/productos` | Listar con búsqueda y filtro por categoría | Público |
| `GET` | `/productos/categorias` | Listar las categorías existentes | Público |
| `GET` | `/productos/:id` | Detalle de un producto | Público |
| `POST` | `/productos` | Crear un producto con foto | Admin |
| `PUT` | `/productos/:id` | Actualizar un producto (foto opcional) | Admin |
| `DELETE` | `/productos/:id` | Eliminar un producto y su foto | Admin |
| `POST` | `/pedidos` | Crear un pedido desde el carrito | Cliente |
| `GET` | `/pedidos/mis-pedidos` | Historial de pedidos del cliente | Cliente |
| `GET` | `/pedidos` | Listar todos los pedidos | Admin |
| `PUT` | `/pedidos/:id/estado` | Cambiar el estado de un pedido | Admin |
| `GET` | `/api/health` | Estado del servidor y de la base de datos | Público |

### Búsqueda y filtro de productos

`GET /productos` acepta dos parámetros opcionales que se pueden combinar:

- `buscar`: texto contenido en el nombre (sin distinguir mayúsculas).
- `categoria`: categoría exacta (sin distinguir mayúsculas).

```
GET /productos?buscar=mouse&categoria=perifericos
```

### Crear y actualizar productos

Se envían como `multipart/form-data`:

| Campo | Tipo | Reglas |
| --- | --- | --- |
| `nombre` | texto | Obligatorio |
| `descripcion` | texto | Obligatorio |
| `precio` | número | Obligatorio, mayor que 0 |
| `categoria` | texto | Obligatorio (se guarda en minúsculas) |
| `stock` | número | Obligatorio, entero y no negativo |
| `imagen` | archivo | JPG, PNG o WEBP de hasta 5 MB. Obligatoria al crear, opcional al actualizar |

En `PUT` solo se modifican los campos enviados. Si llega una foto nueva, la anterior se borra de `uploads/`.

### Crear un pedido

El cuerpo solo lleva el id y la cantidad de cada producto. **El servidor ignora cualquier precio enviado** y calcula el total con los precios de la base de datos.

```json
{
  "items": [
    { "producto": "<id del producto>", "cantidad": 2 }
  ]
}
```

### Códigos de respuesta

| Código | Cuándo |
| --- | --- |
| `200` | Consulta, actualización o eliminación correcta |
| `201` | Recurso creado (usuario, producto o pedido) |
| `400` | Datos inválidos, falta la foto, formato de foto no permitido o stock insuficiente |
| `401` | Falta el token, es inválido o expiró; credenciales incorrectas |
| `403` | El usuario no tiene el rol requerido |
| `404` | El recurso o la ruta no existe |
| `409` | El correo ya está registrado |
| `500` | Error interno del servidor |

### Ejemplos con curl

```bash
# Registro
curl -X POST http://localhost:3000/auth/registro \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Ana","email":"ana@tienda.com","password":"123456"}'

# Login (devuelve { token, usuario })
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@tienda.com","password":"cliente123"}'

# Productos filtrados
curl "http://localhost:3000/productos?buscar=mouse&categoria=perifericos"

# Mis pedidos (reemplaza <token> por el del login)
curl http://localhost:3000/pedidos/mis-pedidos \
  -H "Authorization: Bearer <token>"
```

## Reglas de negocio

- El registro público **siempre** crea usuarios con rol `cliente`; cualquier rol enviado en el cuerpo se ignora.
- Las contraseñas se guardan encriptadas con bcryptjs y nunca se devuelven en ninguna respuesta.
- Al crear un pedido, el backend **recalcula el total** con los nombres y precios de MongoDB, no con los que envía el navegador.
- Si el mismo producto aparece varias veces en `items`, sus cantidades se **suman antes de validar** el stock.
- El stock se descuenta de forma **atómica** por producto (la condición es `stock >= cantidad`). Si no alcanza, el pedido se rechaza con `400` y se repone cualquier descuento previo; si el producto no existe, responde `404`.
- Si falla el guardado del pedido después de descontar, el backend **revierte todos los descuentos** y responde `500`.
- Un cliente solo puede ver sus propios pedidos; solo el administrador ve todos.
- Las rutas de administración se protegen en el backend con los middlewares de JWT y de rol (`401` sin token, `403` si el rol no corresponde); ocultar botones en el frontend no es la protección.
- Los estados de un pedido son `pendiente`, `enviado` y `entregado`.

## Estructura del proyecto

```text
.
├── README.md
├── backend/
│   ├── app.js                  # Servidor Express, CORS, rutas y arranque
│   ├── seed.js                 # Datos de prueba (npm run seed)
│   ├── package.json
│   ├── .env.example            # Variables de entorno sin valores
│   ├── config/db.js            # Conexión a MongoDB
│   ├── models/                 # Usuario, Producto, Pedido
│   ├── controllers/            # Lógica de auth, productos y pedidos
│   ├── routes/                 # Definición de rutas y middlewares por ruta
│   ├── middlewares/            # JWT, roles y subida de imágenes
│   ├── utils/password.js       # Encriptación de contraseñas
│   ├── tests/                  # Pruebas con node:test
│   └── uploads/                # Fotos de los productos
└── frontend/
    ├── index.html              # Entrada de la tienda React
    ├── package.json
    ├── vite.config.js          # Servidor de desarrollo y proxy hacia la API
    ├── pages/                  # Entradas HTML del panel y de carrito/pedidos
    ├── src/
    │   ├── pages/              # Login, registro, catálogo, detalle y perfil
    │   ├── components/         # Barra, avisos, botones y fotos
    │   ├── context/            # Sesión de autenticación
    │   ├── services/           # Clientes de API y almacén del carrito
    │   └── App.jsx             # Rutas de la tienda y del panel
    ├── cliente/                # Carrito y Mis pedidos (React)
    ├── admin/                  # Panel de administración
    └── css/                    # Estilos propios
```

## Arquitectura

El backend sigue el patrón MVC. Una petición recorre este camino:

1. **Ruta** (`routes/`): recibe la solicitud y ejecuta los middlewares de la ruta.
2. **Middlewares** (`middlewares/`): `authMiddleware` valida el token JWT y `soloRol('admin')` comprueba el rol.
3. **Controlador** (`controllers/`): valida los datos, aplica las reglas de negocio y responde con el código HTTP correcto.
4. **Modelo** (`models/`): define el esquema de Mongoose y accede a MongoDB.

El frontend guarda el token y el usuario en `localStorage`, valida la sesión con `GET /auth/sesion` al recargar y envía el token en cada petición protegida.

## Pruebas y verificación

```bash
# Backend: pruebas automáticas (no necesitan MongoDB)
cd backend
node --test

# Frontend: análisis estático y compilación de producción
cd ../frontend
npm run lint
npm run build
```

## Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| El servidor se cierra al arrancar con "Faltan variables obligatorias" | `backend/.env` no existe o está incompleto | Copia `.env.example` a `.env` y completa `MONGODB_URI` y `JWT_SECRET`. |
| "No se pudo conectar con el servidor" en el navegador | El backend no está corriendo o usa otro puerto | Inicia `npm run dev` en `backend/` y revisa que el puerto sea `3000`, o define `VITE_API_URL`. |
| No hay productos ni usuarios para iniciar sesión | No se ejecutó el seed | Ejecuta `npm run seed` en `backend/`. |
| Las fotos no se ven | El backend no está sirviendo `/uploads` o falta la imagen | Comprueba que existan los archivos en `backend/uploads/` y que el backend esté activo. |
| Error de conexión a MongoDB | MongoDB no está iniciado o la cadena es incorrecta | Inicia el servicio de MongoDB o revisa `MONGODB_URI` (en Atlas, permite tu IP en *Network Access*). |
| Aparece `401` tras un tiempo | El token expiró | Vuelve a iniciar sesión. |