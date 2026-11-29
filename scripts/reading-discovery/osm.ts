import { createOSMStream } from 'osm-pbf-parser-node';
import { kinks } from '@turf/kinks';
import type { LineString, Polygon, Point } from 'geojson';
import type { AgendaObservation, NodeProvenance } from '../../src/exploration/agenda-observations.ts';

export const osmReferenceCrs = 'EPSG:4326; longitude, latitude';
export const osmReferenceTransformation = 'PBF coordinate decoding only; complete object, no clipping, buffer or inferred width';
const readingPilotBounds = [-1.07, 51.4, -0.89, 51.5] as const;

export function referenceWithinReadingPilot(positions: readonly [number, number][]) {
  const [west, south, east, north] = readingPilotBounds;
  return positions.every(([longitude, latitude]) => longitude >= west && longitude <= east && latitude >= south && latitude <= north);
}

interface OsmObject { type?: string; id: number; tags?: Record<string, string>; refs?: number[]; lon: number; lat: number; info?: { version?: number; timestamp?: number }; osmosis_replication_timestamp?: number }
const normalized = (s: string) => s.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g, ' ').trim();
const provenance = (o: OsmObject) => ({ version: o.info?.version ?? null, timestamp: o.info?.timestamp ? new Date(o.info.timestamp).toISOString() : null });
const contains = (source: string, name: string) => (` ${normalized(source)} `).includes(` ${normalized(name)} `);
function correspondence(record: AgendaObservation, o: OsmObject): string | null {
  const tags = o.tags ?? {};
  if (o.type==='way' && tags.highway && tags.name && /\b(road|street|way|close|square|hill|lane|place|court|avenue|drive|terrace|butts)\b/.test(normalized(tags.name)) && contains(record.site, tags.name)) return `Source contains complete street name: ${tags.name}`;
  const address = tags['addr:housenumber'] && tags['addr:street'] && `${tags['addr:housenumber']} ${tags['addr:street']}`;
  if (tags.building && address && contains(record.site, address)) return `Source contains mapped building address: ${address}`;
  if (!(tags.building || tags.amenity || tags.leisure || tags.landuse || tags.shop)) return null;
  const placeName=(value:string)=>normalized(value).replace(/^(?:land at |vacant |the )+/,'').replace(/ ph$/,'');
  const sourceName=placeName(record.site.split(',')[0]);
  for (const key of ['name','old_name','alt_name']) {
    for (const name of (tags[key] ?? '').split(';').filter(Boolean)) {
      if (sourceName===placeName(name)) return `Source place phrase corresponds to ${key}: ${name}`;
      if(key==='name'&&['park','garden'].includes(tags.leisure)&&record.site.includes(',')&&sourceName===placeName(name).replace(/ gardens$/,''))return `Source park phrase corresponds to name with descriptive Gardens suffix: ${name}; explicit street context required`;
    }
  }
  return null;
}

