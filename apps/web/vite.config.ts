/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Em desenvolvimento o Vite repassa /api para a API Spring Boot (porta 8080),
// reproduzindo a mesma origem que o Nginx oferece em produção.
// Modo "previa" (npm run build:previa): troca a API real por src/lib/api.local.ts, que roda no
// navegador sem servidor. Serve para demonstrar no celular antes do deploy na VPS.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'previa' ? './' : '/',
  resolve: {
    alias: mode === 'previa'
      ? [{ find: /^(\.\.\/)+lib\/api$/, replacement: fileURLToPath(new URL('./src/lib/api.local.ts', import.meta.url)) }]
      : [],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:8080', changeOrigin: false },
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:8080', changeOrigin: false },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
}))
