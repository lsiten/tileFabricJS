import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  server: {
    port: 5173
  },
  resolve: {
    alias: {
      '@tile/lib': path.resolve(__dirname, '../../packages/tile-lib/src/index.ts')
    }
  }
})
