import { expect, test } from 'vitest';
import { validateCatalogue } from '../src/catalogue';
import { readingInput } from '../src/app/reading';
import { explore } from '../src/exploration';
import { syntheticCatalogue } from './fixtures/synthetic';
import type { Catalogue } from '../src/catalogue';

function checkedCatalogue() {
  const result = validateCatalogue(readingInput);
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.catalogue;
}

// Expectations manually transcribed from the checked specification, not generated from curation.
test('checked specification: theatre discovery retains dated work, seasonal target and separate permission history', () => {
  const result = explore(checkedCatalogue(), { locationId: 'reading', selectedId: 'reading-hexagon-studio', asOfDate: '2026-11-01' });
  expect(result.entries.map(e => e.name)).toEqual(['Friar Street enhancements', 'Broad Street Mall', 'Hexagon Studio Theatre']);
  expect(result.mapEntries).toHaveLength(3);
  expect(result.selected).toMatchObject({
    deliveryLabel: 'Work reported · 7 October 2026', timingLabel: 'Opening target: spring 2027', geometryLabel: 'Existing building reference',
    record: { permission: { eventDate: '2025-01-08' }, timing: { year: 2027 }, history: expect.arrayContaining([
      expect.objectContaining({ date: '2024-04-24', relationship: 'original design' }),
      expect.objectContaining({ date: '2025-01-08', relationship: 'revises earlier design' }),
    ]) },
  });
});

test('synthetic other authority: issued permission does not imply work; missing geometry and older versions remain readable', () => {
  const input = syntheticCatalogue() as Catalogue;
  const second = structuredClone(input.records[0]);
  second.id = 'another:proposal';
  second.applications[0].authority = 'Another authority';
  second.history.push({ id: 'test:new', date: '2026-11-02', text: 'Synthetic later observation', sources: ['test:source'], follows: 'test:original', relationship: 'later observation' });
  input.records.push(second);
  const valid = validateCatalogue(input);
  expect(valid.success).toBe(true);
  if (!valid.success) return;
  const result = explore(valid.catalogue, { locationId: 'elsewhere', selectedId: 'another:proposal', asOfDate: '2026-11-02' });
  expect(result.entries).toHaveLength(2);
  expect(result.mapEntries).toHaveLength(0);
  expect(result.selected).toMatchObject({ deliveryEmphasis: false, deliveryLabel: 'Delivery unverified', geometryLabel: 'Geometry unavailable', record: { category: { original: 'UNMAPPED' }, history: [{ id: 'test:original' }, { id: 'test:new' }] } });
  expect(explore(valid.catalogue, { locationId: 'elsewhere', selectedId: 'missing', asOfDate: '2026-11-02' })).toMatchObject({ selected: null, selectionUnavailable: true, entries: expect.any(Array) });
  expect(explore(valid.catalogue, { locationId: 'missing', selectedId: null, asOfDate: '2026-11-02' })).toMatchObject({ location: null, entries: [] });
});

test('checked specification: mall keeps conditional resolution, lapsed and withdrawn history, conflicting evidence and no delivery date', () => {
  const result = explore(checkedCatalogue(), { locationId: 'reading', selectedId: 'reading-broad-street-mall', asOfDate: '2026-11-01' });
  expect(result.selected).toMatchObject({ deliveryEmphasis: false, timingLabel: 'Timing unknown', record: {
    permission: { eventDate: '2025-04-30' },
    history: expect.arrayContaining([
      expect.objectContaining({ date: '2024-12-06', relationship: 'lapsed permission' }),
      expect.objectContaining({ date: '2025-03-21', relationship: 'separate enabling application' }),
    ]),
    uncertainty: expect.arrayContaining([expect.objectContaining({ text: expect.stringMatching(/12\.5%.*10\.1%/), sources: ['rbc:S1', 'rbc:S2'] })]),
  } });
});

test('synthetic passage of time: past target and advertised deadline do not become completed work or a closed form', () => {
  const catalogue = checkedCatalogue();
  const late = explore(catalogue, { locationId: 'reading', selectedId: 'reading-hexagon-studio', asOfDate: '2028-01-01' });
  expect(late.selected).toMatchObject({ timingNotice: 'Past target; outcome unverified', deliveryLabel: 'Work reported · 7 October 2026',
    participation: { deadlineLabel: 'Advertised deadline passed; extension not verified', checked: '2026-11-01', availability: 'unverified' } });
  const afterDeadline = explore(catalogue, { locationId: 'reading', selectedId: 'reading-friar-street', asOfDate: '2026-12-01' });
  expect(afterDeadline.selected).toMatchObject({ timingLabel: 'Timing unknown', participation: { deadlineLabel: 'Advertised deadline passed; extension not verified' } });
});
