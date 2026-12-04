import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import L from 'leaflet';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';
import 'leaflet/dist/leaflet.css';
import type { FeatureCollection, LineString, Point, Polygon } from 'geojson';
import { formatDate } from '../exploration';
import type { Entry } from '../exploration';
import { matchLabel, observationName } from '../exploration/agenda-observations';
import type { AgendaObservation } from '../exploration/agenda-observations';

export type MapConfig = {
  reference: FeatureCollection<LineString | Polygon>;
  bounds: [[number, number], [number, number]];
  navigationBounds: [[number, number], [number, number]];
  checked: string | null; referenceDownload: string; indicativeDownload: string;
  labelDirections?: { [id: string]: 'left' | 'right' | 'top' | 'bottom' };
  referenceLabels?: string[];
};
type Props = { entries: Entry[]; observations: AgendaObservation[]; meetingLabels: ReadonlyMap<string, string>; itemLabels: ReadonlyMap<string, string>; fixtureLabel?: string; selectedChange: { id: string } | null; panelOpen: boolean; panelRef: RefObject<HTMLDivElement | null>; config: MapConfig; onSelect: (id: string) => void };
type MapPart = { shape: Point | LineString | Polygon; showLabel: boolean };
type MapEntry = { id: string; name: string; meetingLabel?: string; fixtureLabel?: string; geometryLabel: string; deliveryEmphasis: boolean; reference: 'building' | 'agenda' | null; parts: MapPart[] };
type Path = { id: string; layer: L.GeoJSON; element: Element };
type StreetBackgroundProblem = 'partial' | 'unavailable' | null;
const streetBackgroundMessage = {
  partial: 'Some street background tiles are unavailable. Proposal marks and the list are still available.',
  unavailable: 'Street background is unavailable. Proposal marks and the list are still available.',
};

function showStreetBackground(map: L.Map, reportProblem: (problem: StreetBackgroundProblem) => void) {
  const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    maxZoom: map.getMaxZoom(),
  });
  type Outcome = 'pending' | 'loaded' | 'failed';
  const tiles = new Map<HTMLImageElement, { coords: L.Coords; outcome: Outcome }>();
  let frame = 0;
  const refresh = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      // Leaflet retains nearby tiles and previous zoom levels. Report the current viewport only.
      const zoom = Math.round(map.getZoom());
      const view = map.getBounds();
      const visiblePixels = L.bounds(map.project(view.getNorthWest(), zoom), map.project(view.getSouthEast(), zoom));
      const tileSize = layer.getTileSize();
      const visibleOutcomes = new Set<Outcome>();
      for (const { coords, outcome } of tiles.values()) {
        const topLeft = coords.scaleBy(tileSize);
        if (coords.z === zoom && visiblePixels.overlaps(L.bounds(topLeft, topLeft.add(tileSize)))) visibleOutcomes.add(outcome);
      }
      reportProblem(visibleOutcomes.has('failed') ? (visibleOutcomes.size === 1 ? 'unavailable' : 'partial') : null);
    });
  };
  const track = (outcome: Outcome) => ({ tile, coords }: L.TileEvent) => { tiles.set(tile, { coords, outcome }); refresh(); };
  layer.on('tileloadstart', track('pending'));
  layer.on('tileload', track('loaded'));
  layer.on('tileerror', track('failed'));
  const forgetTile = ({ tile }: L.TileEvent) => { if (tiles.delete(tile)) refresh(); };
  layer.on('tileabort', forgetTile).on('tileunload', forgetTile);
  layer.addTo(map);
  map.on('moveend resize', refresh);
  return () => {
    map.off('moveend resize', refresh);
    layer.remove();
    cancelAnimationFrame(frame);
  };
}

function panelObstruction(map: L.Map, panel: HTMLElement | null) {
  const canvas = map.getContainer().getBoundingClientRect();
  const obstruction = panel?.getBoundingClientRect();
  if (!obstruction?.width || obstruction.top >= canvas.bottom || obstruction.bottom <= canvas.top) return L.point(0, 0);

  // The phone sheet spans the canvas; the desktop panel sits against its right edge.
  if (obstruction.width >= canvas.width) return L.point(0, canvas.bottom - obstruction.top);
  return L.point(panel?.dataset.open === 'true' ? Math.max(0, canvas.right - obstruction.left) : 0, 0);
}

