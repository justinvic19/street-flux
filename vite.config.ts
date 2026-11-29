import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { discoveryDirectory, localDiscoveryDisplay } from './scripts/reading-discovery/display.ts';

const outputRoot = process.env.STREETFLUX_DISCOVERY_DIR ?? discoveryDirectory;
export default defineConfig({
  plugins: [react(), localDiscoveryDisplay(outputRoot, resolve(outputRoot) !== resolve(discoveryDirectory))],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] }, watch: { ignored: ['**/.local/**'] } },
  test: { include: ['tests/**/*.test.ts'] },
});
