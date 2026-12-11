import { defineConfig } from '@playwright/test'
export default defineConfig({
  use: {
    baseURL: 'http://localhost:4173/booksutistory/',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: { command: 'npm run preview -- --host localhost --strictPort --bypass-lock', url: 'http://localhost:4173/booksutistory/' },
})
