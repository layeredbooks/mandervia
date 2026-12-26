import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: '../../../static/games/explore-mandervia',
    emptyOutDir: true,
  },
});
