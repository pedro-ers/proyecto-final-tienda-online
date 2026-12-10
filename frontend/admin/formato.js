const moneda = new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' });
const fecha = new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'short', year: 'numeric' });
const cantidades = new Intl.NumberFormat('es-DO');

export const precio = (valor) => moneda.format(valor);
export const dia = (valor) => fecha.format(new Date(valor));
export const numero = (valor) => cantidades.format(valor);
export const estadosPedido = { pendiente: 'Pendiente', enviado: 'Enviado', entregado: 'Entregado' };
export const disponibilidades = { disponible: 'Disponible', bajo: 'Stock bajo', agotado: 'Agotado' };

export const disponibilidad = (stock) => {
    if (stock === 0) return 'agotado';
    return stock <= 6 ? 'bajo' : 'disponible';
};
