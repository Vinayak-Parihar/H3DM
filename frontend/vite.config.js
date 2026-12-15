import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

const backend = {
  target: 'http://localhost:3000',
  changeOrigin: true,
  secure: false,
}

// https://vite.dev/config/
export default defineConfig({
  // basicSsl: self-signed HTTPS so phones on the LAN get camera / WebXR access
  plugins: [react(), tailwindcss(), basicSsl()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': backend,
      '/images': backend,
      '/models': backend,
    },
  },
})
