import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { shapeSchema, validateCatalogue } from '../src/catalogue';
import { syntheticCatalogue } from './fixtures/synthetic';
import { syntheticDesignContext } from './fixtures/design-image';
import type { Catalogue } from '../src/catalogue';

test.each([
  { name: 'missing ring', coordinates: [], path: ['coordinates'] },
  { name: 'empty ring', coordinates: [[]], path: ['coordinates', 0] },
])('synthetic: polygon with $name returns structured validation errors', ({ coordinates, path }) => {
  const result = shapeSchema.safeParse({ type: 'Polygon', coordinates });
  expect(result).toMatchObject({ success: false, error: { issues: expect.arrayContaining([
    expect.objectContaining({ code: 'too_small', path }),
  ]) } });
});

test('synthetic: unknown delivery and missing geometry remain publishable, with distinct source and event dates', () => {
  const result = validateCatalogue(syntheticCatalogue());
  expect(result).toMatchObject({ success: true, catalogue: {
    records: [{ delivery: { state: 'unverified', eventDate: null }, geometry: null }],
    sources: [{ published: '2025-01-08', checked: '2026-11-01' }],
  } });
});

test('synthetic: invalid shapes, duplicate identity, unknown location and undated delivery reports block publication', () => {
  const input = syntheticCatalogue() as Catalogue;
  input.records.push(structuredClone(input.records[0]));
  input.records[0].locationId = 'missing';
  input.records[0].delivery.state = 'work-reported';
  input.records[0].geometry = {
    shape: { type: 'Polygon', coordinates: [[[0, 0], [2, 2], [0, 2], [2, 0], [0, 0]]] },
    role: 'approximate location', inferred: true, label: 'Approximate area', source: 'Synthetic',
    sourceCrs: 'WGS84 geographic degrees', transformation: 'Synthetic bow-tie', checked: '2026-11-01', limits: 'Synthetic only',
  };
  const result = validateCatalogue(input);
  expect(result).toMatchObject({ success: false, errors: expect.arrayContaining([
    expect.objectContaining({ path: 'records.1.id' }),
    expect.objectContaining({ path: 'records.0.locationId' }),
    expect.objectContaining({ path: 'records.0.delivery.eventDate' }),
    expect.objectContaining({ path: 'records.0.geometry.shape' }),
  ]) });
});

test('synthetic: publication rejects dangling evidence and history references rather than silently dropping provenance', () => {
  const input = syntheticCatalogue();
  input.records[0].summary.sources = ['missing:source'];
  input.records[0].history[0].follows = 'missing:revision' as never;
  const result = validateCatalogue(input);
  expect(result).toMatchObject({ success: false, errors: expect.arrayContaining([
    { path: 'records.0.summary.sources', message: 'Unknown source: missing:source' },
    { path: 'records.0.history.0.follows', message: 'Unknown history event: missing:revision' },
  ]) });
});

test('synthetic: location evidence survives validation without geometry', () => {
  const input = syntheticCatalogue();
  Object.assign(input.records[0], { locationExplanation: {
    meaning: 'Synthetic approximate location',
    evidence: [{ text: 'Synthetic location claim', sources: ['test:source'], locator: 'PDF p.2, section 1', pdfPage: 2, checked: '2026-11-26' }],
    method: 'Synthetic editorial drawing', limits: 'Synthetic extent unknown',
  } });
  expect(validateCatalogue(input)).toMatchObject({ success: true, catalogue: { records: [{
    geometry: null,
    locationExplanation: { meaning: 'Synthetic approximate location', evidence: [{
      sources: ['test:source'], locator: 'PDF p.2, section 1', pdfPage: 2, checked: '2026-11-26',
    }] },
  }] } });
});

test.each([
  { sourceId: 'missing:design', sources: ['test:source'], field: 'sourceId', id: 'missing:design' },
  { sourceId: 'test:source', sources: ['missing:support'], field: 'supportingEvidence.0.sources', id: 'missing:support' },
])('synthetic: design context rejects an unknown source at $field', ({ sourceId, sources, field, id }) => {
  const input = syntheticCatalogue();
  Object.assign(input.records[0], { designContext: [{
    sourceId, sourceLinkLabel: 'Synthetic design source', locator: 'Section 1',
    depiction: 'Synthetic drawing', version: 'Synthetic proposal', caption: 'Synthetic design',
    limits: 'Synthetic extent unknown', eventDate: null, evidenceRecorded: '2026-12-02',
    supportingEvidence: [{ text: 'Synthetic supporting claim', sources }],
  }] });
  expect(validateCatalogue(input)).toMatchObject({ success: false, errors: [
    { path: `records.0.designContext.0.${field}`, message: `Unknown source: ${id}` },
  ] });
});

