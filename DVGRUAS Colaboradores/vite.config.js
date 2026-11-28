import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Proxy de desarrollo hacia la API de dv-platform.
// En producción el frontend habla directamente con https://api.dvgruas.cc/api
// (ver src/services/api.js). El proxy evita CORS, problemas de cookies y
// buffering del SSE mientras se trabaja en local.
const API_DEV_TARGET = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3012'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: API_DEV_TARGET,
        changeOrigin: true,
      },
    },
  },
})
