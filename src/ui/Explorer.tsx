import { Component, lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { explore, formatDate } from '../exploration';
import type { Catalogue } from '../catalogue';
import type { Entry } from '../exploration';
import { agendaItemLabel, exploreAgendaHistory, matchLabel, observationName } from '../exploration/agenda-observations';
import type { AgendaObservation, DiscoveryDisplay } from '../exploration/agenda-observations';
import { AgendaCheck, ObservationDetail } from './AgendaEvidence';
import type { MapConfig } from './MapView';

const MapView = lazy(() => import('./MapView'));
const noAgendas: DiscoveryDisplay['agendas'] = [];

class MapFailure extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p role="status" className="map-fallback">Map unavailable. All changes, evidence and participation links are available in the list.</p> : this.props.children; }
}

export function Explorer({ catalogue, locationId, asOfDate, mapConfig, discovery, discoveryUnavailable }: { catalogue: Catalogue; locationId: string; asOfDate: string; mapConfig: MapConfig; discovery?: DiscoveryDisplay; discoveryUnavailable?: boolean }) {
  const model = useMemo(() => explore(catalogue, { locationId, selectedId: null, asOfDate }), [catalogue, locationId, asOfDate]);
  const [panel, setPanel] = useState<{ selection: { id: string } | null; view: 'list' | 'detail'; open: boolean }>({ selection: null, view: 'list', open: true });
  const selectedId = panel.selection?.id ?? null;
  const panelBox = useRef<HTMLDivElement>(null);
  const panelContent = useRef<HTMLDivElement>(null);
  const panelToggle = useRef<HTMLButtonElement>(null);
  const listBox = useRef<HTMLElement>(null);
  const detailBox = useRef<HTMLElement>(null);
  const focusPanel = useRef(false);
  const select = useCallback((id: string) => {
    focusPanel.current = true;
    setPanel({ selection: { id }, view: 'detail', open: true });
  }, []);
  const selectRelated = (id: string) => setPanel({ selection: { id }, view: 'detail', open: true });
  const showList = () => {
    focusPanel.current = true;
    setPanel(current => ({ ...current, view: 'list', open: true }));
  };
  useLayoutEffect(() => {
    if (!focusPanel.current) return;
    focusPanel.current = false;
    if (!panel.open) {
      panelToggle.current?.focus();
    } else if (panel.view === 'detail') {
      if (panelContent.current) panelContent.current.scrollTop = 0;
      detailBox.current?.focus();
    } else {
      const choice = listBox.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      (choice ?? listBox.current)?.focus();
    }
  }, [panel]);
  const selected = model.entries.find(e => e.id === selectedId);
  const agendas = discovery?.agendas ?? noAgendas;
  const history = useMemo(() => exploreAgendaHistory(agendas.flatMap(capture => capture.observations ? [capture.observations] : [])), [agendas]);
  const { observations, meetingLabels, itemLabels } = history;
  const fixtureLabel = discovery?.fixture ? 'Synthetic fixture observation' : undefined;
  const describeObservation = (record: AgendaObservation) => [
    observationName(record), formatDate(record.meetingDate), agendaItemLabel(record), meetingLabels.get(record.id), fixtureLabel,
  ].filter(Boolean).join(' · ');
  const selectedVersions = selectedId ? history.versions.get(selectedId) : undefined;
  const selectedObservation = selectedVersions?.[0].record;
  const relatedObservations = selectedObservation ? history.applications.get(selectedObservation.applicationKey) ?? [] : [];
  const selectedName = selected?.name ?? (selectedObservation && observationName(selectedObservation));
  const selectedDescription = selectedObservation ? describeObservation(selectedObservation) : selectedName;
  if (!model.location) return <main><h1>Location unavailable</h1><p>No catalogue is available for this location.</p></main>;
  return <>
    <a className="skip-link" href="#changes-panel" onClick={event => { event.preventDefault(); showList(); }}>Skip to changes</a>
    <header className="page-header">
      <div className="workspace-brand"><span className="brand">STREETFLUX</span><h1>{model.location.name} proposals</h1></div>
      <p className="coverage">{model.location.coverage}</p>
      <a href="#agenda-status">Agenda check status</a>
    </header>
    <main>
      <div className="workspace">
        <section aria-labelledby="map-title" className="map-section">
          <h2 id="map-title" className="visually-hidden">Where change is being considered</h2>
          <div className="map-frame"><MapFailure><Suspense fallback={<p>Loading map… The list is ready to use.</p>}><MapView entries={model.entries} observations={observations} meetingLabels={meetingLabels} itemLabels={itemLabels} fixtureLabel={fixtureLabel} selectedChange={panel.selection} panelOpen={panel.open} panelRef={panelBox} config={mapConfig} onSelect={select} /></Suspense></MapFailure></div>
          <p className="map-note" id="map-geometry" tabIndex={-1}>Building references locate related changes using existing outlines. Proposed works, application boundaries, demolition and impact areas require separate evidence. Corridor width is a screen symbol. Numbers match the list. Dark outline = selected.</p>
          <div className="legend"><span><i className="swatch building-reference-swatch" />Existing building reference</span><span><i className="swatch corridor-swatch" />Indicative corridor</span><span><i className="swatch" />Delivery unverified</span><span><i className="swatch strong" />Work reported (dated)</span>{observations.length > 0 && <span><i className="swatch reference-swatch" />Existing reference from an agenda match</span>}</div>
          <p className="map-note">{mapConfig.checked && <>Sparse existing-place reference, checked {formatDate(mapConfig.checked)}. </>}<a href={mapConfig.referenceDownload} download="reading-reference.geojson">Reference GeoJSON</a> · <a href={mapConfig.indicativeDownload} download="reading-indicative-geometry.geojson">Corridor and historical rectangles GeoJSON</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a></p>
        </section>
        <div className="changes-sheet" ref={panelBox} data-open={panel.open}>
          <div className="panel-actions">
            <button type="button" className="panel-toggle" ref={panelToggle} aria-controls="changes-panel" aria-expanded={panel.open} onClick={() => {
              focusPanel.current = true;
              setPanel(current => ({ ...current, open: !current.open }));
            }}>
              <span className="desktop-panel-label">{panel.open ? 'Close changes panel' : 'Open changes panel'}</span>
              <span className="mobile-panel-label">{panel.open ? 'Hide changes' : panel.view === 'list' ? 'Show list' : 'Show details'}</span>
            </button>
            {!panel.open && panel.view === 'detail' &&
              <button type="button" className="mobile-list-button" aria-controls="changes-panel" onClick={showList} onBlur={event => {
                if (!event.relatedTarget && !event.currentTarget.getClientRects().length) panelToggle.current?.focus();
              }}>Show list</button>}
          </div>
          <div id="changes-panel" className="changes-panel" hidden={!panel.open}>
            <div className="panel-content" ref={panelContent}>
            {panel.view === 'list' ? <section id="changes" aria-labelledby="changes-title" className="change-list" ref={listBox} tabIndex={-1}>
            <div className="section-heading"><h2 id="changes-title">Choose a change</h2><span>{model.entries.length} {observations.length ? 'curated places' : 'places'}</span></div>
            <ul>{model.entries.map((entry, i) => <li key={entry.id}>
              <button className={`change-card ${selectedId === entry.id ? 'is-selected' : ''}`} aria-label={entry.name} aria-pressed={selectedId === entry.id} aria-controls="changes-panel" onClick={() => select(entry.id)}>
                <span className="card-heading"><span className="place-number">{i + 1}</span><strong>{entry.name}</strong></span>
                <span className="kind">{entry.kindLabel}</span>
                <span className={`delivery ${entry.deliveryEmphasis ? 'reported' : ''}`}>{entry.deliveryLabel}</span>
                <span>{entry.timingLabel}</span>
                <span className="geometry-label">{entry.geometryLabel}{selectedId === entry.id ? ' · Selected' : ''}</span>
              </button>
            </li>)}{observations.map((record, i) => <li key={record.id}>
              <button className={`change-card ${selectedId === record.id ? 'is-selected' : ''}`} aria-label={describeObservation(record)} aria-pressed={selectedId === record.id} aria-controls="changes-panel" onClick={() => select(record.id)}>
                <span className="card-heading"><span className="place-number">{model.entries.length + i + 1}</span><strong>{observationName(record)}</strong></span>
                <span className="kind">{fixtureLabel ?? "Automatically discovered application observation"}</span>
                <span>Committee meeting {formatDate(record.meetingDate)}{meetingLabels.has(record.id) && ` · ${meetingLabels.get(record.id)}`}{itemLabels.has(record.id) && ` · ${itemLabels.get(record.id)}`}</span>
                <span className="geometry-label">{matchLabel(record)}{selectedId === record.id ? ' · Selected' : ''}</span>
              </button>
            </li>)}</ul>
            </section> : <section id="selected-change" aria-label="Selected change" className="selected-detail" ref={detailBox} tabIndex={-1}>
              <button type="button" className="panel-back" onClick={showList}>Back to all changes</button>
              {selected ? <Detail key={selected.id} entry={selected} sources={model.sources} /> : selectedVersions &&
                <ObservationDetail versions={selectedVersions} related={relatedObservations} meetingLabels={meetingLabels} onSelect={selectRelated} fixture={discovery?.fixture} />}
            </section>}
            </div>
          </div>
        </div>
      </div>
      <p className="visually-hidden" role="status">{model.entries.length + observations.length} changes. {selectedDescription ? `Selected: ${selectedDescription}.` : 'Select a place to explore its evidence.'}</p>
      <div id="agenda-status" tabIndex={-1}>
        {discovery && <AgendaCheck discovery={discovery} observationCount={observations.length} applicationCount={history.applications.size} />}
        {discoveryUnavailable && <p role="status">Saved committee observations are unavailable. Curated places remain available in the changes panel.</p>}
        {!discovery && !discoveryUnavailable && <p>Loading saved committee check status…</p>}
      </div>
    </main>
    <footer><strong>StreetFlux</strong><p>Independent, approximate representation. Not an official council service or a prediction of what will happen. Source claims retain their check dates; this page does not provide live status.</p><p>Viewing date: {formatDate(asOfDate)} · StreetFlux collects no comments.</p><a href="/THIRD_PARTY_NOTICES.txt">Software notices</a></footer>
  </>;
}

