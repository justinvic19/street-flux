import { defineConfig } from '@playwright/test';
import development from './playwright.config';

// Reuse the resident acceptance test against the actual static bundle.
export default defineConfig({
  ...development,
  testMatch: '**/explore.spec.ts',
  use: { ...development.use, baseURL: 'http://127.0.0.1:4173' },
  metadata: { built: true },
  outputDir: 'test-results/built',
});
