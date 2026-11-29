import { formatDate } from '../exploration';
import { matchLabel, observationName } from '../exploration/agenda-observations';
import type { AgendaObservation, AgendaObservations, AgendaObservationVersion, DiscoveryDisplay, SavedAgendaCapture } from '../exploration/agenda-observations';

const retrieval = (value: string) => `${formatDate(value.slice(0, 10))}, ${value.slice(11, 19)} UTC`;

export function AgendaCheck({ discovery, observationCount, applicationCount }: { discovery: DiscoveryDisplay; observationCount: number; applicationCount: number }) {
  const { lastCheck, lastAttemptAt, lastSuccess, activity, overdue, agendas, incompleteChecks, interruptedHistory, unreadableReports, fixture } = discovery;
  const [latestAgenda, ...earlierAgendas] = agendas;
  const latestProcessed = agendas.find(agenda => !agenda.unsupported)?.observations;
  const stateLabel = { processed: 'Processed', unchanged: 'Unchanged', partial: 'Partial', failed: 'Failed', 'no-agenda': 'No advertised agenda' };
  const gaps = lastCheck?.state === 'failed' || lastCheck?.state === 'partial';
  return <section className="agenda-check" aria-labelledby="agenda-check-title">
    <h2 id="agenda-check-title">Reading committee agenda discovery</h2>
    <p>Coverage is limited to Reading Planning Applications Committee agendas and saved checks. An unmarked place may still have a proposal.</p>
    {fixture && <p><strong>Synthetic fixtures.</strong> This is a test of discovery behaviour using fictional applications.</p>}
    <p>{activity.checking ? 'Discovery check in progress.' : 'No discovery check running.'}{' '}
      {activity.schedule ? <>Local schedule running.{activity.schedule.nextCheckAt &&
        <> Next automatic check around <time dateTime={activity.schedule.nextCheckAt}>{retrieval(activity.schedule.nextCheckAt)}</time>.</>}</>
        : 'Local schedule stopped.'}
    </p>
    {lastCheck ? <>
      <p>Last finished check <time dateTime={lastCheck.finishedAt}>{retrieval(lastCheck.finishedAt)}</time>.{' '}
        {lastCheck.state === 'failed' ? 'Check failed. ' : lastCheck.state === 'partial' ? 'Check partial. ' : ''}{lastCheck.reason}</p>
      {(lastCheck.state === 'failed' || lastCheck.state === 'no-agenda') && observationCount > 0 && <p>Showing observations saved by an earlier check.</p>}
    </> : <p>No saved committee check yet.</p>}
    {lastAttemptAt && <p>Last attempt started <time dateTime={lastAttemptAt}>{retrieval(lastAttemptAt)}</time>.</p>}
    {lastSuccess ? <p>Last successful check <time dateTime={lastSuccess.finishedAt}>{retrieval(lastSuccess.finishedAt)}</time>.
      {' '}It covered meetings from {formatDate(lastSuccess.scope.from)} through {formatDate(lastSuccess.scope.through)}, with a limit of {lastSuccess.scope.agendaLimit}.</p>
      : <p>No fully successful check saved.</p>}
    {(gaps || overdue || incompleteChecks.length > 0 || unreadableReports > 0) && <p><strong>Saved coverage may be stale or incomplete.</strong>{' '}
      {gaps && 'The last finished check had gaps. '}
      {overdue && 'A fully successful check is overdue. '}
      {incompleteChecks.length > 0 && 'An earlier attempt has no complete report. '}
      {unreadableReports > 0 && 'Some saved reports could not be read.'}
    </p>}
    {lastCheck && <details>
      <summary>Latest check coverage</summary>
      <p><a href={lastCheck.scope.listingUrl}>Committee meeting listing</a> · {formatDate(lastCheck.scope.from)} through {formatDate(lastCheck.scope.through)}.
        {' '}At most {lastCheck.scope.agendaLimit} agendas. {lastCheck.requests} requests, including {lastCheck.retries} retries.</p>
      {lastCheck.excludedMeetings !== undefined && <p>Excluded listing entries (outside these dates, cancelled or without an advertised agenda) · {lastCheck.excludedMeetings}</p>}
      {lastCheck.meetings.length > 0 && <ul>{lastCheck.meetings.map(meeting => <li key={meeting.url}>
        <a href={meeting.url}>Meeting {formatDate(meeting.meetingDate)}</a> · {stateLabel[meeting.state]}.{' '}
        {meeting.reason} {(meeting.state !== 'failed' || meeting.unsupportedItems > 0) &&
          <>Excluded items {meeting.excludedItems}. Unsupported items {meeting.unsupportedItems}.</>}
      </li>)}</ul>}
      {lastCheck.skipped.length > 0 && <ul>{lastCheck.skipped.map(meeting => <li key={meeting.url}>
        <a href={meeting.url}>Meeting {formatDate(meeting.meetingDate)}</a> · Skipped. {meeting.reason}
      </li>)}</ul>}
    </details>}
    {incompleteChecks.length > 0 && <>
      <p>{lastCheck && incompleteChecks[0].startedAt > lastCheck.finishedAt ? 'A newer check' : 'An incomplete check'} has no saved result yet.</p>
      <ul>{incompleteChecks.map(({ startedAt, agenda }) => <li key={`${startedAt}:${agenda?.url}`}>
        {agenda ? <a href={agenda.url}>Incomplete agenda check for {formatDate(agenda.meetingDate)}</a> : 'Incomplete check with no saved agenda'}
        {' · Started '}<time dateTime={startedAt}>{retrieval(startedAt)}</time>
      </li>)}</ul>
    </>}
    {interruptedHistory.length > 0 && <details>
      <summary>Earlier interrupted checks</summary>
      <ul>{interruptedHistory.map(({ startedAt, agenda, unprocessedHash }) => <li key={`${startedAt}:${agenda?.url}`}>
        {agenda ? <a href={agenda.url}>{unprocessedHash ? 'Unprocessed captured agenda for' : 'Interrupted agenda check for'} {formatDate(agenda.meetingDate)}</a>
          : 'Check ended before the agenda selection was saved.'}
        {' · Started '}<time dateTime={startedAt}>{retrieval(startedAt)}</time>
        {unprocessedHash && <p>Captured content SHA-256 <code>{unprocessedHash}</code></p>}
      </li>)}</ul>
    </details>}
    {unreadableReports > 0 && <p>{unreadableReports} saved check {unreadableReports === 1 ? 'report' : 'reports'} could not be read. Saved history may be incomplete.</p>}
    {latestAgenda && <>
      {latestProcessed && <>
        <p><strong>{observationCount} application {observationCount === 1 ? 'observation' : 'observations'}</strong> · {applicationCount} unique referenced {applicationCount === 1 ? 'application' : 'applications'} · Last processed meeting {formatDate(latestProcessed.meetingDate)} · <a href={latestProcessed.agendaUrl}>Council agenda</a></p>
        <p>Frozen reference data date: {formatDate(latestProcessed.osm.dataDate?.slice(0, 10) ?? null)}. {latestProcessed.osm.attribution}. <a href={latestProcessed.osm.licence}>ODbL 1.0</a>.</p>
      </>}
      <details><summary>Agenda item accounting</summary>
        <p>{latestAgenda.unsupported && "Unsupported capture · "}Meeting {formatDate(latestAgenda.meetingDate)} · Retrieved <time dateTime={latestAgenda.retrievedAt}>{retrieval(latestAgenda.retrievedAt)}</time></p>
        <AgendaAccounting agenda={latestAgenda} />
      </details>
      {earlierAgendas.length > 0 && <details><summary>Earlier saved agenda accounting</summary>
        {earlierAgendas.map(agenda => <details key={`${agenda.agendaUrl}:${agenda.retrievedAt}`}>
          <summary>{agenda.unsupported && "Unsupported capture · "}Meeting {formatDate(agenda.meetingDate)} · Retrieved <time dateTime={agenda.retrievedAt}>{retrieval(agenda.retrievedAt)}</time></summary>
          <p><a href={agenda.agendaUrl}>Council agenda for {formatDate(agenda.meetingDate)}</a></p>
          <AgendaAccounting agenda={agenda} />
        </details>)}
      </details>}
    </>}
  </section>;
}