function Detail({ entry, sources }: { entry: Entry; sources: Catalogue['sources'] }) {
  const r = entry.record;
  const used = new Set<string>();
  function collect(value: unknown) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key === 'sources' && Array.isArray(child)) child.forEach(id => used.add(id));
      else collect(child);
    }
  }
  collect(r); collect(entry.participation);
  r.designContext?.forEach(context => used.add(context.sourceId));
  const cited = sources.filter(s => used.has(s.id));
  const citations = (ids: string[]) => <span className="citations">{ids.map(id => <a key={id} href={`#source-${id}`}>[{sources.find(s => s.id === id)?.title ?? id}]</a>)}</span>;
  const invitation = entry.participation;
  return <>
    <div className="detail-heading"><p className="eyebrow">The evidence behind this place</p><h2>{entry.name}</h2><p className="summary">{r.summary.text}</p>{citations(r.summary.sources)}</div>
    <div className="detail-columns"><div>
      <h3>What is known</h3>
      <div className="fact"><h4>Delivery</h4><strong>{entry.deliveryLabel}</strong><p>{r.delivery.text}</p>{citations(r.delivery.sources)}</div>
      <div className="fact"><h4>Timing</h4><strong>{entry.timingLabel}</strong>{entry.timingNotice && <p className="notice">{entry.timingNotice}</p>}<p>{r.timing?.text ?? 'No physical-change date is established in the checked material.'}</p>{r.timing && citations(r.timing.sources)}</div>
      <div className="fact"><h4>Permission</h4><p>{r.permission.text}</p>{citations(r.permission.sources)}</div>
      {r.applications.length > 0 && <p className="application-refs">{r.applications.map(a => `${a.authority}: ${a.reference}`).join(' · ')}</p>}
      <h3>What is uncertain</h3>
      <ul className="uncertainties">{r.uncertainty.map((claim, i) => <li key={i}>{claim.text}{citations(claim.sources)}</li>)}</ul>
      {r.designContext && <DesignContext entries={r.designContext} sources={sources} />}
      <LocationExplanation record={r} label={entry.geometryLabel} sources={sources} />
      <h3>History and earlier versions</h3>
      <ol className="history">{r.history.map(event => <li key={event.id} id={`history-${event.id}`}><time>{formatDate(event.date)}</time><strong>{event.relationship}</strong><p>{event.text}</p>{event.follows && <a className="history-link" href={`#history-${event.follows}`}>Related earlier event: {formatDate(r.history.find(e => e.id === event.follows)?.date ?? null)}</a>}{citations(event.sources)}</li>)}</ol>
    </div><aside className="participation" aria-labelledby="participation-title">
      <p className="eyebrow">Participation</p><h3 id="participation-title">{invitation?.title ?? 'Official participation'}</h3>
      {invitation && <><p><strong>{invitation.organiser}</strong> seeks:</p><p>{invitation.request}</p><p className="deadline">{invitation.deadlineLabel}</p>{invitation.deadline && !invitation.deadlineLabel.startsWith('Advertised deadline:') && <p>Originally advertised: {formatDate(invitation.deadline)}</p>}<p>Invitation checked: {formatDate(invitation.checked)}</p></>}
      <p>{r.participationContext}</p>
      {invitation && <><a className="primary-link" href={invitation.invitationUrl}>View council invitation</a><p>Form operation, questions, account requirements and submission availability remain unverified.</p>{invitation.responseUrl && <a href={invitation.responseUrl}>Council response platform — availability not checked</a>}{citations(invitation.sources)}</>}
      {r.documentRoute && <p><a href={r.documentRoute.url}>{r.documentRoute.label}</a></p>}
      <p className="participation-note">StreetFlux collects no comments. Absence of a verified route does not mean influence is impossible.</p>
    </aside></div>
    <section aria-labelledby="sources-title" className="evidence"><h3 id="sources-title">Sources and interpretation</h3><p>Source category: <strong>{r.category.original}</strong>. {r.category.interpretation} {citations(r.category.sources)}</p>
      <ul>{cited.map(s => <li id={`source-${s.id}`} key={s.id}><a href={s.url}>{s.title}</a><p>{s.publisher} · Published/updated: {formatDate(s.published)} · Checked: {formatDate(s.checked)}</p><p>{s.locator}</p><p className="reuse">{s.reuse}</p></li>)}</ul>
    </section>
  </>;
}