function mapPadding(map: L.Map, panel: HTMLElement | null, horizontal: number, vertical: number) {
  const obstruction = panelObstruction(map, panel);
  // On phones attribution sits directly above the sheet and can wrap as text grows.
  const attributionHeight = obstruction.y ? map.attributionControl.getContainer()?.offsetHeight ?? 0 : 0;
  const clearHeight = map.getSize().y - obstruction.y - attributionHeight;
  const inset = Math.min(vertical, Math.max(0, clearHeight / 4));
  const paddingTopLeft = L.point(horizontal, inset);
  const paddingBottomRight = paddingTopLeft.add(obstruction).add([0, attributionHeight]);
  return { paddingTopLeft, paddingBottomRight };
}

function reservePanelSpace(map: L.Map, navigation: L.LatLngBounds, obstruction: L.Point, zoom: number) {
  if (!obstruction.x && !obstruction.y) return;
  // Leaflet checks the whole canvas against maxBounds, including the area behind the panel.
  const corner = map.project(navigation.getSouthEast(), zoom).add(obstruction);
  const { lat, lng } = map.unproject(corner, zoom);
  const current = map.options.maxBounds;
  if (current instanceof L.LatLngBounds && (lng > current.getEast() || lat < current.getSouth())) {
    map.setMaxBounds(L.latLngBounds(current.getNorthWest(), [Math.min(lat, current.getSouth()), Math.max(lng, current.getEast())]));
  }
}

function panMarkIntoView(map: L.Map, panel: HTMLElement | null, bounds: L.LatLngBounds) {
  if (!bounds.isValid()) return;
  const { paddingTopLeft, paddingBottomRight } = mapPadding(map, panel, 22, 30);
  const visibleEnd = map.getSize().subtract(paddingBottomRight);
  const start = map.latLngToContainerPoint(bounds.getNorthWest());
  const end = map.latLngToContainerPoint(bounds.getSouthEast());
  const pan = (start: number, end: number, min: number, max: number) => {
    // Keep the centre visible if the whole mark cannot fit at the resident's zoom.
    if (end - start > max - min) start = end = (start + end) / 2;
    return start < min ? start - min : Math.max(0, end - max);
  };
  const offset = L.point(pan(start.x, end.x, paddingTopLeft.x, visibleEnd.x), pan(start.y, end.y, paddingTopLeft.y, visibleEnd.y));
  if (offset.x || offset.y) map.panBy(offset, { animate: false });
}

