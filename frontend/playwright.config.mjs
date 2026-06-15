import { defineConfig } from '@playwright/test'

// E2E runs against the already-running dev servers (frontend :3000, backend :8000).
// Start them first: backend `uvicorn app.main:app`, frontend `npm run dev`.
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    trace: 'on-first-retry',
  },
})
