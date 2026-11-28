import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { discoveryDirectory, localDiscoveryDisplay } from './scripts/reading-discovery/display.ts';

export default defineConfig({
  plugins: [react(), localDiscoveryDisplay(process.env.STREETFLUX_DISCOVERY_DIR ?? discoveryDirectory)],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] }, watch: { ignored: ['**/.local/**'] } },
  test: { include: ['tests/**/*.test.ts'] },
});
