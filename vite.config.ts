import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { discoveryDirectory, localDiscoveryDisplay } from './scripts/reading-discovery/display.ts';

const outputRoot = process.env.STREETFLUX_DISCOVERY_DIR ?? discoveryDirectory;
const fixtureMode = process.env.STREETFLUX_DISCOVERY_FIXTURES === '1' && resolve(outputRoot) !== resolve(discoveryDirectory);
export default defineConfig({
  plugins: [react(), localDiscoveryDisplay(outputRoot, fixtureMode)],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] }, watch: { ignored: ['**/.local/**'] } },
  test: { include: ['tests/**/*.test.ts'] },
});
