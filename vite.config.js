import { defineConfig } from 'vite';
export default defineConfig({ server: { port: 5180, strictPort: true }, build: { target: 'es2022', rollupOptions: { input: { ru: 'index.html', en: 'en/index.html', ky: 'ky/index.html' } } } });
