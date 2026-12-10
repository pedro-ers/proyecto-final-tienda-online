import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [react()],
    build: {
        rollupOptions: {
            input: fileURLToPath(new URL('./pages/admin.html', import.meta.url))
        }
    }
});
