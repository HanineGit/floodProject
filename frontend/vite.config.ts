import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le proxy évite tout problème de CORS : le navigateur appelle /api/v1/...
// et Vite redirige vers nginx (conteneur "web") sur http://localhost.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost',
    },
  },
})
