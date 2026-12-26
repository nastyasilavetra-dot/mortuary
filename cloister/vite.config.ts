import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 900000, modulePreload: false },
})
