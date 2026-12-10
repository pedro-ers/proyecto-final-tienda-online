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
