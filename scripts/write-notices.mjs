import fs from 'node:fs';
import path from 'node:path';

const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const notices = ['StreetFlux runtime dependency notices\n\nSoftware notices are separate from the ODbL geometry attribution and linked council evidence.\n'];
for (const [directory, entry] of Object.entries(lock.packages)) {
  if (!directory || entry.dev || entry.devOptional) continue;
  const pkg = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'));
  const files = fs.readdirSync(directory).filter(name => /^(licen[sc]e|copying|notice)(\.|$)/i.test(name) && fs.statSync(path.join(directory, name)).isFile());
  if (!files.length) throw new Error(`Missing licence text for ${pkg.name}`);
  notices.push(`\n${'='.repeat(72)}\n${pkg.name} ${pkg.version} (${pkg.license})\n${'='.repeat(72)}\n`);
  for (const file of files) notices.push(fs.readFileSync(path.join(directory, file), 'utf8'));
}
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/THIRD_PARTY_NOTICES.txt', notices.join('\n'));
console.log('Runtime software notices generated.');
