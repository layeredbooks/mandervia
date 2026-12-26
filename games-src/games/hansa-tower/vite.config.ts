import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: '../../../static/games/hansa-tower',
    emptyOutDir: true,
  },
});
