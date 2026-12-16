import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: funciona igual en https://<usuario>.github.io/<repo>/ que en un dominio propio.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: true, port: 5173 },
})
