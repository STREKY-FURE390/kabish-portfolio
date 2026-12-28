import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Link previews need the share image's full address. Vercel names the site's domain at build time.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
const shareImage = {
  name: 'share-image',
  transformIndexHtml: (html) => (site ? html.replace('content="/og.jpg"', `content="https://${site}/og.jpg"`) : html),
}

export default defineConfig({
  plugins: [react(), shareImage],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
})