test.each([
  { evidence: [{ text: 'Synthetic', sources: ['missing:source'], locator: 'Section 1', checked: '2026-11-26' }], path: 'records.0.locationExplanation.evidence.0.sources' },
  { evidence: [{ text: 'Synthetic', sources: ['test:source'], checked: '2026-11-26' }], path: 'records.0.locationExplanation.evidence.0.locator' },
  { evidence: [{ text: 'Synthetic', sources: ['test:source'], locator: 'Section 1', checked: 'not a date' }], path: 'records.0.locationExplanation.evidence.0.checked' },
  { evidence: [{ text: 'Synthetic', sources: ['test:source'], locator: 'PDF p.0', pdfPage: 0, checked: '2026-11-26' }], path: 'records.0.locationExplanation.evidence.0.pdfPage' },
  { evidence: [{ text: 'Synthetic', sources: ['test:source'], locator: 'PDF p.2', checked: '2026-11-01', accessAttempt: { date: '2026-11', outcome: 'Synthetic refusal' } }], path: 'records.0.locationExplanation.evidence.0.accessAttempt.date' },
  { evidence: [{ text: 'Synthetic', sources: ['test:source'], locator: 'PDF p.2', checked: '2026-11-01', accessAttempt: { date: '2026-11-26' } }], path: 'records.0.locationExplanation.evidence.0.accessAttempt.outcome' },
  { evidence: [], path: 'records.0.locationExplanation.evidence' },
])('synthetic: incomplete location provenance is rejected at $path', ({ evidence, path }) => {
  const input = syntheticCatalogue();
  Object.assign(input.records[0], { locationExplanation: {
    meaning: 'Synthetic approximate location', evidence, method: 'Synthetic drawing', limits: 'Unknown synthetic extent',
  } });
  expect(validateCatalogue(input)).toMatchObject({ success: false, errors: expect.arrayContaining([
    expect.objectContaining({ path }),
  ]) });
});

const pavilionPath = syntheticDesignContext.image.path;
const pavilionBytes = readFileSync(new URL('./browser/fixtures/synthetic-pavilion.png', import.meta.url));
const checkedPavilion = {
  sha256: createHash('sha256').update(pavilionBytes).digest('hex'),
  src: `data:image/png;base64,${pavilionBytes.toString('base64')}`,
};
const changedBytes = Buffer.concat([pavilionBytes, Buffer.from([0])]);
const changedPavilion = {
  sha256: createHash('sha256').update(changedBytes).digest('hex'),
  src: `data:image/png;base64,${changedBytes.toString('base64')}`,
};
const checkedAssets = new Map([[pavilionPath, checkedPavilion]]);

test.each([
  { reason: 'missing packaged bytes', assets: new Map() },
  { reason: 'changed packaged bytes at the same path', assets: new Map([[pavilionPath, changedPavilion]]) },
  { reason: 'matching attestations for different bytes', image: {
    verifiedAsset: { ...syntheticDesignContext.image.verifiedAsset, sha256: '0'.repeat(64) },
    reuse: { ...syntheticDesignContext.image.reuse, assetSha256: '0'.repeat(64) },
  } },
  { reason: 'an unresolved candidate rights note', context: { imageRights: 'Embedding permission and image credit are unverified.' } },
  { reason: 'a substituted local asset', image: { path: '/tests/browser/fixtures/unchecked-pavilion.png' } },
  { reason: 'reuse evidence for different content', image: { reuse: { ...syntheticDesignContext.image.reuse, assetSha256: '0'.repeat(64) } } },
  { reason: 'missing credit', image: { credit: undefined } },
  { reason: 'missing opt-in', image: { reuse: { ...syntheticDesignContext.image.reuse, streetFluxDisplayPermitted: undefined } } },
  { reason: 'invalid reuse check date', image: { reuse: { ...syntheticDesignContext.image.reuse, checked: '2026-02-30' } } },
  { reason: 'unverified exact content', image: { verifiedAsset: undefined } },
  { reason: 'a different design version', image: { verifiedAsset: { ...syntheticDesignContext.image.verifiedAsset, version: 'Synthetic pavilion revision A' } } },
  { reason: 'a different depiction kind', image: { verifiedAsset: { ...syntheticDesignContext.image.verifiedAsset, depiction: 'Plan' } } },
  { reason: 'a remote image path', image: { path: '//example.org/synthetic-pavilion.png' } },
  { reason: 'an undated construction photograph', image: { verifiedAsset: { ...syntheticDesignContext.image.verifiedAsset, depiction: 'Construction photograph' } },
    context: { depiction: 'Construction photograph', eventDate: null } },
])('synthetic: $reason retains links-only source context', ({ image, context, assets = checkedAssets }) => {
  const input = syntheticCatalogue();
  Object.assign(input.records[0], { designContext: [{
    ...syntheticDesignContext,
    ...context,
    image: { ...syntheticDesignContext.image, ...image },
  }] });
  const result = validateCatalogue(input, assets);
  expect(result).toMatchObject({ success: true, catalogue: { records: [{ designContext: [{
    sourceLinkLabel: 'Synthetic proposal design report',
    caption: 'Synthetic example: the proposal shows a pavilion beside a path.',
    image: undefined,
  }] }] } });
});
