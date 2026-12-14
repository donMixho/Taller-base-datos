import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  envDir: '..', // un solo .env en la raíz; solo las variables VITE_ llegan al navegador
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
