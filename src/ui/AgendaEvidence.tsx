import { formatDate } from '../exploration';
import { matchLabel, observationName } from '../exploration/agenda-observations';
import type { AgendaObservation, AgendaObservations, DiscoveryDisplay } from '../exploration/agenda-observations';

const retrieval = (value: string) => `${formatDate(value.slice(0, 10))}, ${value.slice(11, 19)} UTC`;

export function AgendaCheck({ discovery, observations }: { discovery: DiscoveryDisplay; observations: AgendaObservation[] }) {
  const { lastCheck, agendas, pendingSince, fixture } = discovery;
  const latestAgenda = agendas[0];
  const unique = new Set(observations.map(record => record.applicationKey)).size;
  return <section className="agenda-check" aria-labelledby="agenda-check-title">
    <h2 id="agenda-check-title">Reading committee agenda discovery</h2>
    <p>One advertised Planning Applications Committee agenda per check, from meeting dates in the preceding 90 days including the check date. Coverage is limited to saved checks. An unmarked place may still have a proposal.</p>
    {fixture && <p><strong>Synthetic fixtures.</strong> This is a test of discovery behaviour using fictional applications.</p>}
    {lastCheck ? <>
      <p>Last checked <time dateTime={lastCheck.finishedAt}>{retrieval(lastCheck.finishedAt)}</time>. {lastCheck.state === 'failed' ? 'Check failed. ' : ''}{lastCheck.reason}</p>
      {(lastCheck.state === 'failed' || lastCheck.state === 'no-agenda') && latestAgenda && <p>Showing observations from an earlier successful check.</p>}
    </> : <p>No saved committee check yet.</p>}
    {pendingSince && <p>{lastCheck ? 'A newer check' : 'A check'} has no saved result yet. Started <time dateTime={pendingSince}>{retrieval(pendingSince)}</time>.</p>}
    {latestAgenda && <>
      <p><strong>{observations.length} application {observations.length === 1 ? 'observation' : 'observations'}</strong> · {unique} unique referenced {unique === 1 ? 'application' : 'applications'} · Last processed meeting {formatDate(latestAgenda.meetingDate)} · <a href={latestAgenda.agendaUrl}>Council agenda</a></p>
      <p>Frozen reference data date: {formatDate(latestAgenda.osm.dataDate?.slice(0, 10) ?? null)}. {latestAgenda.osm.attribution}. <a href={latestAgenda.osm.licence}>ODbL 1.0</a>.</p>
      <details><summary>Agenda item accounting</summary>
        <ul>{latestAgenda.items.map(item => <li key={item.itemId}><a href={item.itemUrl}>Agenda item {item.itemNumber || item.itemId}</a> · {item.heading ?? 'Unknown heading'}<p><strong>{item.disposition}</strong> · {item.reason}</p></li>)}</ul>
      </details>
    </>}
  </section>;
}

