import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { DiscoveryDisplay } from '../../src/exploration/agenda-observations.ts';
import type { DiscoveryRun } from './check.ts';

export const discoveryDirectory = '.local/reading-discovery';

async function readDisplay(directory: string): Promise<DiscoveryDisplay> {
  const display: DiscoveryDisplay = { lastCheck: null, observations: null };
  const runs = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const names = runs.filter(entry => entry.isDirectory() && entry.name.startsWith('run-')).map(entry => entry.name).sort().reverse();
  for (const name of names) {
    const json = await readFile(resolve(directory, name, 'run.json'), 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null; // The check is still running or was interrupted.
      throw error;
    });
    if (!json) continue;
    const run = JSON.parse(json) as DiscoveryRun;
    if (run.version !== 1) throw new Error('Unrecognised saved check version');
    display.lastCheck ??= { finishedAt: run.finishedAt, state: run.state, reason: run.reason };
    if (run.state === 'processed' && run.observations) {
      display.observations = run.observations;
      break;
    }
  }
  return display;
}

export function localDiscoveryDisplay(directory: string): Plugin {
  const serve: NonNullable<Plugin['configureServer']> = server => {
    server.middlewares.use('/_streetflux/reading-discovery', (request, response) => {
      const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress ?? '');
      if (request.method !== 'GET' || !loopback) {
        response.writeHead(404).end();
        return;
      }
      void readDisplay(directory).then(display => {
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(display));
      }).catch(() => {
        response.writeHead(500, { 'cache-control': 'no-store' }).end();
      });
    });
  };
  return { name: 'streetflux-local-discovery-display', configureServer: serve, configurePreviewServer: serve as NonNullable<Plugin['configurePreviewServer']> };
}
