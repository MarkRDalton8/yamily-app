import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // The app uses JSX inside `.js` files (Next.js style); tell the React plugin
  // to transform those too (Vite only treats .jsx/.tsx as JSX by default).
  plugins: [react({ include: /\.(jsx?|tsx?)$/ })],
  // esbuild's parser also needs the jsx loader for .js so vitest's SSR transform
  // doesn't choke on JSX before the React plugin runs.
  esbuild: { loader: 'jsx', jsx: 'automatic', include: /\.[jt]sx?$/, exclude: [] },
  optimizeDeps: { esbuildOptions: { loader: { '.js': 'jsx' } } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './vitest.setup.js',
    // Playwright specs live in e2e/ and must not be picked up by Vitest.
    exclude: ['node_modules/**', 'e2e/**'],
  },
})
