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

export interface DiscoveryDisplay {
  lastCheck: { finishedAt: string; state: 'processed' | 'unchanged' | 'failed' | 'no-agenda'; reason: string | null } | null;
  agendas: AgendaObservations[];
  pendingSince: string | null;
  fixture?: true;
}

export const observationName = (record: AgendaObservation) => `${record.reference} · ${record.site}`;

export const matchLabel = (record: AgendaObservation) => ({
  broad: 'Approximate existing reference',
  specific: 'Existing address reference',
  unmapped: 'No usable reference geography',
  possible: 'Possible reference matches',
})[record.match.state];
