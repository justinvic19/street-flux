import { z } from 'zod';
import { kinks } from '@turf/kinks';

const text = z.string().trim().min(1);
const day = z.iso.date();
const date = z.union([day, z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), z.string().regex(/^\d{4}$/)]);
const url = z.url({ protocol: /^https?$/ });
const sources = z.array(text).min(1);
const claim = z.object({ text, sources });
const accessAttempt = z.object({ date: day, outcome: text });
const imageDepiction = z.enum(['Proposal visualisation', 'Proposal drawings', 'Plan', 'Construction photograph']);
const localImagePath = z.string().regex(/^(?:\/[\w-]+)*\/[\w-]+(?:\.[\w-]+)*\.(?:png|jpe?g|webp|avif)$/);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);
const designImage = z.object({
  path: localImagePath,
  alt: text,
  credit: text,
  verifiedAsset: z.object({
    path: localImagePath,
    sha256,
    depiction: imageDepiction,
    version: text,
  }),
  reuse: z.object({
    streetFluxDisplayPermitted: z.literal(true),
    assetSha256: sha256,
    reference: url,
    terms: text,
    checked: day,
  }),
});

const designContext = z.object({
  sourceId: text, sourceLinkLabel: text, locator: text, pdfPage: z.number().int().positive().optional(),
  depiction: text, version: text, caption: text, limits: text, eventDate: date.nullable(),
  evidenceRecorded: day, accessAttempt: accessAttempt.optional(),
  // Malformed rights notes still record unresolved permission without hiding the source.
  imageRights: text.optional().catch('Embedding permission and image credit are unverified.'),
  supportingEvidence: z.array(claim).min(1).optional(),
  // Invalid image metadata cannot take the underlying source context offline.
  image: designImage.optional().catch(undefined),
});

export const coordinateSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const rawShapeSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('LineString'), coordinates: z.array(coordinateSchema).min(2) }),
  z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(coordinateSchema).min(4)).length(1) }),
]);
export const shapeSchema = rawShapeSchema.superRefine((shape, ctx) => {
  const points = shape.type === 'Polygon' ? shape.coordinates[0] : shape.coordinates;
  if (!points?.length) return; // The base schema already reports missing or empty coordinates.
  const distinct = new Set(points.map(p => p.join(',')));
  if (distinct.size < (shape.type === 'Polygon' ? 3 : 2)) ctx.addIssue({ code: 'custom', message: 'Degenerate geometry' });
  if (shape.type === 'Polygon') {
    if (points[0].join(',') !== points.at(-1)!.join(',')) ctx.addIssue({ code: 'custom', message: 'Polygon ring must close' });
    const area = points.slice(1).reduce((sum, p, i) => sum + points[i][0] * p[1] - p[0] * points[i][1], 0);
    if (Math.abs(area) < 1e-12 || kinks(shape).features.length) ctx.addIssue({ code: 'custom', message: 'Polygon must have nonzero area and no self-intersection' });
  }
});
const geometry = z.object({
  shape: rawShapeSchema, role: z.enum(['approximate location', 'site boundary', 'building footprint', 'existing place reference', 'impact area']),
  inferred: z.boolean(), label: text, source: text, sourceCrs: z.literal('WGS84 geographic degrees'),
  transformation: text, checked: day, limits: text,
});
const schema = z.object({
  version: z.literal(1),
  locations: z.array(z.object({ id: text, name: text, coverage: text, timeZone: text })).min(1),
  sources: z.array(z.object({ id: text, title: text, publisher: text, url, locator: text, published: date.nullable(), checked: day, reuse: text })).min(1),
  participation: z.array(z.object({ id: text, title: text, organiser: text, request: text, deadline: day.nullable(), checked: day, invitationUrl: url, responseUrl: url.nullable(), availability: z.literal('unverified'), sources })),
  records: z.array(z.object({
    id: text, siteId: text, locationId: text, name: text, kind: z.enum(['initiative', 'proposal']),
    applications: z.array(z.object({ authority: text, reference: text })),
    summary: claim, permission: claim.extend({ eventDate: day.nullable() }),
    delivery: claim.extend({ state: z.enum(['unverified', 'work-reported']), eventDate: day.nullable() }),
    timing: claim.extend({ label: text, kind: z.enum(['target', 'scheduled']), year: z.number().int().min(1).max(9999) }).nullable(),
    category: z.object({ original: text, interpretation: text, sources }), uncertainty: z.array(claim).min(1),
    history: z.array(claim.extend({ id: text, date: date.nullable(), follows: text.nullable(), relationship: text })).min(1),
    participationId: text.nullable(), participationContext: text,
    documentRoute: z.object({ url, label: text, sources }).optional(), geometry: geometry.nullable(),
    locationExplanation: z.object({
      meaning: text,
      evidence: z.array(claim.extend({
        locator: text, pdfPage: z.number().int().positive().optional(), sourceLinkLabel: text.optional(), checked: day,
        accessAttempt: accessAttempt.optional(),
      })).min(1),
      method: text, limits: text,
    }).optional(),
    designContext: z.array(designContext).min(1).optional(),
  })),
});

