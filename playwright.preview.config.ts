import { defineConfig } from '@playwright/test';
import development from './playwright.config';

// Reuse the resident and street-background checks against the actual static bundle.
export default defineConfig({
  ...development,
  testMatch: ['**/explore.spec.ts', '**/basemap.spec.ts', '**/mobile-workspace.spec.ts'],
  use: { ...development.use, baseURL: 'http://127.0.0.1:4173' },
  metadata: { built: true },
  outputDir: 'test-results/built',
});