type DesignEntry = NonNullable<Catalogue['records'][number]['designContext']>[number];

function DesignContext({ entries, sources }: {
  entries: DesignEntry[];
  sources: Catalogue['sources'];
}) {
  return <section className="evidence" aria-labelledby="design-context-title">
    <h3 id="design-context-title">Design context</h3>
    <ul>{entries.map((context, index) => {
      const source = sources.find(s => s.id === context.sourceId)!; // Validated catalogue reference.
      const href = context.pdfPage ? `${source.url.split('#')[0]}#page=${context.pdfPage}` : source.url;
      const image = context.image;
      return <li key={index}>
        <a href={href}>{context.sourceLinkLabel}</a>
        <p>{context.locator}</p>
        <p><strong>{context.depiction}</strong> · {context.version}</p>
        {image ? <DesignImage key={image.path} image={image} caption={context.caption} /> : <p>{context.caption}</p>}
        <p>{context.limits}</p>
        <p>{source.publisher} · Published or updated: {formatDate(source.published)}</p>
        <p>Design or event date: {formatDate(context.eventDate)}</p>
        <p>Source record checked: {formatDate(source.checked)} · Design evidence recorded: {formatDate(context.evidenceRecorded)}</p>
        {context.accessAttempt && <p>Access attempt on {formatDate(context.accessAttempt.date)}. {context.accessAttempt.outcome}</p>}
        {context.imageRights && <p className="reuse">{context.imageRights}</p>}
        {context.supportingEvidence?.map((claim, i) => <div key={i}>
          <p>{claim.text}</p>
          {claim.sources.map(id => {
            const reference = sources.find(s => s.id === id)!; // Validated catalogue reference.
            return <p key={id}><a href={reference.url}>{reference.title}</a> · {reference.locator}</p>;
          })}
        </div>)}
      </li>;
    })}</ul>
  </section>;
}

