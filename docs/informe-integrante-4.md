# Aporte al informe final — Panel administrativo NEXO

- **Asignatura** · Programación Web Full Stack, ITLA
- **Profesor** · Luis Soto Mirambeaux
- **Integrante 4** · Oskarling Moises Mendez Mercedes
- **Rama** · `oskar/panel-admin`

## Responsabilidad y alcance

Implementé el listado administrativo de pedidos, la actualización de estado y el control de acceso con JWT y rol `admin`. Desarrollé el panel en React con Vite y CSS propio, con inventario, búsqueda y filtros, formularios de alta y edición con fotografía, confirmación de eliminación y vista del pedido. Conecté el panel con el login de Pedro y con el contrato del controlador de productos de Robert. Coordiné los pasos de integración, la documentación y la verificación desde una copia limpia.

## Arquitectura y endpoints

El backend sigue MVC. Los routers reciben la solicitud y ejecutan los middlewares. Los controladores consultan o actualizan documentos mediante modelos Mongoose. El frontend separa la vista, el servicio HTTP y la sesión. Las operaciones de productos reutilizan el controlador y Multer del integrante correspondiente. El router de pedidos recibe el modelo compartido mediante `crearPedidoAdminRouter(Pedido)`.

- `POST /auth/login` valida la cuenta con bcrypt y emite el JWT de Pedro. El navegador presenta el token en `Authorization: Bearer <token>`.
- `GET /admin/sesion` verifica el token y el rol `admin`. Responde `401` si falta un token válido y `403` si el rol no está autorizado.
- `GET /pedidos` lista todos los pedidos. La respuesta expone `_id`, `usuario`, `items`, `total`, `estado` y `fecha`, con `producto`, `nombre`, `precio` y `cantidad` por ítem.
- `PUT /pedidos/:id/estado` valida el identificador y acepta `pendiente`, `enviado` o `entregado`. Actualiza exclusivamente `estado` con las validaciones de Mongoose y devuelve los mismos campos públicos del listado.
- El inventario consume el listado y las operaciones de creación, edición y eliminación del módulo de productos. Multer recibe `imagen` en solicitudes multipart. La fotografía se conserva al editar sin enviar un archivo nuevo.

## Instalación y ejecución

Usar Node.js 24, una base MongoDB de desarrollo y los archivos de bloqueo de npm. Seguir las instrucciones de [instalación e integración](../README.md) para instalar con `npm ci`, configurar `backend/.env`, iniciar ambos servicios y ejecutar la compilación. Los datos locales de grabación y las credenciales desechables pertenecen a la base de pruebas.

## Evidencia de verificación

| Verificación | Resultado y alcance |
| --- | --- |
| Instalación limpia y compilación | `npm ci` para backend y frontend en una copia nueva de `9bff176`. Pasaron `node --test` y `npm --prefix frontend run build`. |
| Pruebas HTTP | 19 casos aprobados. Las 18 pruebas de pedidos usan un modelo sustituto y comprueban respuestas, permisos, validación y actualización exclusiva de `estado`. La prueba de sesión usa el router y los middlewares reales con JWT de prueba. |
| Sesión y productos con MongoDB | En la instancia aislada se probó el login de Pedro, el rechazo de clientes y tokens vencidos, y el CRUD con el modelo y controlador de Robert. Se verificaron búsqueda, conservación y reemplazo de fotografía, eliminación y limpieza del archivo. El montaje del router de productos fue temporal. |
| Pedidos en el navegador | El listado, el detalle y el cambio de estado se comprobaron con un modelo sustituto en memoria. La persistencia real queda pendiente del modelo `Pedido` de Jofry. |

## Secuencia del video

1. Abrir el panel de grabación y entrar con la cuenta local de administrador. Mostrar el inventario y una fotografía servida en `/uploads`.
2. Crear un producto con fotografía. Editar su precio y stock manteniendo la foto. Eliminar ese mismo producto mediante la confirmación del panel.
3. Abrir Pedidos, consultar un detalle y cambiar el estado de `pendiente` a `enviado`. Si se usa el entorno aislado con datos en memoria, decirlo al iniciar esa parte del video. El cambio se pierde al reiniciar ese entorno.
4. Explicar el recorrido de una petición desde React al router, pasar por la verificación JWT y la autorización `admin`, llegar al controlador y, cuando el modelo está conectado, consultar o actualizar MongoDB. Mostrar el caso de permisos insuficientes solo si el tiempo del video lo permite.

## Bloqueos grupales pendientes

- **Robert** publicó el modelo `Producto`, el controlador y Multer en `ae9d00b`. Falta publicar el router, acordar su prefijo y montar la ruta estática `/uploads`.
- **Jofry.** El modelo `Pedido` y las rutas del cliente siguen vacíos en las referencias públicas revisadas. Se necesita el modelo compartido para verificar la persistencia de pedidos con MongoDB.
- **Frontend compartido.** Las páginas de tienda e inicio de sesión siguen vacías. El panel compila como entrada de Vite y su integración con la tienda queda para la combinación del equipo.
