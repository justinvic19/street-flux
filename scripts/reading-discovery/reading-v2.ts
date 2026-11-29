import { z } from 'zod';
import type { AgendaItemResult, AgendaObservation } from '../../src/exploration/agenda-observations.ts';

export const listingUrl = 'https://democracy.reading.gov.uk/ieListMeetings.aspx?CommitteeId=143';
export const parserVersion = 'reading-modern-gov-v2';

export function meetingReference(agendaUrl: string) {
  return new URL(agendaUrl).searchParams.get('MId') ?? undefined;
}

export function meetingIdentity(agendaUrl: string) {
  return meetingReference(agendaUrl) ?? agendaUrl;
}

export function readingObservationId(applicationKey: string, agendaUrl: string, itemId: string) {
  return `${applicationKey}:${meetingIdentity(agendaUrl)}:${itemId}`;
}

const entities: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', pound: '£',
};
function entitiesDecoded(value: string) {
  return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (!code.startsWith('#')) return entities[code] ?? whole;
    const hex = code[1].toLowerCase() === 'x';
    const point = parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
    return point <= 0x10ffff ? String.fromCodePoint(point) : whole;
  });
}
function text(html: string) {
  return entitiesDecoded(html.replace(/<span\b[^>]*class="mgFileSize"[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<\/(?:p|tr|div)>|<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ').trim();
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function listedAgendas(html: string, listingUrl: string, from: string, through: string) {
  const rows = [...html.matchAll(/<li\b[^>]*>\s*<a\b[^>]*class="mgMeetingTableLnk"\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]*?)<\/li>/gi)];
  if (!rows.length || rows.length !== [...html.matchAll(/<a\b[^>]*class="mgMeetingTableLnk"/gi)].length) {
    throw new Error('Committee listing format or access is unrecognised');
  }
  const agendas = rows.flatMap(([, href, label, availability]) => {
    if (!/^\s*-\s*Agenda(?:,|$)/i.test(text(availability)) || /\bcancelled\b/i.test(text(label) + ' ' + text(availability))) return [];
    const date = text(label).match(/^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})\b/);
    if (!date) throw new Error('An advertised agenda has an unrecognised meeting date');
    const meetingDate = `${date[3]}-${String(months.indexOf(date[2]) + 1).padStart(2, '0')}-${date[1].padStart(2, '0')}`;
    if (!z.iso.date().safeParse(meetingDate).success) throw new Error('An advertised agenda has an invalid meeting date');
    if (meetingDate < from || meetingDate > through) return [];
    const url = new URL(entitiesDecoded(href), listingUrl);
    if (url.origin !== new URL(listingUrl).origin || url.pathname !== '/ieListDocuments.aspx' || url.username || url.password ||
        url.searchParams.get('CId') !== '143' || !/^\d+$/.test(url.searchParams.get('MId') ?? '') || url.hash ||
        !/^\?CId=143&MId=\d+(?:&Ver=\d+)?$/.test(url.search)) {
      throw new Error('An in-scope agenda link does not have the supported committee URL');
    }
    return [{ meetingDate, url: url.href }];
  });
  agendas.sort((a, b) => b.meetingDate.localeCompare(a.meetingDate) || a.url.localeCompare(b.url));
  const unique = new Map<string, (typeof agendas)[number]>();
  for (const agenda of agendas) {
    const identity = meetingIdentity(agenda.url);
    const prior = unique.get(identity);
    if (prior && (prior.url !== agenda.url || prior.meetingDate !== agenda.meetingDate)) {
      throw new Error('The listing gives conflicting agenda links or dates for one meeting');
    }
    unique.set(identity, agenda);
  }
  return { agendas: [...unique.values()], excluded: rows.length - agendas.length };
}

const currentReference = 'PL/\\d{2}/\\d{4}';
const sharedHeading = new RegExp(`^((?:${currentReference}\\s*&\\s*)*${currentReference})\\s*\\(([^)]+)\\)\\s*-\\s*(.+)$`);
const typedHeading = new RegExp(`^(${currentReference})\\s*\\(([^)]+)\\)\\s*-\\s*(.+)$`);
const noTypeHeading = new RegExp(`^(${currentReference})\\s*-\\s*(.+)$`);
const nonApplication = /^(?:Minutes|Potential Site Visits for Committee Items|Site Visits?|Planning Appeals|Declarations of Interest|Deferred Payment Mechanisms|.*Performance Monitoring.*)$/i;

function headingApplications(heading: string) {
  const refs = [...heading.matchAll(new RegExp(currentReference, 'g'))];
  const shared = heading.match(sharedHeading);
  if (shared && !new RegExp(currentReference).test(shared[3])) {
    return refs.map(ref => ({ reference: ref[0], type: shared[2], site: shared[3] }));
  }
  if (refs[0]?.index !== 0) return [];
  return refs.map((ref, index) => {
    const next = refs[index + 1];
    const slice = heading.slice(ref.index, next?.index).trim();
    if (next && !slice.endsWith('&')) return null;
    const part = slice.replace(/\s*&$/, '').trim();
    const typed = part.match(typedHeading);
    if (typed) return { reference: typed[1], type: typed[2], site: typed[3] };
    const untyped = part.match(noTypeHeading);
    return untyped ? { reference: untyped[1], type: null, site: untyped[2] } : null;
  });
}

