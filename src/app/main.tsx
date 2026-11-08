import { createRoot } from 'react-dom/client';
import { Explorer } from '../ui/Explorer';
import { readingValidation, readingMap } from './reading';
import '../ui/styles.css';

const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
createRoot(document.getElementById('root')!).render(readingValidation.success
  ? <Explorer catalogue={readingValidation.catalogue} locationId="reading" asOfDate={date} mapConfig={readingMap} />
  : <main><h1>Catalogue unavailable</h1><p>The local evidence catalogue did not pass validation. No invalid locations have been plotted.</p></main>);