export default function MapView({ entries, observations, meetingLabels, itemLabels, fixtureLabel, selectedChange, panelOpen, panelRef, config, onSelect }: Props) {
  const selectedId = selectedChange?.id;
  const previousSelection = useRef<Props['selectedChange']>(null);
  const host = useRef<HTMLDivElement>(null);
  const paths = useRef<Path[]>([]);
  const mapRef = useRef<L.Map | null>(null);
  const overview = useRef<L.LatLngBounds | null>(null);
  const navigation = useRef<L.LatLngBounds | null>(null);
  const selection = useRef<L.LatLngBounds | null>(null);
  const [candidates, setCandidates] = useState<MapEntry[]>([]);
  const [streetBackgroundProblem, setStreetBackgroundProblem] = useState<StreetBackgroundProblem>(null);
  const candidatePanel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (candidates.length) candidatePanel.current?.querySelector('button')?.focus(); }, [candidates]);
  useEffect(() => {
    const bounds = (value: MapConfig['bounds']) => L.latLngBounds(value.map(([lng, lat]) => L.latLng(lat, lng)));
    const mappedEntries: MapEntry[] = [
      ...entries.map<MapEntry>(entry => ({ id: entry.id, name: entry.name, geometryLabel: entry.geometryLabel, deliveryEmphasis: entry.deliveryEmphasis,
        reference: entry.record.geometry?.role === 'existing place reference' ? 'building' : null, parts: entry.record.geometry ? [{ shape: entry.record.geometry.shape, showLabel: true }] : [] })),
      ...observations.map<MapEntry>(record => ({ id: record.id, name: observationName(record), fixtureLabel,
        meetingLabel: [formatDate(record.meetingDate), meetingLabels.get(record.id), itemLabels.get(record.id)].filter(Boolean).join(' · '),
        geometryLabel: matchLabel(record), deliveryEmphasis: false,
        reference: 'agenda', parts: record.match.features.map((feature, index) => ({ shape: feature.geometry,
          showLabel: record.match.state === 'possible' ? Boolean(feature.properties.candidateId) : index === 0 })) })),
    ];
    const referenceShapes = observations.flatMap(record => record.match.features);
    const displayBounds = bounds(config.bounds);
    const navigationBounds = bounds(config.navigationBounds);
    if (referenceShapes.length) {
      const referenceBounds = L.geoJSON(referenceShapes).getBounds();
      displayBounds.extend(referenceBounds);
      navigationBounds.extend(displayBounds.pad(.2));
    }
    overview.current = displayBounds;
    navigation.current = navigationBounds;
    const map = L.map(host.current!, { zoomControl: true, minZoom: referenceShapes.length ? 11 : 14, maxZoom: 19, zoomSnap: .25, maxBounds: navigationBounds, maxBoundsViscosity: 1, zoomAnimation: false, fadeAnimation: false, trackResize: false, inertia: !window.matchMedia('(prefers-reduced-motion: reduce)').matches });
    mapRef.current = map;
    map.attributionControl.setPrefix(false);
    const localReference = map.createPane('local-reference');
    localReference.style.zIndex = '190';
    const removeStreetBackground = showStreetBackground(map, setStreetBackgroundProblem);
    const openingPadding = mapPadding(map, panelRef.current, 30, 35);
    const openingZoom = map.getBoundsZoom(displayBounds, false, openingPadding.paddingTopLeft.add(openingPadding.paddingBottomRight));
    reservePanelSpace(map, navigationBounds, panelObstruction(map, panelRef.current), openingZoom);
    map.fitBounds(displayBounds, { ...openingPadding, animate: false });
    const updateCorridorWidth = () => {
      // The dashed corridor is screen symbology. Bound the stroke independently of its hit target.
      const width = Math.max(3, Math.min(13, 3 + (map.getZoom() - 16.5) * 4));
      map.getContainer().style.setProperty('--corridor-width', `${width}px`);
    };
    updateCorridorWidth();
    map.on('zoomend', updateCorridorWidth);
    L.geoJSON(config.reference, { pane: 'local-reference', interactive: false, style: feature => ({ color: '#a4b3b8', weight: feature?.geometry.type === 'LineString' ? 3 : 1.5, fillColor: '#e5e9e7', fillOpacity: 1 }) }).addTo(map);
    // Name each distinct reference feature once; labels describe existing context only.
    const named = new Set<string>();
    for (const feature of config.reference.features) {
      const name = feature.properties?.name as string | undefined;
      if (!name || named.has(name) || !config.referenceLabels?.includes(name)) continue;
      named.add(name);
      const group = L.geoJSON(feature);
      const label = document.createElement('span'); label.textContent = name;
      L.tooltip({ pane: 'local-reference', permanent: true, direction: feature.geometry.type === 'Polygon' ? 'bottom' : 'top', className: 'reference-label' }).setLatLng(group.getBounds().getCenter()).setContent(label).addTo(map);
    }
    const intersects = (shape: MapPart['shape'], latlng: L.LatLng) => {
      if (shape.type === 'Polygon') return booleanPointInPolygon([latlng.lng, latlng.lat], shape);
      const point = map.latLngToLayerPoint(latlng);
      const pixel = ([lng, lat]: number[]) => map.latLngToLayerPoint([lat, lng]);
      if (shape.type === 'Point') return point.distanceTo(pixel(shape.coordinates)) <= 10;
      return shape.coordinates.slice(1).some((end, i) => L.LineUtil.pointToSegmentDistance(point, pixel(shape.coordinates[i]), pixel(end)) <= 10);
    };
    for (const [index, entry] of mappedEntries.entries()) for (const { shape, showLabel } of entry.parts) {
      const corridor = entry.reference !== 'agenda' && shape.type === 'LineString';
      // Keep the corridor selectable between dashes without painting another stroke.
      const corridorHitTarget = corridor ? L.geoJSON(shape, {
        style: { weight: 17, opacity: 0, className: 'corridor-hit-target' },
      }).addTo(map) : null;
      const referenceStyle: L.PathOptions = { color: '#745327', weight: shape.type === 'LineString' ? 6 : 3, fillColor: '#e6d2a5', fillOpacity: .5, dashArray: '3 5', className: 'observation-reference' };
      const layer = L.geoJSON(shape, { pointToLayer: (_, position) => L.circleMarker(position, { radius: 8 }), style: entry.reference === 'agenda' ? referenceStyle : {
        color: '#466773', weight: 2,
        fillColor: entry.deliveryEmphasis ? '#286576' : shape.type === 'Polygon' ? '#6d959e' : '#dce9ec', fillOpacity: 1,
        opacity: 1, dashArray: entry.reference === 'building' ? '3 4' : shape.type === 'LineString' ? '12 5' : '6 5', className: `proposal-shape ${shape.type === 'LineString' ? 'corridor' : ''}`,
      } }).addTo(map);
      if (showLabel) {
        const label = document.createElement('span');
        const title = document.createElement('strong'); title.textContent = [`${index + 1} ${entry.name}`, itemLabels.get(entry.id)].filter(Boolean).join(" · ");
        const subtitle = document.createElement('span'); subtitle.textContent = [entry.geometryLabel, entry.fixtureLabel].filter(Boolean).join(' · ');
        const full = document.createElement('span'); full.className = 'map-full-label'; full.append(title, document.createElement('br'), subtitle);
        const short = document.createElement('strong'); short.className = 'map-short-label'; short.textContent = entry.fixtureLabel ? `${index + 1} · Synthetic` : String(index + 1);
        label.append(full, short);
        layer.bindTooltip(label, { permanent: true, direction: config.labelDirections?.[entry.id] ?? 'top', className: 'proposal-label', offset: [0, -3] });
      }
      const selectOnMap = (event: L.LeafletMouseEvent) => {
        const hit = mappedEntries.filter(candidate => candidate.id === entry.id || candidate.parts.some(part => intersects(part.shape, event.latlng)));
        if (hit.length > 1) setCandidates(hit);
        else { setCandidates([]); onSelect(entry.id); }
      };
      layer.on('click', selectOnMap);
      corridorHitTarget?.on('click', selectOnMap);
      layer.eachLayer(part => {
        if (!(part instanceof L.Path)) return;
        const element = part.getElement();
        if (!element) return;
        if (shape.type === 'Polygon') element.classList.add('area-mark');
        element.setAttribute('role', 'button'); element.setAttribute('tabindex', '0');
        element.setAttribute('aria-label', [`Select ${entry.name} on map`, entry.meetingLabel, entry.fixtureLabel].filter(Boolean).join(' · '));
        element.addEventListener('focus', () => {
          if (element.matches(':focus-visible')) panMarkIntoView(map, panelRef.current, layer.getBounds());
        });
        element.addEventListener('keydown', event => {
          const key = (event as KeyboardEvent).key;
          if (key === 'Enter' || key === ' ') { event.preventDefault(); event.stopPropagation(); setCandidates([]); onSelect(entry.id); }
        });
        paths.current.push({ id: entry.id, layer, element });
      });
    }
    let previousObstruction = panelObstruction(map, panelRef.current);
    const observer = new ResizeObserver(() => {
      const previousSize = map.getSize();
      const selectedBounds = selection.current;
      const selectionWasOnMap = selectedBounds?.isValid() && map.getBounds().intersects(selectedBounds);
      map.invalidateSize({ animate: false });
      const panel = panelRef.current;
      const obstruction = panelObstruction(map, panel);
      const size = map.getSize();
      // Inline list and detail changes can resize the panel without affecting the map.
      const resized = !size.equals(previousSize);
      const revealedPanel = panel?.dataset.open === 'true' && !obstruction.equals(previousObstruction);
      previousObstruction = obstruction;
      const visibleWidth = size.x - obstruction.x;
      const compact = visibleWidth < 500;
      host.current?.classList.toggle('compact-map', compact);
      for (const { id, layer } of paths.current) {
        const tooltip = layer.getTooltip();
        if (tooltip) { tooltip.options.direction = compact ? 'top' : config.labelDirections?.[id] ?? 'top'; tooltip.update(); }
      }
      // Removing an obstruction alone must leave the resident's panned view in place.
      if ((resized || revealedPanel) && selectionWasOnMap && selectedBounds) {
        reservePanelSpace(map, navigationBounds, obstruction, map.getZoom());
        panMarkIntoView(map, panel, selectedBounds);
      }
    });
    observer.observe(host.current!);
    if (panelRef.current) observer.observe(panelRef.current);
    const controls = paths.current;
    return () => { observer.disconnect(); controls.length = 0; map.off('zoomend', updateCorridorWidth); removeStreetBackground(); map.remove(); mapRef.current = null; };
  }, [entries, observations, meetingLabels, itemLabels, fixtureLabel, config, onSelect, panelRef]);

  useEffect(() => {
    for (const { id, element } of paths.current) {
      element.classList.toggle('selected-shape', id === selectedId);
      element.setAttribute('aria-pressed', String(id === selectedId));
    }
    selection.current = L.featureGroup(paths.current.filter(path => path.id === selectedId).map(path => path.layer)).getBounds();
    const map = mapRef.current;
    const explicitSelection = previousSelection.current !== selectedChange;
    previousSelection.current = selectedChange;
    // Reopening can cover an on-screen mark. Offscreen exploration stays where the resident panned.
    if (map && panelOpen && navigation.current && selection.current.isValid() &&
      (explicitSelection || map.getBounds().intersects(selection.current))) {
      reservePanelSpace(map, navigation.current, panelObstruction(map, panelRef.current), map.getZoom());
      panMarkIntoView(map, panelRef.current, selection.current);
    }
  }, [selectedChange, selectedId, panelOpen, entries, observations, meetingLabels, itemLabels, fixtureLabel, config, onSelect, panelRef]);

  return <>
    <div className="map-surface">
      <div className="map-canvas" ref={host} aria-label="Interactive map of indicative locations" />
      <div className="map-actions">
        <button className="map-reset" onClick={() => {
          setCandidates([]);
          const map = mapRef.current;
          if (map && overview.current) map.fitBounds(overview.current, { ...mapPadding(map, panelRef.current, 30, 35), animate: false });
        }}>Show all locations</button>
        <button className="map-zoom-selection" disabled={!entries.some(entry => entry.id === selectedId && entry.record.geometry) && !observations.some(record => record.id === selectedId && record.match.features.length)} onClick={() => {
          setCandidates([]);
          const map = mapRef.current;
          if (map && selection.current?.isValid()) map.fitBounds(selection.current, { ...mapPadding(map, panelRef.current, 50, 65), maxZoom: 19, animate: false });
        }}>Zoom to selected location</button>
        <a className="mobile-map-key" href="#map-geometry">Map shape key</a>
      </div>
    </div>
    <p className="map-background-status" role="status" aria-label="Street background">{streetBackgroundProblem ? streetBackgroundMessage[streetBackgroundProblem] : ''}</p>
    {candidates.length > 0 && <div className="overlap-choices" role="region" aria-label="Overlapping locations" ref={candidatePanel}><p>Several approximate locations overlap here. Choose a change:</p>{candidates.map(entry => <button key={entry.id} onClick={() => {
      onSelect(entry.id); setCandidates([]);
    }}>{[entry.name, entry.meetingLabel, entry.fixtureLabel].filter(Boolean).join(' · ')}</button>)}</div>}
  </>;
}
