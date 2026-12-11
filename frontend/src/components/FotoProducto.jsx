import { useState } from 'react'
import { fotoUrl } from '../../cliente/utiles.js'

// Si la foto falta o no carga, muestra un recuadro en su lugar
export default function FotoProducto({ producto, lazy = false }) {
  const url = fotoUrl(producto.imagen)
  const [fallida, setFallida] = useState(null)

  if (!url || fallida === url) {
    return (
      <div className="foto-vacia" role="img" aria-label={producto.nombre}>
        Sin foto
      </div>
    )
  }

  return (
    <img
      src={url}
      alt={producto.nombre}
      loading={lazy ? 'lazy' : undefined}
      onError={() => setFallida(url)}
    />
  )
}
