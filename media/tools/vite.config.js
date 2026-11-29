import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Páginas auxiliares para gravar os takes: editor.html (Monaco) e excalidraw.html.
export default defineConfig({
  plugins: [react()],
  server: { port: 5199, fs: { allow: [resolve(__dirname, '../..')] } },
  build: { rollupOptions: { input: { editor: resolve(__dirname, 'editor.html'), excalidraw: resolve(__dirname, 'excalidraw.html') } } },
  define: { 'process.env.IS_PREACT': JSON.stringify('false') },
})