function AgendaAccounting({ agenda }: { agenda: SavedAgendaCapture }) {
  return <>
    {agenda.unsupported && <>
      <p>{agenda.reason}</p>
      {!agenda.observations && <p>Item accounting unavailable for this capture.</p>}
      <p>Captured content SHA-256 <code>{agenda.sourceHash}</code></p>
      <p>Source attribution: {agenda.attribution}.</p>
      <p>{agenda.reuseBasis}</p>
    </>}
    {agenda.observations && <ul>{agenda.observations.items.map(item => <li key={item.itemId}>
    <a href={item.itemUrl}>Agenda item {item.itemNumber || item.itemId}</a> · {item.heading ?? 'Unknown heading'}
    <p><strong>{item.disposition}</strong> · {item.reason}</p>
  </li>)}</ul>}
  </>;
}

export function ObservationDetail({ versions, related, meetingLabels, onSelect, fixture }: {
  versions: AgendaObservationVersion[];
  related: AgendaObservation[];
  meetingLabels: ReadonlyMap<string, string>;
  onSelect: (id: string) => void;
  fixture?: true;
}) {
  const [{ record, agenda }, ...earlier] = versions;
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
        <LocationMatch record={record} osm={agenda.osm} />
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
          {meetingLabels.has(observation.id) && ` · ${meetingLabels.get(observation.id)}`}
        </button>
      </li>)}</ul>
    </section>}
    {earlier.length > 0 && <section aria-label="Earlier agenda versions" className="evidence agenda-versions">
      <h3>Source version history</h3>
      {earlier.map(({ record: previous, agenda: version }) => <details key={`${version.agendaUrl}:${version.retrievedAt}`}>
        <summary>Earlier agenda version · {retrieval(previous.retrievedAt)}</summary>
        <section aria-label="Earlier agenda version" className="detail-columns">
          <div>
            <CouncilWording record={previous} />
            <LocationMatch record={previous} osm={version.osm} />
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

function LocationMatch({ record, osm }: { record: AgendaObservation; osm: AgendaObservations['osm'] }) {
  const { match } = record;
  return <>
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