function DesignImage({ image, caption }: { image: NonNullable<DesignEntry['image']>; caption: string }) {
  const [failed, setFailed] = useState(false);
  return <figure className="design-image">
    {failed ? <p>Image unavailable. {image.alt}</p> :
      <img src={image.path} alt={image.alt} onError={() => setFailed(true)} />}
    <figcaption>
      <p>{caption}</p>
      <p>Credit: {image.credit}</p>
      <p>{image.reuse.terms}</p>
      <p><a href={image.reuse.reference}>Image reuse evidence</a></p>
      <p>Image reuse checked: {formatDate(image.reuse.checked)}</p>
    </figcaption>
  </figure>;
}

function LocationExplanation({ record, label, sources }: { record: Catalogue['records'][number]; label: string; sources: Catalogue['sources'] }) {
  const explanation = record.locationExplanation;
  const geometry = record.geometry;
  const provenance = geometry && <>
    <p>{geometry.limits}</p><p>{geometry.transformation}</p>
    <p>Role: {geometry.role} · {geometry.inferred ? 'Inferred' : 'Source-provided'} · Geometry checked: {formatDate(geometry.checked)}</p>
    <p>Coordinate/reference source: {geometry.source}. Original CRS: {geometry.sourceCrs}; GeoJSON coordinates are longitude, latitude.</p>
  </>;
  return <section className="geometry-explanation" aria-label={explanation ? 'Why this shape?' : undefined}>
    {explanation ? <>
      <h3>Why this shape?</h3>
      <h4>What it means</h4><p>{explanation.meaning}</p>
      {!geometry && <p className="notice">Geometry unavailable. No usable shape is shown; the location evidence remains available below.</p>}
      <h4>Why here?</h4>
      {explanation.evidence.map((evidence, i) => <div key={i}>
        <p>{evidence.text}</p>
        {evidence.sources.map(id => {
          const source = sources.find(s => s.id === id)!; // Catalogue validation guarantees referenced sources exist.
          const href = evidence.pdfPage ? `${source.url.split('#')[0]}#page=${evidence.pdfPage}` : source.url;
          const linkLabel = evidence.sources.length === 1 ? evidence.sourceLinkLabel : undefined;
          return <p key={id}><a href={href}>{linkLabel ?? source.title}</a></p>;
        })}
        <p>{evidence.locator}</p>
        <p>Location evidence checked: {formatDate(evidence.checked)}</p>
        {evidence.accessAttempt && <p>Access attempt on {formatDate(evidence.accessAttempt.date)}. {evidence.accessAttempt.outcome}</p>}
      </div>)}
      <h4>Where the shape comes from</h4><p>{explanation.method}</p>
      <h4>What remains unknown</h4><p>{explanation.limits}</p>
      {geometry && <details><summary>Technical geometry provenance</summary>{provenance}</details>}
    </> : <><h4>{label}</h4>{provenance ?? <p>No usable geometry is available. The evidence remains accessible here.</p>}</>}
  </section>;
}
