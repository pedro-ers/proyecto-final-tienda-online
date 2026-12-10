import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Configuración de desarrollo:
// Vite sirve React en el puerto 5173 y redirige /auth y /api
// al backend Express del puerto 3000. Así se evita CORS.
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
})
