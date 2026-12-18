const { defineConfig } = require('vite');

module.exports = defineConfig({
  root: 'frontend',
  base: './',
  build: {
    outDir: '../static/dist',
    emptyOutDir: true,
    sourcemap: false
  }
});
