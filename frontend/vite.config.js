import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [react()],
    build: {
        rollupOptions: {
            input: {
                admin: fileURLToPath(new URL('./pages/admin.html', import.meta.url)),
                carrito: fileURLToPath(new URL('./pages/carrito.html', import.meta.url)),
                misPedidos: fileURLToPath(new URL('./pages/mis-pedidos.html', import.meta.url))
            }
        }
    }
});
