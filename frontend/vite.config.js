import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Configuración de desarrollo:
// Vite sirve la app React en el puerto 5173 y redirige las rutas de la API
// al backend Express del puerto 3000. Así se evita CORS.
//
// De /admin solo va al backend /admin/sesion: el resto son páginas de
// React y archivos de frontend/admin que sirve Vite.
const backend = { target: 'http://localhost:3000', changeOrigin: true }
//
// El proyecto tiene cuatro entradas:
//   - index.html         -> tienda (React Router)
//   - pages/admin.html   -> panel de administración (admin/main.jsx)
//   - pages/carrito.html y pages/mis-pedidos.html -> cliente (cliente/)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': backend,
      '/api': backend,
      '/productos': backend,
      '/pedidos': backend,
      '/uploads': backend,
      '/admin/sesion': backend,
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./pages/admin.html', import.meta.url)),
        carrito: fileURLToPath(new URL('./pages/carrito.html', import.meta.url)),
        misPedidos: fileURLToPath(new URL('./pages/mis-pedidos.html', import.meta.url)),
      },
    },
  },
})
