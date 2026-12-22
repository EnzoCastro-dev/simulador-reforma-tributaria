import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Caminho relativo: o mesmo build funciona no GitHub Pages e em qualquer servidor.
export default defineConfig({ base: './', plugins: [react()] });