type ParsedCatalogue = z.infer<typeof schema>;
type ParsedRecord = ParsedCatalogue['records'][number];
type DesignContext = NonNullable<ParsedRecord['designContext']>[number];

export type CheckedDesignImage = Readonly<{ sha256: string; src: string }>;

function bindDesignImage({ image, ...context }: DesignContext, checkedImages: ReadonlyMap<string, CheckedDesignImage>) {
  const checked = image && checkedImages.get(image.path);
  const eligible = image && checked && context.imageRights === undefined &&
    image.path === image.verifiedAsset.path &&
    checked.sha256 === image.verifiedAsset.sha256 &&
    checked.sha256 === image.reuse.assetSha256 &&
    image.verifiedAsset.depiction === context.depiction &&
    image.verifiedAsset.version === context.version &&
    (context.depiction !== 'Construction photograph' || context.eventDate !== null);
  return { ...context, image: eligible ? { ...image, src: checked.src } : undefined };
}

export type Record = Omit<ParsedRecord, 'designContext'> & { designContext?: ReturnType<typeof bindDesignImage>[] };
export type Catalogue = Omit<ParsedCatalogue, 'records'> & { records: Record[] };
export type Shape = z.infer<typeof shapeSchema>;
export type Issue = { path: string; message: string };
export type Validation = { success: true; catalogue: Catalogue; warnings: Issue[] } | { success: false; errors: Issue[] };

/**
 * Checks publishable structure and binds images to packaged bytes.
 * checkedImages comes from the application boundary, independently of catalogue metadata.
 */
export function validateCatalogue(
  input: unknown,
  checkedImages: ReadonlyMap<string, CheckedDesignImage> = new Map(),
): Validation {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { success: false, errors: parsed.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })) };
  const catalogue: Catalogue = {
    ...parsed.data,
    records: parsed.data.records.map(record => ({
      ...record,
      designContext: record.designContext?.map(context => bindDesignImage(context, checkedImages)),
    })),
  };
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  function unique(items: { id: string }[], path: string) {
    const seen = new Set<string>();
    items.forEach((item, i) => {
      if (seen.has(item.id)) errors.push({ path: `${path}.${i}.id`, message: `Duplicate ID: ${item.id}` });
      seen.add(item.id);
    });
  }
  for (const key of ['locations', 'sources', 'participation', 'records'] as const) unique(catalogue[key], key);
  const sourceIds = new Set(catalogue.sources.map(s => s.id));
  function checkReferences(value: unknown, path: string) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key === 'sources' && Array.isArray(child)) {
        for (const id of child) if (!sourceIds.has(id)) errors.push({ path: `${path}.sources`, message: `Unknown source: ${id}` });
      } else checkReferences(child, `${path}.${key}`);
    }
  }
  catalogue.records.forEach((record, index) => {
    const path = `records.${index}`;
    if (!catalogue.locations.some(l => l.id === record.locationId)) errors.push({ path: `${path}.locationId`, message: 'Unknown location' });
    if (record.participationId && !catalogue.participation.some(p => p.id === record.participationId)) errors.push({ path: `${path}.participationId`, message: 'Unknown participation opportunity' });
    if (record.delivery.state === 'work-reported' && !record.delivery.eventDate) errors.push({ path: `${path}.delivery.eventDate`, message: 'Work report needs a date' });
    if (!record.geometry) warnings.push({ path: `${path}.geometry`, message: 'Geometry unavailable; retain list entry' });
    else {
      const shape = shapeSchema.safeParse(record.geometry.shape);
      if (!shape.success) for (const issue of shape.error.issues) errors.push({ path: `${path}.geometry.shape`, message: issue.message });
    }
    unique(record.history, `${path}.history`);
    checkReferences(record, `records.${index}`);
    record.designContext?.forEach((context, i) => {
      if (!sourceIds.has(context.sourceId)) errors.push({ path: `${path}.designContext.${i}.sourceId`, message: `Unknown source: ${context.sourceId}` });
    });
    const historyIds = new Set(record.history.map(event => event.id));
    record.history.forEach((event, j) => {
      if (event.follows && !historyIds.has(event.follows)) errors.push({ path: `records.${index}.history.${j}.follows`, message: `Unknown history event: ${event.follows}` });
      const seen = new Set([event.id]);
      let cursor = event.follows;
      while (cursor && historyIds.has(cursor)) {
        if (seen.has(cursor)) { errors.push({ path: `${path}.history.${j}.follows`, message: 'History relationships must not cycle' }); break; }
        seen.add(cursor);
        cursor = record.history.find(e => e.id === cursor)!.follows;
      }
    });
  });
  catalogue.participation.forEach((item, i) => checkReferences(item, `participation.${i}`));
  return errors.length ? { success: false, errors } : { success: true, catalogue, warnings };
}
