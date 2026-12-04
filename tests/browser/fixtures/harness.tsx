// Test-only entrypoint. Not included in the production build.
import { createRoot } from 'react-dom/client';
import { Explorer } from '../../../src/ui/Explorer';
import { readingInput, readingMap } from '../../../src/app/reading';
import { validateCatalogue } from '../../../src/catalogue';
import { syntheticCatalogue } from '../../fixtures/synthetic';
import '../../../src/ui/styles.css';
import { syntheticDesignContext } from '../../fixtures/design-image';

const parameters = new URLSearchParams(window.location.search);
const fixture = parameters.get('case');
const designImage = fixture === 'design-image';
const missingGeometry = fixture === 'missing-geometry';
const input = missingGeometry || designImage ? syntheticCatalogue() : structuredClone(readingInput);
if (designImage) {
  const context = {
    ...structuredClone(syntheticDesignContext),
    imageRights: parameters.get('permission') === 'conflicting'
      ? 'Embedding permission and image credit are unverified.'
      : undefined,
  };
  if (parameters.get('asset') === 'substituted') context.image.path = '/tests/browser/fixtures/unchecked-pavilion.png';
  if (parameters.get('permission') === 'unverified') context.image.reuse.streetFluxDisplayPermitted = false;
  Object.assign(input.records[0], {
    geometry: parameters.get('geometry') === 'missing' ? null : structuredClone(readingInput.records[1].geometry),
    designContext: [context],
  });
}
if (missingGeometry) {
  Object.assign(input.records[0], {
    locationExplanation: {
      meaning: 'Synthetic location evidence retained after removing the shape.',
      evidence: [{ text: 'Synthetic location claim only.', sources: ['test:source'], locator: 'PDF p.2, section 1', pdfPage: 2, checked: '2026-11-26' }],
      method: 'Synthetic editorial drawing; geometry removed.', limits: 'Synthetic extent unsupported; no shape is shown.',
    },
    designContext: [{
      sourceId: 'test:source', sourceLinkLabel: 'Synthetic proposal design report', locator: 'Test section',
      depiction: 'Proposal visualisation', version: 'Synthetic proposal version',
      caption: 'Synthetic proposal design context.', limits: 'Synthetic example only.',
      eventDate: null, evidenceRecorded: '2026-12-02',
    }],
  });
} else if (!designImage) {
  input.records = input.records.slice(1);
  input.records[0].name = 'Synthetic overlap A'; input.records[1].name = 'Synthetic overlap B';
  input.records[1].geometry = structuredClone(input.records[0].geometry);
}
const valid = validateCatalogue(input);
if (!valid.success) throw new Error(JSON.stringify(valid.errors));
createRoot(document.getElementById('root')!).render(<Explorer catalogue={valid.catalogue} locationId={missingGeometry || designImage ? 'elsewhere' : 'reading'} asOfDate="2026-11-01" mapConfig={readingMap} />);
