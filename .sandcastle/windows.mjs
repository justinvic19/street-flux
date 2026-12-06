import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const custom = args.indexOf('--installation');
const installation = custom < 0 ? fileURLToPath(new URL('./runtime/windows.json', import.meta.url)) : args.splice(custom, 2)[1];
let config;
try { config = JSON.parse(readFileSync(installation, 'utf8')); }
catch { console.error('AFK runtime is not installed. See .sandcastle/README.md.'); process.exit(1); }
if (process.platform !== 'win32') { console.error('Use main.mts directly inside WSL.'); process.exit(1); }
for (const name of ['distro', 'linuxRepository', 'codexBinary', 'codexHome', 'ghBinary']) {
  if (typeof config[name] !== 'string' || !config[name]) throw new Error(`Invalid installation: ${name}`);
}
// The Claude OAuth token is a secret, unlike the path-only fields above: never pass it as a
// /usr/bin/env argv token, which would sit in plain sight in the process list (Task Manager, ps).
// Forward it (if the host process has it) through WSL's own WSLENV passthrough instead, which
// transfers the value outside any command line.
const wslenv = ['AFK_HOST_CLAUDE_OAUTH_TOKEN', process.env.WSLENV].filter(Boolean).join(':');
const child = spawn('wsl.exe', ['--distribution', config.distro, '--exec', '/usr/bin/env',
  `AFK_CODEX_BIN=${config.codexBinary}`, `AFK_HOST_CODEX_HOME=${config.codexHome}`,
  `AFK_HOST_GH_BIN=${config.ghBinary}`, 'node', `${config.linuxRepository}/.sandcastle/main.mts`, ...args,
], { stdio: 'inherit', windowsHide: true, env: { ...process.env, WSLENV: wslenv } });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
