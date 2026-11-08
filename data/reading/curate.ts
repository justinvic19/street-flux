import input from './catalogue.json' with { type: 'json' };
import type { FeatureCollection, LineString, Polygon } from 'geojson';

/** Reading-only transcription/join. No shared rules interpret council source categories. */
export function curateReading(indicative: FeatureCollection<LineString | Polygon> & { checked: string }) {
  return { ...input, records: input.records.map(record => {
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
