import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Configuración de desarrollo:
// Vite sirve la app React en el puerto 5173 y redirige /auth y /api
// al backend Express del puerto 3000. Así se evita CORS.
//
// El proyecto tiene dos entradas:
//   - index.html         -> tienda (React Router)
//   - pages/admin.html   -> panel de administración (admin/main.jsx)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./pages/admin.html', import.meta.url)),
      },
    },
  },
})