export async function matchReferences(records: AgendaObservation[], osmPath: string): Promise<string | null> {
  const objects: OsmObject[] = [];
  let dataDate: string | null = null;
  for await (const raw of createOSMStream(osmPath, { withInfo: true })) {
    const o = raw as OsmObject;
    // Parser 1.1.4 defaults an absent Info.visible field to false. It is not evidence of deletion.
    if (!o.type && o.osmosis_replication_timestamp) dataDate = new Date(o.osmosis_replication_timestamp * 1000).toISOString();
    if (o.type && records.some(r => correspondence(r,o))) objects.push(o);
  }
  const refs = new Set(objects.flatMap(w => w.refs ?? []));
  const nodes = new Map<number, NodeProvenance>();
  for await (const raw of createOSMStream(osmPath, { withInfo: true, withTags: false })) {
    const o = raw as OsmObject;
    if (o.type === 'node' && refs.has(o.id)) nodes.set(o.id, { id: o.id, ...provenance(o), coordinates: [o.lon, o.lat] });
  }
  for (const record of records) {
    // Bounded Reading agenda policy: ADJ is a neighbouring-authority consultation, not evidence for a same-name pilot street.
    if(record.applicationType==='ADJ'){
      record.match.role='no established pilot reference geography';
      record.match.rationale='Adjacent-authority consultation: a useful location within the pilot is not established by the agenda wording. No same-name pilot street or generic centroid is substituted.';
      record.match.limitations='Source consultation and locality wording remain available. This bounded matcher leaves adjacent-authority reference selection unjudgeable; it does not establish an application boundary or claim that every consultation lies outside the pilot.';
      record.match.streetComponents=0;
      continue;
    }
    for (const object of objects) {
      const reason = correspondence(record,object); if (!reason) continue;
      if(object.tags?.highway && object.tags.name && objects.some(other=>other.type==='way'&&other.tags?.highway&&other.tags.name&&normalized(other.tags.name)!==normalized(object.tags!.name!)&&contains(other.tags.name,object.tags!.name!)&&contains(record.site,other.tags.name)))continue;
      const reject = (reason: string) => record.match.rejected.push({ osmId:object.id,objectType:object.type,reason });
      if (object.type === 'relation') { reject('Unsupported relation geometry; no inferred outline'); continue; }
      const resolved = object.type === 'node' ? [{ id: object.id,...provenance(object),coordinates:[object.lon,object.lat] as [number,number] }] : (object.refs ?? []).map(id=>nodes.get(id));
      if (resolved.some(n=>!n) || !resolved.length) { reject('Incomplete node references'); continue; }
      const complete = resolved as NodeProvenance[];
      if (complete.some(n=>!n.coordinates.every(Number.isFinite)||Math.abs(n.coordinates[0])>180||Math.abs(n.coordinates[1])>90)) { reject('Invalid WGS84 coordinates'); continue; }
      const coordinates = complete.map(n => n.coordinates);
      if (!referenceWithinReadingPilot(coordinates)) { reject('Outside pilot bounds; complete geometry retained only within pilot, not clipped'); continue; }
      const tags = object.tags!;
      const role=tags.highway?'existing street reference':tags.building?'existing building reference':'existing named-place reference';
      let geometry: LineString|Polygon|Point;
      if (object.type==='node') geometry={type:'Point',coordinates:coordinates[0]};
      else if (tags.highway) {
        if (new Set(coordinates.map(n=>n.join(','))).size<2) { reject('Degenerate line'); continue; }
        geometry={type:'LineString',coordinates};
      } else {
        if (coordinates.length<4||object.refs![0]!==object.refs!.at(-1)||new Set(coordinates.map(n=>n.join(','))).size<3) { reject('Invalid or incomplete polygon ring; no invented closure'); continue; }
        geometry={type:'Polygon',coordinates:[coordinates]};
        if(kinks(geometry).features.length) { reject('Invalid self-intersecting polygon'); continue; }
      }
      const name=tags.name??tags.old_name??tags['addr:street']??'Unnamed mapped reference';
      record.match.features.push({type:'Feature',geometry,properties:{osmId:object.id,objectType:object.type,...provenance(object),name,nodeIds:object.type==='node'?[object.id]:object.refs!,nodes:complete,role,correspondence:reason,
        tags:Object.fromEntries(Object.entries(tags).filter(([key])=>['name','old_name','alt_name','building','amenity','leisure','landuse','place','shop','highway','addr:housenumber','addr:street'].includes(key))),
        crs:osmReferenceCrs,transformation:osmReferenceTransformation}});
    }
    // A name collision alone is not a plausible alternative where an explicit source street rules it out.
    const streets=record.match.features.filter(f=>f.properties.role==='existing street reference');
    if(!streets.length)record.match.features=record.match.features.filter(feature=>{
      if(!feature.properties.correspondence?.includes('explicit street context required'))return true;
      record.match.rejected.push({osmId:feature.properties.osmId,objectType:feature.properties.objectType,reason:'Descriptive park-name variant lacks usable explicit source street context'});return false;
    });
    const distance=(point:number[],line:number[][])=>Math.min(...line.slice(1).map((end,index)=>{
      const start=line[index],scale=Math.cos(point[1]*Math.PI/180),ax=(start[0]-point[0])*scale*111320,ay=(start[1]-point[1])*111320,bx=(end[0]-point[0])*scale*111320,by=(end[1]-point[1])*111320;
      const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));return Math.hypot(ax+t*dx,ay+t*dy);
    }));
    if(streets.length){
      record.match.features=record.match.features.filter(feature=>{
        if(feature.properties.role==='existing street reference')return true;
        const nearest=Math.min(...feature.properties.nodes.flatMap(node=>streets.map(street=>distance(node.coordinates,(street.geometry as LineString).coordinates))));
        if(nearest<=250)return true;
        record.match.rejected.push({osmId:feature.properties.osmId,objectType:feature.properties.objectType,reason:'Named place does not fit explicit source street context (over 250m from every matched street; approximate proximity filter, not proposal extent)'});return false;
      });
    }
    const locatedPlaces=record.match.features.filter(f=>f.properties.role!=='existing street reference');
    if(locatedPlaces.length){
      const pending=record.match.features.filter(f=>f.properties.role==='existing street reference');
      const excluded=new Set<number>();
      while(pending.length){
        const group=[pending.pop()!],ids=new Set(group[0].properties.nodeIds);
        for(let i=0;i<pending.length;){
          if(normalized(pending[i].properties.name)===normalized(group[0].properties.name)&&pending[i].properties.nodeIds.some(id=>ids.has(id))){const feature=pending.splice(i,1)[0];group.push(feature);feature.properties.nodeIds.forEach(id=>ids.add(id));i=0;}else i++;
        }
        const near=group.some(street=>locatedPlaces.some(place=>place.properties.nodes.some(node=>distance(node.coordinates,(street.geometry as LineString).coordinates)<=250)));
        if(!near)group.forEach(feature=>{excluded.add(feature.properties.osmId);record.match.rejected.push({osmId:feature.properties.osmId,objectType:feature.properties.objectType,reason:'Disconnected street component does not fit named-place context (over 250m; no clipping or invented connection)'});});
      }
      record.match.features=record.match.features.filter(feature=>feature.properties.role!=='existing street reference'||!excluded.has(feature.properties.osmId));
    }
    record.match.names=[...new Set(record.match.features.map(f=>f.properties.name))];
    const places=record.match.features.flatMap((feature,index)=>feature.properties.role==='existing street reference'?[]:[{feature,index}]);
    record.match.candidates=places.map(({feature,index})=>({id:`${feature.properties.objectType}/${feature.properties.osmId}`,name:feature.properties.name,role:feature.properties.role,rationale:feature.properties.correspondence!,featureIndexes:[index]}));
    record.match.features.forEach(f=>{if(f.properties.role!=='existing street reference')f.properties.candidateId=`${f.properties.objectType}/${f.properties.osmId}`;});
    record.match.state=places.length>1?'possible':record.match.features.length?'broad':'unmapped';
    if(places.length===1&&places[0].feature.properties.correspondence?.startsWith('Source contains mapped building address:'))record.match.state='specific';
    record.match.role=places[0]?.feature.properties.role??record.match.features[0]?.properties.role??'no usable reference geography';
    record.match.rationale=record.match.features.length?'Source wording corresponds to existing mapped reference geography; not a verified application extent.':'No supported usable reference geometry within the pilot; this does not establish absence of a place. Rejections remain available for review.';
    if(record.match.state==='possible')record.match.rationale='Possible matches — needs review. Multiple existing places correspond to source wording; no candidate is accepted automatically. Street geometry, if present, is context only.';
    record.match.limitations='Does not locate the address or extent of proposed works. Existing reference geography only; completeness is unverified. Not an application boundary, demolition area, affected width or replacement footprint. A partial-change proposal does not imply whole-place change.';
    if(record.match.state==='specific')record.match.limitations=record.match.limitations.replace('Does not locate the address or extent of proposed works.','Corresponds to the existing mapped address building; does not establish the extent of proposed works.');
    const remaining=record.match.features.filter(f=>f.properties.role==='existing street reference').map(f=>new Set(f.properties.nodeIds));
    let components=0;
    while(remaining.length){
      const connected=remaining.pop()!; components++;
      for(let i=0;i<remaining.length;){
        if([...remaining[i]].some(id=>connected.has(id))){remaining.splice(i,1)[0].forEach(id=>connected.add(id));i=0;}else i++;
      }
    }
    record.match.streetComponents=components;
    if(components>1)record.match.limitations+=` ${components} disconnected named-street components; no bridging or invented endpoints. Gaps and whole-street completeness remain unverified.`;
    if(record.match.rejected.length)record.match.limitations+=` ${record.match.rejected.length} reference object(s) unavailable; inspect rejection reasons. Displayed parts do not establish complete geography.`;
  }
  return dataDate;
}
