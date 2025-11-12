import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'TileLib',
      formats: ['es', 'umd'],
      fileName: (format) => format === 'umd' ? 'umd/index.umd' : 'index'
    },
    rollupOptions: {
      external: ['fabric'],
      output: {
        globals: {
          fabric: 'fabric'
        }
      }
    }
  }
})
