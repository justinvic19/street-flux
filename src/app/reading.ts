import { curateReading, parseReadingReference } from '../../data/reading/curate';
import indicativeText from '../../docs/design/reading-indicative-geometry.geojson?raw';
import referenceText from '../../docs/design/reading-reference.geojson?raw';
import referenceDownload from '../../docs/design/reading-reference.geojson?url';
import indicativeDownload from '../../docs/design/reading-indicative-geometry.geojson?url';
import { validateCatalogue } from '../catalogue';
import type { FeatureCollection, LineString, Polygon } from 'geojson';

const indicative = JSON.parse(indicativeText) as FeatureCollection<LineString | Polygon> & { checked: string };
const reference = parseReadingReference(JSON.parse(referenceText));
export const readingInput = curateReading(indicative, reference);
export const readingValidation = validateCatalogue(readingInput);
export const readingMap = {
  referenceLabels: ['Greyfriars Church', 'Broad Street', 'The Hexagon'],
  labelDirections: { 'reading-friar-street': 'top', 'reading-broad-street-mall': 'right', 'reading-hexagon-studio': 'left' } as const,
  reference: reference.collection,
  // [longitude, latitude]; these are navigation bounds, not coverage or scheme limits.
  bounds: [[-0.9795, 51.4535], [-0.9695, 51.4572]] as [[number, number], [number, number]],
  navigationBounds: [[-0.983, 51.451], [-0.966, 51.459]] as [[number, number], [number, number]],
  checked: reference.checked, referenceDownload, indicativeDownload,
};
