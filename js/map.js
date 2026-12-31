// 地図。道も塗りの帯として描き、縁取り(線)は使わない
import { CFG } from './config.js';
import { ell } from './art-base.js';
import { genreOfValue } from './places.js';
/* global maplibregl */

const road = (id, classes, color, w) => ({ id, type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', classes]], layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, w * .12, 16, w, 19, w * 4.2] } });
const NAME = ['coalesce', ['get', 'name:ja'], ['get', 'name']];
const C = { land: '#E6F3C9', grass: '#B9E38D', wood: '#93D27A', water: '#6CCBF7', build: '#F6DDB6', road: '#FFFFFF', main: '#FFE08A', path: '#FFF6DC', ink: '#3A2A66' };
const STYLE = {
  version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://openmaptiles.org">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>' } },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': C.land } },
    { id: 'cover', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]], paint: { 'fill-antialias': false, 'fill-color': ['match', ['get', 'class'], 'wood', C.wood, 'grass', C.grass, '#DDEEB4'] } },
    { id: 'use', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['school', 'hospital', 'commercial', 'industrial', 'pitch', 'cemetery']]], paint: { 'fill-antialias': false, 'fill-color': ['match', ['get', 'class'], 'school', '#F7E7A8', 'hospital', '#FFD9DC', 'pitch', C.grass, 'cemetery', C.grass, '#EDEBD3'] } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-antialias': false, 'fill-color': C.grass, 'fill-opacity': .7 } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-antialias': false, 'fill-color': C.water } },
    { id: 'river', type: 'line', source: 'omt', 'source-layer': 'waterway', layout: { 'line-cap': 'round' }, paint: { 'line-color': C.water, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, 1, 18, 14] } },
    road('path', ['path', 'track', 'pedestrian'], C.path, 5),
    road('minor', ['minor', 'service'], C.road, 11),
    road('mid', ['tertiary', 'secondary'], C.road, 18),
    road('main', ['primary', 'trunk', 'motorway'], C.main, 23),
    { ...road('rail', ['rail', 'transit'], '#C9BFE6', 6) },
    { id: 'build', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: { 'fill-antialias': false, 'fill-color': C.build, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15.2, 1] } },
    { id: 'road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 15, layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': 11 }, paint: { 'text-color': '#8C80AE' } },
    { id: 'poi', type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: 15, filter: ['has', 'name'], layout: { 'icon-image': 'poi', 'icon-size': .5, 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, .7], 'text-optional': true, 'text-max-width': 7, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 99] }, paint: { 'text-color': '#6A5A96', 'text-halo-color': C.land, 'text-halo-width': 1.5, 'text-halo-blur': 1 } },
    { id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place', layout: { 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 12, 16, 16] }, paint: { 'text-color': C.ink, 'text-halo-color': C.land, 'text-halo-width': 2, 'text-halo-blur': 1 } },
  ],
};
function icon(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c.getContext('2d').getImageData(0, 0, w, h); }
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const pinIcon = (c, r) => icon(80, 100, g => { g.fillStyle = c; g.beginPath(); g.moveTo(40, 98); g.quadraticCurveTo(16, 66, 10, 50); g.lineTo(70, 50); g.quadraticCurveTo(64, 66, 40, 98); g.fill(); disc(g, 40, 38, 34, c); disc(g, 40, 38, r, '#fff'); });
const fc = f => ({ type: 'FeatureCollection', features: f });
const pt = (p, i) => ({ type: 'Feature', properties: { i, name: p.name }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } });
const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };

