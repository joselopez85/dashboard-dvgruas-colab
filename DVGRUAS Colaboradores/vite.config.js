import { fileURLToPath, URL } from 'node:url'

import { createLogger, defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Proxy de desarrollo hacia la API de dv-platform.
// En producción el frontend habla directamente con https://api.dvgruas.cc/api
// (ver src/services/api.js). El proxy evita CORS, problemas de cookies y
// buffering del SSE mientras se trabaja en local.
const API_DEV_TARGET = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3012'

// El SSE de /jobs/:id/stream termina con `res.end()`; si el cliente cierra a
// la vez, el proxy registra ECONNRESET. Es esperado: el store tolera el corte
// y sigue con polling. El resto de errores del proxy sí se loguea.
const logger = createLogger()
const customLogger = {
  ...logger,
  error(msg, options) {
    if (
      options?.error?.code === 'ECONNRESET' &&
      /\/api\/jobs\/[^/]+\/stream/.test(String(msg))
    ) {
      return
    }
    logger.error(msg, options)
  },
}

// https://vite.dev/config/
export default defineConfig({
  customLogger,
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
