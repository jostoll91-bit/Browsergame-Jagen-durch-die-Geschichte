import { defineConfig } from 'vite';

// base './' damit das Spiel auch unter einem Unterpfad (GitHub Pages /spiel/) läuft
export default defineConfig({
  base: './',
  test: { environment: 'node' },
} as any);
