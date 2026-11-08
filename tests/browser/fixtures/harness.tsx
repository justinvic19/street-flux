// Test-only entrypoint. Not included in the production build.
import { createRoot } from 'react-dom/client';
import { Explorer } from '../../../src/ui/Explorer';
import { readingInput, readingMap } from '../../../src/app/reading';
import { validateCatalogue } from '../../../src/catalogue';
import '../../../src/ui/styles.css';

const input = structuredClone(readingInput);
input.records = input.records.slice(1);
input.records[0].name = 'Synthetic overlap A'; input.records[1].name = 'Synthetic overlap B';
input.records[1].geometry = structuredClone(input.records[0].geometry);
const valid = validateCatalogue(input);
if (!valid.success) throw new Error(JSON.stringify(valid.errors));
createRoot(document.getElementById('root')!).render(<Explorer catalogue={valid.catalogue} locationId="reading" asOfDate="2026-11-01" mapConfig={readingMap} />);
