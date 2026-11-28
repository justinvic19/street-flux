import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { Explorer } from '../ui/Explorer';
import { readingValidation, readingMap } from './reading';
import type { DiscoveryDisplay } from '../exploration/agenda-observations';
import '../ui/styles.css';

const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
function ReadingApp() {
  const [discovery, setDiscovery] = useState<DiscoveryDisplay>();
  const [discoveryUnavailable, setDiscoveryUnavailable] = useState(false);
  useEffect(() => {
    void window.fetch('/_streetflux/reading-discovery').then(async response => {
      if (!response.ok) throw new Error('Saved discovery unavailable');
      setDiscovery(await response.json() as DiscoveryDisplay);
    }).catch(() => setDiscoveryUnavailable(true));
  }, []);
  return readingValidation.success
    ? <Explorer catalogue={readingValidation.catalogue} locationId="reading" asOfDate={date} mapConfig={readingMap} discovery={discovery} discoveryUnavailable={discoveryUnavailable} />
    : <main><h1>Catalogue unavailable</h1><p>The local evidence catalogue did not pass validation. No invalid locations have been plotted.</p></main>;
}
createRoot(document.getElementById('root')!).render(<ReadingApp />);
