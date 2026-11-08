import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = process.cwd();
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.[cm]?tsx?$/.test(file)) files.push(file);
  }
}
walk('src'); walk('data');
const errors = [];
const options = { moduleResolution: ts.ModuleResolutionKind.Bundler, resolveJsonModule: true };
function inspect(file, code) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const from = file.replaceAll('\\', '/');
  const shared = /^src\/(catalogue|exploration)\//.test(from);
  function check(specifier, dynamic = false) {
    const clean = specifier.replace(/\?.*$/, '');
    const resolved = ts.resolveModuleName(clean, path.resolve(file), options, ts.sys).resolvedModule;
    const to = resolved ? path.relative(root, resolved.resolvedFileName).replaceAll('\\', '/') : clean;
    const isMap = from === 'src/ui/MapView.tsx';
    if (clean.startsWith('leaflet') && !isMap && !clean.endsWith('.css')) errors.push(`${from}: Leaflet belongs only in MapView`);
    if (shared) {
      if (dynamic) errors.push(`${from}: shared modules cannot dynamically import`);
      if (/^(src\/(ui|app)|data)\//.test(to) || /^(react|react-dom|leaflet|node:)/.test(clean)) errors.push(`${from}: forbidden shared dependency ${specifier}`);
      if (from.startsWith('src/catalogue/') && to.startsWith('src/exploration/')) errors.push(`${from}: catalogue cannot depend on exploration`);
      if (!clean.startsWith('.') && !['zod', '@turf/kinks', 'geojson'].includes(clean)) errors.push(`${from}: external dependency ${specifier} is not allowed in shared rules`);
    }
    if (from.startsWith('src/ui/') && /^(data|src\/app)\//.test(to)) errors.push(`${from}: UI cannot import source curation/composition`);
    if (from.startsWith('data/')) {
      const own = from.split('/')[1];
      if ((to.startsWith('data/') && to.split('/')[1] !== own) || /src\/(ui|app|exploration)\//.test(to)) errors.push(`${from}: source adapter depends on another adapter or presentation`);
    }
    if (shared && clean.startsWith('.') && !resolved) errors.push(`${from}: unresolved import ${specifier}`);
  }
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) check(node.moduleSpecifier.text);
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      if (!ts.isStringLiteral(node.arguments[0])) errors.push(`${from}: nonliteral dynamic import cannot be checked`);
      else check(node.arguments[0].text, true);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'require') errors.push(`${from}: use statically checkable ESM imports`);
    ts.forEachChild(node, visit);
  }
  visit(source);
}
for (const file of files) inspect(file, fs.readFileSync(file, 'utf8'));
if (process.argv.includes('--probe')) inspect('src/catalogue/forbidden-probe.ts', "import L from 'leaflet'; import '../../data/reading/curate'; import '../ui/Explorer';");
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Dependency rules passed for ${files.length} modules.`);