export class GameMap {
  constructor(box, { onPick, onPan }) {
    this.follow = true; this.picking = false; this.places = []; this.ready = false; this.todo = [];
    const m = this.m = new maplibregl.Map({ container: box, style: STYLE, center: [139.767, 35.681], zoom: CFG.MAP_ZOOM, minZoom: 4, maxZoom: 20, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, localIdeographFontFamily: '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif' });
    m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation();
    m.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-left');
    m.on('error', e => { if (!this.warned) { this.warned = true; this.onFail?.(e.error); } });
    m.on('styleimagemissing', () => {});
    m.on('dragstart', () => { this.follow = false; onPan(false); });
    // 画像と自前の層は、タイルの到着を待たずに足す
    m.once('style.load', () => {
      m.addImage('poi', icon(40, 40, g => { disc(g, 20, 20, 19, '#8D6BE8'); disc(g, 20, 20, 8, '#fff'); }));
      m.addImage('pin', pinIcon('#FF4F6D', 14), { pixelRatio: 2 });
      m.addSource('route', { type: 'geojson', data: fc([]) }); m.addSource('pins', { type: 'geojson', data: fc([]) });
      // 長さ0の破線 + 丸い端 = 丸い点の列
      m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1677FF', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 7, 17, 12], 'line-dasharray': [0, 1.6] } }, 'poi');
      m.addLayer({ id: 'pins', type: 'symbol', source: 'pins', layout: { 'icon-image': 'pin', 'icon-size': .8, 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, .2], 'text-optional': true, 'text-max-width': 8 }, paint: { 'text-color': '#C21F45', 'text-halo-color': '#fff', 'text-halo-width': 2, 'text-halo-blur': 1 } });
      this.ready = true; this.todo.splice(0).forEach(f => f());
    });
    m.on('click', e => {
      if (!this.picking) return;
      const r = 16, q = m.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r + 14]], { layers: ['pins', 'poi'].filter(l => m.getLayer(l)) });
      if (!q.length) return;
      const near = q.map(f => { const s = m.project(f.geometry.coordinates); return [Math.hypot(s.x - e.point.x, s.y - e.point.y) - (f.layer.id === 'pins' ? 12 : 0), f]; }).sort((a, b) => a[0] - b[0])[0][1];
      const [lng, lat] = near.geometry.coordinates;
      onPick(near.layer.id === 'pins' ? this.places[near.properties.i] : { name: near.properties['name:ja'] || near.properties.name, lat, lng });
    });
    // 自分: 青い三角 + 向いている方向の矢印
    this.me = new maplibregl.Marker({ element: el('me', `<svg viewBox="-50 -70 100 120"><g class="arrow"><path d="M0-68L15-44L5-47V-32H-5V-47L-15-44Z" fill="#1677FF"/></g><path d="${ell(0, 4, 36)}" fill="#fff" opacity=".85"/><path d="M0-26Q4-26 6-21L25 22Q28 32 18 29L4 23Q0 21-4 23L-18 29Q-28 32-25 22L-6-21Q-4-26 0-26Z" fill="#1677FF"/></svg>`), rotationAlignment: 'map' });
    this.homeM = new maplibregl.Marker({ element: el('homepin', '<svg viewBox="0 0 60 60"><path d="M30 4Q33 4 36 7L55 24Q59 29 53 30H50V48Q50 54 44 54H16Q10 54 10 48V30H7Q1 29 5 24L24 7Q27 4 30 4Z" fill="#FF7A2E"/><path d="M24 54V40Q24 35 30 35Q36 35 36 40V54Z" fill="#fff"/></svg>') });
    this.destM = new maplibregl.Marker({ element: el('destpin', '<div class="drop"><svg viewBox="0 0 80 100"><path d="M40 98Q8 60 6 38A34 34 0 0 1 74 38Q72 60 40 98Z" fill="#FF4F6D"/><path d="M28 20H34V60H28ZM34 22Q46 18 60 24L54 33L60 43Q46 38 34 42Z" fill="#fff"/></svg></div>'), anchor: 'bottom' });
  }
  when(f) { this.ready ? f() : this.todo.push(f); }
  setMe(p) { this.pos = p; this.me.setLngLat([p.lng, p.lat]); if (!this.meOn) { this.meOn = true; this.me.addTo(this.m); this.m.jumpTo({ center: [p.lng, p.lat], zoom: CFG.MAP_ZOOM }); } else if (this.follow) this.m.easeTo({ center: [p.lng, p.lat], duration: 700 }); }
  setHeading(h) { if (h == null) return; this.me.setRotation(h); this.me.getElement().classList.add('aim'); }
  setHome(p) { this.homeM.setLngLat([p.lng, p.lat]).addTo(this.m); }
  recenter() { this.follow = true; if (this.pos) this.m.easeTo({ center: [this.pos.lng, this.pos.lat], zoom: Math.max(this.m.getZoom(), CFG.MAP_ZOOM - 1), duration: 500 }); }
  center() { const c = this.m.getCenter(); return { lat: c.lat, lng: c.lng }; }
  // 読み込み済みの地図に載っている施設
  tilePlaces() { if (!this.ready || !this.m.getSource('omt')) return []; return this.m.querySourceFeatures('omt', { sourceLayer: 'poi' }).filter(f => f.properties.name && f.geometry.type === 'Point').map(f => ({ name: f.properties['name:ja'] || f.properties.name, genre: genreOfValue(f.properties.subclass, f.properties.class), lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })); }
  setPlaces(list) { this.places = list; this.when(() => this.m.getSource('pins').setData(fc(list.map(pt)))); }
  setDest(p) { if (!p) return this.destM.remove(); this.destM.setLngLat([p.lng, p.lat]).addTo(this.m); const d = this.destM.getElement().firstChild; d.classList.remove('fall'); void d.offsetWidth; d.classList.add('fall'); }
  setRoute(line) { this.when(() => this.m.getSource('route').setData(fc(line ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } }] : []))); }
  fit(pts, pad) { const b = new maplibregl.LngLatBounds(); pts.forEach(p => b.extend(p)); this.follow = false; this.m.fitBounds(b, { padding: pad, maxZoom: 17.5, duration: 900 }); }
  resize() { this.m.resize(); }
}
