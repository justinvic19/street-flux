import input from './catalogue.json' with { type: 'json' };
import { z } from 'zod';
import { shapeSchema } from '../../src/catalogue/index.ts';
import type { FeatureCollection, LineString, Polygon } from 'geojson';

type ReadingFeatures = FeatureCollection<LineString | Polygon>;
const referenceExtractSchema = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(z.unknown()),
  source_crs: z.literal('WGS84 geographic degrees'),
  coordinate_order: z.literal('longitude, latitude'),
  retrieved: z.iso.date(),
  attribution: z.string().trim().min(1),
  licence: z.literal('https://opendatacommons.org/licenses/odbl/1-0/'),
});
const referenceFeatureSchema = z.object({
  type: z.literal('Feature'),
  id: z.union([z.string(), z.number()]).optional(),
  properties: z.record(z.string(), z.unknown()).nullable(),
  geometry: shapeSchema,
});

export function parseReadingReference(input: unknown) {
  const extract = referenceExtractSchema.safeParse(input);
  const features: ReadingFeatures['features'] = [];
  if (extract.success) for (const candidate of extract.data.features) {
    const feature = referenceFeatureSchema.safeParse(candidate);
    if (feature.success) features.push(feature.data);
  }
  return {
    collection: { type: 'FeatureCollection', features } satisfies ReadingFeatures,
    checked: extract.success ? extract.data.retrieved : null,
    attribution: extract.success ? extract.data.attribution : null,
  };
}

const osmIdentifier = z.string().regex(/^[1-9]\d*$/);
const buildingReferenceProperties = z.object({
  role: z.literal('existing-reference-only'),
  osm_way: osmIdentifier,
  osm_version: osmIdentifier,
  osm_timestamp: z.iso.datetime(),
  source: z.url(),
  node_refs: z.array(osmIdentifier),
  node_versions: z.array(osmIdentifier),
});

const buildingReferences = new Map([
  ['reading-broad-street-mall', 'osm-way-41422149'],
  ['reading-hexagon-studio', 'osm-way-41424282'],
]);

/** Reading-only transcription/join. No shared rules interpret council source categories. */
export function curateReading(indicative: ReadingFeatures & { checked: string }, reference: ReturnType<typeof parseReadingReference>) {
  return { ...input, records: input.records.map(record => {
    const referenceId = buildingReferences.get(record.id);
    if (referenceId) {
      const feature = reference.collection.features.find(candidate => candidate.id === referenceId);
      const properties = buildingReferenceProperties.safeParse(feature?.properties);
      const shape = feature?.geometry;
      if (!reference.checked || !reference.attribution || !properties.success || shape?.type !== 'Polygon') {
        return { ...record, geometry: null };
      }
      const { osm_way, osm_version, osm_timestamp, source, node_refs, node_versions } = properties.data;
      if (referenceId !== 'osm-way-' + osm_way ||
        source !== 'https://www.openstreetmap.org/way/' + osm_way ||
        node_refs.length !== shape.coordinates[0].length || node_versions.length !== node_refs.length) {
        return { ...record, geometry: null };
      }
      return { ...record, geometry: {
        shape, role: 'existing place reference', inferred: false, label: 'Existing building reference',
        source: 'reading-reference.geojson · ' + source + ' · ' + reference.attribution,
        sourceCrs: 'WGS84 geographic degrees',
        transformation: 'Unchanged outline from ' + referenceId + ' v' + osm_version + ' (OSM timestamp ' + osm_timestamp + '). The reference download includes the contributing node versions.',
        checked: reference.checked,
        limits: 'Existing mapped building. Proposed works, application boundaries, demolition extent and impact areas require separate evidence.',
      } };
    }
    const feature = indicative.features.find(f => f.id === record.id);
    const p = feature?.properties;
    return { ...record, geometry: feature && p ? {
      shape: feature.geometry, role: p.geometry_role, inferred: p.inferred,
      label: feature.geometry.type === 'LineString' ? 'Indicative corridor' : 'Approximate area',
      source: p.source, sourceCrs: 'WGS84 geographic degrees', transformation: p.method,
      checked: indicative.checked, limits: p.limits,
    } : null };
  }) };
}