export function readAgenda(html: string, input: { url: string; meetingDate: string; retrievedAt: string; reuseBasis: string }) {
  const sourceDates = Object.fromEntries([...html.matchAll(/<meta\b[^>]*name="(DC\.date[^" ]*)"[^>]*content="([^"]+)"/gi)]
    .map(match => [match[1].toLowerCase(), match[2]]));
  const issued = z.iso.date().safeParse(sourceDates['dc.date.issued']);
  const publicationDate = issued.success ? issued.data : null;
  const anchors = [...html.matchAll(/<td\s+class="mgItemNumberCell"[^>]*>(?:(?!<\/td>)[\s\S])*?<a\s+name="(AI\d+)"[^>]*><\/a>([\s\S]*?)<\/td>/gi)];
  const rows = [...html.matchAll(/<td\b[^>]*class="mgItemNumberCell"/gi)];
  if (!anchors.length || anchors.length !== rows.length || new Set(anchors.map(anchor => anchor[1])).size !== anchors.length) {
    throw new Error('Agenda item format or access is unrecognised');
  }
  const records: AgendaObservation[] = [];
  const items: AgendaItemResult[] = [];
  for (const [index, anchor] of anchors.entries()) {
    const row = html.slice(anchor.index + anchor[0].length, anchors[index + 1]?.index ?? html.length);
    const linked = row.match(/<a\b[^>]*class="mgAiTitleLnk"[^>]*>([\s\S]*?)<\/a>/i);
    const plain = row.match(/<p\b[^>]*class="mgAiTitleTxt"[^>]*>([\s\S]*?)<\/p>/i);
    const heading = linked ? text(linked[1]) : plain ? text(plain[1]) : null;
    const itemId = anchor[1];
    const itemNumber = text(anchor[2]);
    const itemUrl = `${input.url}#${itemId}`;
    const item: AgendaItemResult = { itemId, itemNumber, heading, itemUrl, disposition: 'unsupported', reason: '', observationIds: [] };
    items.push(item);
    if (!heading) {
      item.reason = 'Missing readable heading; needs review';
      continue;
    }
    if (!new RegExp(currentReference).test(heading) && nonApplication.test(heading)) {
      item.disposition = 'excluded';
      item.reason = 'Non-application committee business';
      continue;
    }
    // References elsewhere in the agenda, including minutes, cannot create observations.
    const parts = headingApplications(heading);
    if (!parts.length || parts.some(part => !part) || new Set(parts.map(part => part?.reference)).size !== parts.length) {
      item.reason = 'Unsupported application heading; needs review';
      continue;
    }
    const [agenda, minutes = ''] = row.split(/<p\b[^>]*class="mgSubItemTitleTxt"[^>]*>\s*Minutes:/i);
    const blocks = [...agenda.matchAll(/<tr\b[^>]*>\s*<td\b[^>]*>([\s\S]*?)<\/td>\s*<td\b[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi)]
      .map(match => ({ label: text(match[1]), sourceWording: text(match[2]) }))
      .filter(block => /^(Proposal|Recommendation(?:\(s\))?):/.test(block.label) && block.sourceWording);
    const proposal = blocks.filter(block => block.label.startsWith('Proposal')).map(block => block.sourceWording);
    const recommendation = blocks.filter(block => block.label.startsWith('Recommendation')).map(block => block.sourceWording);
    const sourceLinks = [...row.matchAll(/<a\b[^>]*href="((?:documents\/|mgAi\.aspx\?|mgIssueHistoryHome\.aspx\?|ieDecisionDetails\.aspx\?|mgListDeclarationsOfInterest\.aspx\?)[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
      .map(match => ({ label: text(match[2]), url: new URL(entitiesDecoded(match[1]), input.url).href }));
    for (const part of parts) {
      if (!part) continue;
      const { reference, type, site } = part;
      const sourceAssertions = [...text(minutes).matchAll(/(PL\/\d{2}\/\d{4})\s*\(([^)]+)\)/g)]
        .filter(match => match[1] === reference)
        .map(match => ({ section: 'embedded minutes', field: 'application type', value: match[2], reference }));
      const conflicts = sourceAssertions.filter(assertion => type && assertion.value !== type)
        .map(assertion => `Heading type ${type} differs from embedded-minutes type ${assertion.value}.`);
      const proposalBlock = blocks.findIndex(block => block.label.startsWith('Proposal') && block.sourceWording.startsWith(reference));
      const pairedRecommendation = proposalBlock >= 0 && blocks[proposalBlock + 1]?.label.startsWith('Recommendation') ? blocks[proposalBlock + 1].sourceWording : null;
      const applicationKey = `reading.gov.uk:${reference}`;
      const record: AgendaObservation = {
        id: readingObservationId(applicationKey, input.url, itemId), applicationKey, authority: 'Reading Borough Council',
        originalHeading: heading, reference, applicationType: type, site,
        proposal: (proposal.find(value => value.startsWith(reference)) ?? proposal.join('\n\n')) || null,
        recommendation: (pairedRecommendation ?? recommendation.find(value => value.startsWith(reference)) ?? recommendation.join('\n\n')) || null,
        sourceBlocks: blocks, sourceAssertions, sourceLinks, conflicts, meetingDate: input.meetingDate,
        meetingReference: meetingReference(input.url), publicationDate, sourceDates,
        retrievedAt: input.retrievedAt, itemId, itemNumber, agendaUrl: input.url, itemUrl, reuseBasis: input.reuseBasis,
        match: { state: 'unmapped', role: 'no usable reference geography', names: [], rationale: 'Location matching did not complete.',
          limitations: 'Extent of proposed works is unknown.', features: [], rejected: [] },
      };
      records.push(record);
      item.observationIds.push(record.id);
    }
    item.disposition = 'emitted';
    item.reason = 'Current application heading; source wording retained';
  }
  return { records, items };
}
