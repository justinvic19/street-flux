import type { Catalogue } from '../catalogue';

export function formatDate(value: string | null): string {
  if (!value) return 'Unknown';
  if (value.length === 4) return value;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', year: 'numeric', month: 'long', ...(value.length === 10 ? { day: 'numeric' as const } : {}) })
    .format(new Date(`${value.length === 7 ? `${value}-01` : value}T12:00:00Z`));
}

/** Explicit viewing date affects wording, never rewrites source dates or reconstructs past knowledge. */
export function explore(catalogue: Catalogue, query: { locationId: string; selectedId: string | null; asOfDate: string }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(query.asOfDate) || Number.isNaN(Date.parse(query.asOfDate)) || new Date(query.asOfDate).toISOString().slice(0, 10) !== query.asOfDate) throw new Error('asOfDate must be a valid calendar date');
  const location = catalogue.locations.find(l => l.id === query.locationId) ?? null;
  const entries = catalogue.records.filter(r => r.locationId === location?.id).map(record => {
    const invitation = catalogue.participation.find(p => p.id === record.participationId);
    return {
    id: record.id, name: record.name, record,
    kindLabel: record.kind === 'initiative' ? 'Early initiative' : 'Documented proposal',
    deliveryLabel: record.delivery.state === 'work-reported' ? `Work reported · ${formatDate(record.delivery.eventDate)}` : 'Delivery unverified',
    deliveryEmphasis: record.delivery.state === 'work-reported',
    timingLabel: record.timing?.label ?? 'Timing unknown',
    // No seasonal day convention: only mark past once the entire stated year has passed.
    timingNotice: record.timing && Number(query.asOfDate.slice(0, 4)) > record.timing.year
      ? `${record.timing.kind === 'target' ? 'Past target' : 'Past scheduled timing'}; outcome unverified` : null,
    geometryLabel: record.geometry?.label ?? 'Geometry unavailable',
    participation: invitation ? { ...invitation,
      deadlineLabel: invitation.deadline && query.asOfDate > invitation.deadline
        ? 'Advertised deadline passed; extension not verified'
        : invitation.deadline ? `Advertised deadline: ${formatDate(invitation.deadline)}` : 'Advertised deadline unknown',
    } : null,
  }; });
  const selected = entries.find(e => e.id === query.selectedId) ?? null;
  return { entries, selected, mapEntries: entries.filter(e => e.record.geometry), location, sources: catalogue.sources, selectionUnavailable: Boolean(query.selectedId && !selected) };
}

export type Exploration = ReturnType<typeof explore>;
export type Entry = Exploration['entries'][number];
