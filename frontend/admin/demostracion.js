const fotos = '/admin/hardware.jpg';

const datosProductos = [
    ['Teclado mecánico Atlas 75', 'Teclados', 'Formato 75% · interruptores lineales', 5490, 28],
    ['Auriculares Pulse H7', 'Audio', 'Inalámbricos · micrófono extraíble', 3890, 6],
    ['Ratón Vektor M2', 'Ratones', 'Sensor óptico · 59 g', 2490, 34],
    ['Monitor Prisma 27″', 'Monitores', 'QHD · 165 Hz · panel IPS', 17490, 0],
    ['Micrófono Studio S1', 'Audio', 'USB-C · patrón cardioide', 4290, 12],
    ['Control Drift X', 'Controles', 'Inalámbrico · joysticks magnéticos', 3190, 4]
];

export const productos = datosProductos.map(([nombre, categoria, descripcion, precio, stock], indice) => ({
    id: `demo-producto-${indice + 1}`,
    nombre,
    categoria,
    descripcion,
    precio,
    stock,
    imagen: { url: fotos, posicion: `${indice % 3 * 50}% ${indice < 3 ? 0 : 100}%`, mosaico: true }
}));

export const pedidos = [
    ['NX-1048', '2026-12-10T13:15:00Z', 'Cliente de prueba 01', 'pendiente', [[0, 1], [2, 1]]],
    ['NX-1047', '2026-12-10T12:30:00Z', 'Cliente de prueba 02', 'enviado', [[1, 1]]],
    ['NX-1046', '2026-12-09T18:20:00Z', 'Cliente de prueba 03', 'entregado', [[3, 1]]],
    ['NX-1045', '2026-12-09T15:15:00Z', 'Cliente de prueba 04', 'pendiente', [[5, 2]]],
    ['NX-1044', '2026-12-08T15:40:00Z', 'Cliente de prueba 05', 'enviado', [[4, 1], [1, 1]]],
    ['NX-1043', '2026-12-08T14:05:00Z', 'Cliente de prueba 06', 'entregado', [[2, 1]]]
].map(([_id, fecha, usuario, estado, lineas]) => {
    const items = lineas.map(([indice, cantidad]) => {
        const { id: producto, nombre, precio, imagen } = productos[indice];
        return { producto, nombre, precio, cantidad, imagen };
    });
    return { _id, fecha, usuario, estado, items, total: items.reduce((total, item) => total + item.precio * item.cantidad, 0) };
});
