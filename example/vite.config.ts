import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: './', // relative asset paths so the demo works on GitHub Pages project sites
  server: { port: 5174 },
})
