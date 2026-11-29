import type { FullConfig } from '@playwright/test';
import { createServer, preview } from 'vite';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { resolve } from 'node:path';

/** Own the Vite server in-process: Windows sandbox can deny Playwright's taskkill /T teardown. */
export default async function setup(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!);
  const options = { host: url.hostname, port: Number(url.port), strictPort: true };
  await mkdir('.local', { recursive: true });
  process.env.STREETFLUX_DISCOVERY_DIR = await mkdtemp(resolve('.local', 'browser-discovery-'));
  process.env.STREETFLUX_DISCOVERY_FIXTURES = '1';
  if (config.metadata.built) {
    const server = await preview({ preview: options });
    return () => server.close();
  }
  const server = await createServer({ server: options });
  await server.listen();
  return () => server.close();
}
