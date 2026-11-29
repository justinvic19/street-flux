import type { Feature, LineString, Point, Polygon } from 'geojson';

export interface NodeProvenance {
  id: number;
  version: number | null;
  timestamp: string | null;
  coordinates: [number, number];
}

export interface ReferenceProperties {
  osmId: number;
  version: number | null;
  timestamp: string | null;
  name: string;
  nodeIds: number[];
  nodes: NodeProvenance[];
  role: string;
  crs: string;
  transformation: string;
  objectType?: string;
  tags?: Record<string, string>;
  correspondence?: string;
  candidateId?: string;
}

export interface AgendaObservation {
  id: string;
  applicationKey: string;
  authority: string;
  reference: string;
  originalHeading: string;
  applicationType: string | null;
  site: string;
  proposal: string | null;
  recommendation: string | null;
  sourceBlocks: { label: string; sourceWording: string }[];
  sourceDates: Record<string, string>;
  sourceAssertions: { section: string; field: string; value: string; reference: string }[];
  conflicts: string[];
  meetingDate: string;
  meetingReference?: string;
  publicationDate: string | null;
  retrievedAt: string;
  itemId: string;
  itemNumber: string;
  agendaUrl: string;
  itemUrl: string;
  sourceLinks: { label: string; url: string }[];
  reuseBasis: string;
  match: {
    state: 'broad' | 'specific' | 'unmapped' | 'possible';
    role: string;
    names: string[];
    rationale: string;
    limitations: string;
    features: Feature<LineString | Polygon | Point, ReferenceProperties>[];
    rejected: { osmId: number; objectType?: string; reason: string }[];
    candidates?: { id: string; name: string; role: string; rationale: string; featureIndexes: number[] }[];
    streetComponents?: number;
  };
}

export interface AgendaItemResult {
  itemId: string;
  itemNumber: string;
  heading: string | null;
  itemUrl: string;
  disposition: 'emitted' | 'excluded' | 'unsupported';
  reason: string;
  observationIds: string[];
}

export interface AgendaObservations {
  agendaUrl: string;
  meetingDate: string;
  retrievedAt: string;
  sourceHash: string;
  osm: { dataDate: string | null; url: string; attribution: string; licence: string; sha256: string };
  records: AgendaObservation[];
  items: AgendaItemResult[];
}

export interface AgendaSourceIdentity {
  url: string;
  meetingDate: string;
}

export interface DiscoveryDisplay {
  lastCheck: { finishedAt: string; state: 'processed' | 'unchanged' | 'failed' | 'no-agenda'; reason: string | null } | null;
  agendas: AgendaObservations[];
  incompleteChecks: { startedAt: string; agenda: AgendaSourceIdentity | null }[];
  unreadableReports: number;
  fixture?: true;
}

export interface AgendaObservationVersion {
  record: AgendaObservation;
  agenda: AgendaObservations;
}

export function exploreAgendaHistory(agendas: AgendaObservations[]) {
  const versions = new Map<string, AgendaObservationVersion[]>();
  for (const agenda of agendas) {
    for (const record of agenda.records) {
      const history = versions.get(record.id) ?? [];
      history.push({ record, agenda });
      versions.set(record.id, history);
    }
  }
  const observations = [...versions.values()].map(([latest]) => latest.record);
  const applications = new Map<string, AgendaObservation[]>();
  const sameDayItems = new Map<string, AgendaObservation[]>();
  for (const record of observations) {
    const related = applications.get(record.applicationKey) ?? [];
    related.push(record);
    applications.set(record.applicationKey, related);

    const dateAndItem = JSON.stringify([record.applicationKey, record.meetingDate, record.itemNumber || record.itemId]);
    const similar = sameDayItems.get(dateAndItem) ?? [];
    similar.push(record);
    sameDayItems.set(dateAndItem, similar);
  }
  const meetingLabels = new Map<string, string>();
  for (const similar of sameDayItems.values()) {
    if (similar.length < 2) continue;
    for (const record of similar) {
      if (record.meetingReference) meetingLabels.set(record.id, `Council meeting ${record.meetingReference}`);
    }
  }
  return { observations, versions, applications, meetingLabels };
}

export const observationName = (record: AgendaObservation) => `${record.reference} · ${record.site}`;

export const matchLabel = (record: AgendaObservation) => ({
  broad: 'Approximate existing reference',
  specific: 'Existing address reference',
  unmapped: 'No usable reference geography',
  possible: 'Possible reference matches',
})[record.match.state];