export function ObservationDetail({ versions, related, onSelect, fixture }: {
  versions: { record: AgendaObservation; agenda: AgendaObservations }[];
  related: AgendaObservation[];
  onSelect: (id: string) => void;
  fixture?: true;
}) {
  const [{ record, agenda }, ...earlier] = versions;
  const { osm } = agenda;
  const { match } = record;
  return <>
    <div className="detail-heading">
      <p className="eyebrow">{fixture ? 'Synthetic fixture observation' : 'Automatically discovered application observation'}</p>
      <h2>{observationName(record)}</h2>
      <p>An agenda observation records council wording. Permission, delivery and works extent remain unverified here.</p>
    </div>
    <div className="detail-columns">
      <div>
        <h3>Council wording</h3>
        <CouncilWording record={record} />
        <h3>Location match</h3>
        <h4>{matchLabel(record)}</h4>
        <p>{match.rationale}</p>
        <p>{match.limitations}</p>
        {match.features.length > 0 && <>
          <p>Reference names: {match.names.join(', ')}. Data date {formatDate(osm.dataDate?.slice(0, 10) ?? null)}.</p>
          {match.candidates && match.candidates.length > 1 && <ul>
            {match.candidates.map(candidate => <li key={candidate.id}>{candidate.name} · {candidate.role} · OSM {candidate.id}. {candidate.rationale}</li>)}
          </ul>}
          <p>{osm.attribution}. <a href={osm.url}>Berkshire reference extract</a> · <a href={osm.licence}>ODbL 1.0</a>.</p>
        </>}
        {match.rejected.length > 0 && <details><summary>Reference matches excluded</summary><ul>{match.rejected.map((entry, i) => <li key={i}>OSM {entry.objectType} {entry.osmId}. {entry.reason}</li>)}</ul></details>}
      </div>
      <aside className="participation" aria-labelledby="observation-source">
        <h3 id="observation-source">Agenda evidence</h3>
        <AgendaSource record={record} />
      </aside>
    </div>
    {related.length > 1 && <section className="evidence committee-history" aria-labelledby="committee-observations">
      <h3 id="committee-observations">Committee observation history</h3>
      <ul>{related.map(observation => <li key={observation.id}>
        <button aria-pressed={observation.id === record.id} onClick={() => onSelect(observation.id)}>
          {formatDate(observation.meetingDate)} · Agenda item {observation.itemNumber || observation.itemId}
        </button>
      </li>)}</ul>
    </section>}
    {earlier.length > 0 && <section aria-label="Earlier agenda versions" className="evidence agenda-versions">
      <h3>Source version history</h3>
      {earlier.map(({ record: previous, agenda: version }) => <details key={version.sourceHash + version.agendaUrl}>
        <summary>Earlier agenda version · {retrieval(previous.retrievedAt)}</summary>
        <section aria-label="Earlier agenda version" className="detail-columns">
          <div>
            <CouncilWording record={previous} />
          </div>
          <div className="participation">
            <AgendaSource record={previous} />
          </div>
        </section>
      </details>)}
    </section>}
    <a href="#changes" className="back-link">Back to all changes ↑</a>
  </>;
}

function CouncilWording({ record }: { record: AgendaObservation }) {
  return <>
    <div className="fact"><h4>Agenda heading</h4><p>{record.originalHeading}</p></div>
    <div className="fact"><h4>Application type as written</h4><p>{record.applicationType ?? 'Unknown'}</p></div>
    <div className="fact"><h4>Agenda proposal wording</h4><p>{record.proposal ?? 'Unknown'}</p></div>
    <div className="fact"><h4>Agenda recommendation wording</h4><p>{record.recommendation ?? 'Unknown'}</p></div>
    {record.conflicts.map(conflict => <p className="notice" key={conflict}>{conflict}</p>)}
  </>;
}

function AgendaSource({ record }: { record: AgendaObservation }) {
  return <>
    <p>{record.authority}, Planning Applications Committee</p>
    <p><a href={record.itemUrl}>Agenda item {record.itemNumber || record.itemId}</a> · <a href={record.agendaUrl}>Full meeting agenda</a></p>
    <dl className="agenda-dates">
      <dt>Meeting date</dt><dd><time dateTime={record.meetingDate}>{formatDate(record.meetingDate)}</time></dd>
      <dt>Agenda publication date</dt><dd>{formatDate(record.publicationDate)}</dd>
      <dt>Agenda retrieved</dt><dd><time dateTime={record.retrievedAt}>{retrieval(record.retrievedAt)}</time></dd>
    </dl>
    {record.sourceLinks.length > 0 && <details><summary>Links from the agenda item</summary><ul>
      {record.sourceLinks.map((link, i) => <li key={i}><a href={link.url}>{link.label || 'Council document link'}</a></li>)}
    </ul></details>}
    <details><summary>Attribution and reuse</summary><p className="reuse">{record.reuseBasis}</p></details>
  </>;
}
