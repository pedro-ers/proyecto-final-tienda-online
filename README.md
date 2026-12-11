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

Crea el archivo de variables de entorno a partir del ejemplo y complétalo:

```bash
# Linux / macOS / Git Bash
cp .env.example .env

# Windows (CMD o PowerShell)
copy .env.example .env
```

Abre `backend/.env` y rellena los valores (ver [Variables de entorno](#variables-de-entorno)). Un ejemplo con MongoDB local:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/nexo
JWT_SECRET=escribe-aqui-una-clave-larga-y-propia
JWT_EXPIRES_IN=7d
```

Carga los datos de prueba y arranca el servidor:

```bash
npm run seed
npm run dev
```

La API queda disponible en `http://localhost:3000`. Para comprobar que funciona, abre `http://localhost:3000/api/health`: debe responder que la base de datos está **Conectada**.

> `npm run dev` usa nodemon y reinicia el servidor al guardar cambios. Para ejecutar sin reinicio automático usa `npm start`.

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. En desarrollo, Vite redirige las peticiones a la API (`/auth`, `/productos`, `/pedidos`, `/admin`, `/uploads`) hacia `http://localhost:3000`, así que no hace falta configurar nada más mientras el backend use el puerto 3000.

> Si ejecutas el backend en otro puerto u otro servidor, crea `frontend/.env` con `VITE_API_URL=http://tu-servidor:puerto` y reinicia Vite.

### 3. Probar el proyecto

1. Entra a `http://localhost:5173/login` con una de las [credenciales de prueba](#credenciales-de-prueba).
2. Como cliente: explora el catálogo, agrega productos al carrito, realiza un pedido y revísalo en **Mis pedidos**.
3. Como administrador: entra al panel, crea un producto con foto y cambia el estado de un pedido.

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

### Datos que siembra el script

`npm run seed` **borra los usuarios, productos y pedidos existentes** y crea los datos de prueba, así que puede ejecutarse varias veces sin duplicar nada. Úsalo solo con una base de datos de desarrollo.

| Producto | Categoría | Precio (RD$) | Stock |
| --- | --- | ---: | ---: |
| Mouse Gamer | perifericos | 2,495 | 20 |
| Teclado Mecánico | perifericos | 3,850 | 15 |
| Audífonos Gaming | perifericos | 2,200 | 18 |
| Tarjeta Gráfica | componentes | 18,500 | 5 |
| SSD 1 TB | componentes | 4,500 | 12 |
| Memoria RAM 16 GB | componentes | 3,200 | 10 |

Las fotos de estos productos están en `backend/uploads/` y se sirven en `http://localhost:3000/uploads/<archivo>`.

## Funcionalidades

**Cliente**

- Registro e inicio de sesión con validación y mensajes de error claros.
- Catálogo con tarjetas (foto, nombre, precio), buscador por nombre y filtro por categoría.
- Detalle de producto con foto, descripción, precio y stock disponible.
- Carrito con cantidades editables, total y botón de realizar pedido. Se conserva al recargar la página (`localStorage`).
- Historial de pedidos con fecha, productos, total y estado.

**Administrador**

- Tabla de productos con foto; crear, editar y eliminar productos (con foto).
- Lista de todos los pedidos y cambio de estado (`pendiente`, `enviado`, `entregado`).

**Seguridad y navegación por rol**

- El cliente no ve el panel de administración; quien entra sin sesión a una pantalla protegida es redirigido a `/login`.
- La protección real está en el backend: las rutas de administración exigen token (`401` si falta) y rol `admin` (`403` si no corresponde).

## Pantallas del frontend

| Ruta | Pantalla | Acceso |
| --- | --- | --- |
| `/catalogo` | Catálogo con búsqueda y filtro | Público |
| `/producto/:id` | Detalle del producto | Público |
| `/login` | Inicio de sesión | Público |
| `/registro` | Registro de cliente | Público |
| `/carrito` | Carrito | Sesión iniciada |
| `/mis-pedidos` | Historial del cliente | Sesión iniciada |
| `/perfil` | Datos de la cuenta | Sesión iniciada |
| `/admin/productos` | Panel: gestión de productos | Solo admin |
| `/admin/pedidos` | Panel: gestión de pedidos | Solo admin |

## API

Base: `http://localhost:3000`. Las rutas protegidas esperan la cabecera `Authorization: Bearer <token>`, donde el token se obtiene en `POST /auth/login`.

### Endpoints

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
- Al crear un pedido, el backend **recalcula el total** con los precios de la base de datos, no con los que envía el navegador.
- Al crear un pedido se **descuenta el stock** de cada producto. Si no hay stock suficiente, el pedido se rechaza con `400` y un mensaje claro.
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
    ├── index.html
    ├── package.json
    ├── vite.config.js          # Servidor de desarrollo y proxy hacia la API
    ├── src/                    # Tienda: catálogo, detalle, carrito, pedidos y autenticación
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
cd frontend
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