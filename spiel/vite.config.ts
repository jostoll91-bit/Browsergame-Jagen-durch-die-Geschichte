import { defineConfig } from 'vite';

// base './' damit das Spiel auch unter einem Unterpfad (GitHub Pages /spiel/) läuft
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { main: 'index.html', muster: 'muster.html' } } },
  test: { environment: 'node' },
} as any);
