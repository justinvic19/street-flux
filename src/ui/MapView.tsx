import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';
import 'leaflet/dist/leaflet.css';
import type { FeatureCollection, LineString, Polygon } from 'geojson';
import type { Entry } from '../exploration';

export type MapConfig = {
  reference: FeatureCollection<LineString | Polygon>;
  bounds: [[number, number], [number, number]];
  navigationBounds: [[number, number], [number, number]];
  checked: string; referenceDownload: string; indicativeDownload: string;
  labelDirections?: { [id: string]: 'left' | 'right' | 'top' | 'bottom' };
  referenceLabels?: string[];
};
type Props = { entries: Entry[]; selectedId: string | null; config: MapConfig; onSelect: (id: string) => void };

export default function MapView({ entries, selectedId, config, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const paths = useRef(new Map<string, { layer: L.GeoJSON; element: Element }>());
  const mapRef = useRef<L.Map | null>(null);
  const [candidates, setCandidates] = useState<Entry[]>([]);
  const candidatePanel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (candidates.length) candidatePanel.current?.querySelector('button')?.focus(); }, [candidates]);
  useEffect(() => {
    const bounds = (value: MapConfig['bounds']) => L.latLngBounds(value.map(([lng, lat]) => L.latLng(lat, lng)));
    const map = L.map(host.current!, { zoomControl: true, scrollWheelZoom: false, minZoom: 14, maxZoom: 19, zoomSnap: .25, maxBounds: bounds(config.navigationBounds), maxBoundsViscosity: 1, zoomAnimation: false, fadeAnimation: false });
    mapRef.current = map;
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>');
    map.fitBounds(bounds(config.bounds), { padding: [30, 35] });
    L.geoJSON(config.reference, { interactive: false, style: feature => ({ color: '#a4b3b8', weight: feature?.geometry.type === 'LineString' ? 3 : 1.5, fillColor: '#e5e9e7', fillOpacity: 1 }) }).addTo(map);
    // Name each distinct reference feature once; labels describe existing context only.
    const named = new Set<string>();
    for (const feature of config.reference.features) {
      const name = feature.properties?.name as string | undefined;
      if (!name || named.has(name) || !config.referenceLabels?.includes(name)) continue;
      named.add(name);
      const group = L.geoJSON(feature);
      const label = document.createElement('span'); label.textContent = name;
      L.tooltip({ permanent: true, direction: feature.geometry.type === 'Polygon' ? 'bottom' : 'top', className: 'reference-label' }).setLatLng(group.getBounds().getCenter()).setContent(label).addTo(map);
    }
    for (const entry of entries) {
      const geometry = entry.record.geometry;
      if (!geometry) continue;
      if (geometry.shape.type === 'LineString') L.geoJSON(geometry.shape, { interactive: false, style: { color: '#466773', weight: 17, dashArray: '10 7', lineCap: 'butt', opacity: 1 } }).addTo(map);
      const layer = L.geoJSON(geometry.shape, { style: {
        color: geometry.shape.type === 'LineString' ? (entry.deliveryEmphasis ? '#286576' : '#dce9ec') : '#466773', weight: geometry.shape.type === 'LineString' ? 13 : 2,
        fillColor: entry.deliveryEmphasis ? '#286576' : '#dce9ec', fillOpacity: 1,
        opacity: 1, dashArray: geometry.shape.type === 'LineString' ? undefined : '6 5', className: `proposal-shape ${geometry.shape.type === 'LineString' ? 'corridor' : ''}`,
      } }).addTo(map);
      const label = document.createElement('span');
      const title = document.createElement('strong'); title.textContent = `${entries.indexOf(entry) + 1} ${entry.name}`;
      const subtitle = document.createElement('span'); subtitle.textContent = entry.geometryLabel;
      const full = document.createElement('span'); full.className = 'map-full-label'; full.append(title, document.createElement('br'), subtitle);
      const short = document.createElement('strong'); short.className = 'map-short-label'; short.textContent = String(entries.indexOf(entry) + 1);
      label.append(full, short);
      layer.bindTooltip(label, { permanent: true, direction: config.labelDirections?.[entry.id] ?? 'top', className: 'proposal-label', offset: [0, -3] });
      layer.on('click', (event: L.LeafletMouseEvent) => {
        const hit = entries.filter(candidate => {
          const shape = candidate.record.geometry?.shape;
          if (!shape) return false;
          if (shape.type === 'Polygon') return booleanPointInPolygon([event.latlng.lng, event.latlng.lat], shape);
          const point = map.latLngToLayerPoint(event.latlng);
          return shape.coordinates.slice(1).some((end, i) => L.LineUtil.pointToSegmentDistance(point,
            map.latLngToLayerPoint([shape.coordinates[i][1], shape.coordinates[i][0]]), map.latLngToLayerPoint([end[1], end[0]])) <= 10);
        });
        if (hit.length > 1) setCandidates(hit);
        else { setCandidates([]); onSelect(entry.id); }
      });
      layer.eachLayer(part => {
        if (!(part instanceof L.Path)) return;
        const element = part.getElement();
        if (!element) return;
        element.setAttribute('role', 'button'); element.setAttribute('tabindex', '0');
        element.setAttribute('aria-label', `Select ${entry.name} on map`);
        element.addEventListener('keydown', event => {
          const key = (event as KeyboardEvent).key;
          if (key === 'Enter' || key === ' ') { event.preventDefault(); event.stopPropagation(); onSelect(entry.id); }
        });
        paths.current.set(entry.id, { layer, element });
      });
    }
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
      map.fitBounds(bounds(config.bounds), { padding: [30, 35], animate: false });
      const compact = map.getSize().x < 500;
      host.current?.classList.toggle('compact-map', compact);
      for (const [id, { layer }] of paths.current) {
        const tooltip = layer.getTooltip();
        if (tooltip) { tooltip.options.direction = compact ? 'top' : config.labelDirections?.[id] ?? 'top'; tooltip.update(); }
      }
    }); observer.observe(host.current!);
    const controls = paths.current;
    return () => { observer.disconnect(); controls.clear(); map.remove(); mapRef.current = null; };
  }, [entries, config, onSelect]);

  useEffect(() => {
    for (const [id, { element }] of paths.current) {
      element.classList.toggle('selected-shape', id === selectedId);
      element.setAttribute('aria-pressed', String(id === selectedId));
    }
  }, [selectedId, entries]);

  return <>
    <div className="map-canvas" ref={host} aria-label="Interactive map of indicative locations" />
    <button className="map-reset" onClick={() => { setCandidates([]); mapRef.current?.fitBounds(config.bounds.map(([lng, lat]) => [lat, lng] as [number, number]), { padding: [30, 35] }); }}>Show all locations</button>
    <button className="map-zoom-selection" disabled={!entries.some(entry => entry.id === selectedId && entry.record.geometry)} onClick={() => {
      const selected = selectedId && paths.current.get(selectedId);
      if (selected) mapRef.current?.fitBounds(selected.layer.getBounds(), { padding: [50, 65], maxZoom: 19, animate: false });
    }}>Zoom to selected location</button>
    {candidates.length > 0 && <div className="overlap-choices" role="region" aria-label="Overlapping locations" ref={candidatePanel}><p>Several approximate locations overlap here. Choose a change:</p>{candidates.map(entry => <button key={entry.id} onClick={() => {
      onSelect(entry.id); setCandidates([]); (paths.current.get(entry.id)?.element as SVGElement | undefined)?.focus();
    }}>{entry.name}</button>)}</div>}
  </>;
}
