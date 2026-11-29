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

export interface SavedAgendaCapture {
  agendaUrl: string;
  meetingDate: string;
  sourceHash: string;
  retrievedAt: string;
  attribution: string;
  reuseBasis: string;
  unsupported: boolean;
  reason: string | null;
  observations: AgendaObservations | null;
}

export interface AgendaSourceIdentity {
  url: string;
  meetingDate: string;
}

export type AgendaCheckState = 'processed' | 'unchanged' | 'partial' | 'failed';
export type DiscoveryCheckState = AgendaCheckState | 'no-agenda';

export interface DiscoveryScope {
  listingUrl: string;
  from: string;
  through: string;
  agendaLimit: number;
  retryLimit: number;
  timeoutMs: number;
  maxHtmlBytes: number;
}

export interface MeetingCheck extends AgendaSourceIdentity {
  state: AgendaCheckState;
  reason: string | null;
  excludedItems: number;
  unsupportedItems: number;
}

export interface DiscoveryDisplay {
  lastCheck: {
    finishedAt: string;
    state: DiscoveryCheckState;
    reason: string | null;
    scope: DiscoveryScope;
    meetings: MeetingCheck[];
    excludedMeetings?: number;
    skipped: (AgendaSourceIdentity & { reason: string })[];
    requests: number;
    retries: number;
  } | null;
  lastAttemptAt: string | null;
  lastSuccess: { finishedAt: string; scope: DiscoveryScope } | null;
  activity: { checking: boolean; schedule: { nextCheckAt?: string } | null };
  overdue: boolean;
  agendas: SavedAgendaCapture[];
  incompleteChecks: { startedAt: string; agenda: AgendaSourceIdentity | null }[];
  interruptedHistory: { startedAt: string; agenda: AgendaSourceIdentity | null; unprocessedHash: string | null }[];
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
  const sameDayObservations = new Map<string, AgendaObservation[]>();
  for (const record of observations) {
    const related = applications.get(record.applicationKey) ?? [];
    related.push(record);
    applications.set(record.applicationKey, related);

    const applicationAndDate = JSON.stringify([record.applicationKey, record.meetingDate]);
    const similar = sameDayObservations.get(applicationAndDate) ?? [];
    similar.push(record);
    sameDayObservations.set(applicationAndDate, similar);
  }
  const meetingLabels = new Map<string, string>();
  const itemLabels = new Map<string, string>();
  for (const similar of sameDayObservations.values()) {
    const multipleMeetings = new Set(similar.map(record => record.meetingReference)).size > 1;
    for (const record of similar) {
      if (multipleMeetings && record.meetingReference) meetingLabels.set(record.id, `Council meeting ${record.meetingReference}`);
      const repeatedSite = similar.some(other => other.itemId !== record.itemId && other.site === record.site &&
        (other.meetingReference ?? other.agendaUrl) === (record.meetingReference ?? record.agendaUrl));
      if (repeatedSite) itemLabels.set(record.id, agendaItemLabel(record));
    }
  }
  return { observations, versions, applications, meetingLabels, itemLabels };
}

export const agendaItemLabel = (record: AgendaObservation) => `Agenda item ${record.itemNumber || record.itemId}`;

export const observationName = (record: AgendaObservation) => `${record.reference} · ${record.site}`;

export const matchLabel = (record: AgendaObservation) => ({
  broad: 'Approximate existing reference',
  specific: 'Existing address reference',
  unmapped: 'No usable reference geography',
  possible: 'Possible reference matches',
})[record.match.state];
