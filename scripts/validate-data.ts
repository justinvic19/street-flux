import { readFileSync } from 'node:fs';
import { validateCatalogue, shapeSchema } from '../src/catalogue/index.ts';
import { curateReading, parseReadingReference } from '../data/reading/curate.ts';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../docs/design/${name}`, import.meta.url), 'utf8'));
const reference = read('reading-reference.geojson');
const indicative = read('reading-indicative-geometry.geojson');
const parsedReference = parseReadingReference(reference);
const result = validateCatalogue(curateReading(indicative, parsedReference));
const errors: string[] = result.success ? [] : result.errors.map(e => `${e.path}: ${e.message}`);
if (!parsedReference.checked) errors.push('Invalid Reading reference extract provenance');
// This is a Reading-source check, not a nationwide domain bounding box.
for (const collection of [reference, indicative]) {
  const seen = new Set();
  if (!collection.licence || !collection.attribution) errors.push('Missing geometry licence/attribution');
  if (!Array.isArray(collection.features)) { errors.push('Missing geometry feature array'); continue; }
  for (const feature of collection.features) {
    if (!feature || typeof feature !== 'object') { errors.push('Invalid geometry feature'); continue; }
    if (seen.has(feature.id)) errors.push(`Duplicate geometry ID ${feature.id}`);
    seen.add(feature.id);
    const parsed = shapeSchema.safeParse(feature.geometry);
    if (!parsed.success) { errors.push(`${feature.id}: ${parsed.error.message}`); continue; }
    const points = parsed.data.type === 'Polygon' ? parsed.data.coordinates.flat() : parsed.data.coordinates;
    if (points.some(([lng, lat]) => lng < -0.983 || lng > -0.966 || lat < 51.451 || lat > 51.459)) errors.push(`${feature.id}: outside checked extract; verify coordinate order`);
    if (collection === reference && (!feature.properties?.osm_version || !feature.properties.node_versions?.length)) errors.push(`${feature.id}: missing OSM versions`);
  }
}
if (result.success) {
  for (const feature of indicative.features) if (!result.catalogue.records.some(r => r.id === feature.id)) errors.push(`Unmatched indicative geometry: ${feature.id}`);
  for (const warning of result.warnings) console.warn(`${warning.path}: ${warning.message}`);
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Data valid: ${result.success ? result.catalogue.records.length : 0} records; ${reference.features.length} reference and ${indicative.features.length} indicative features. Structural checks do not verify source truth.`);
