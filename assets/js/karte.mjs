// Karte der Sektionen. Kartenbilder, Schriften und Programm liegen alle auf unserem eigenen Server (/karte/).
import { Map, Marker, Popup, addProtocol, LngLatBounds, NavigationControl, AttributionControl } from '/karte/lib/maplibre-gl.mjs';
import { layers, namedFlavor } from '/karte/lib/basemaps.mjs';

const box = document.getElementById('finder-box');
const el = box && box.querySelector('.karte');

const HILFE = {
  de: { w: 'Strg + Scrollen zum Zoomen', m: '⌘ + Scrollen zum Zoomen', t: 'Mit zwei Fingern verschieben' },
  fr: { w: 'Ctrl + molette pour zoomer', m: '⌘ + molette pour zoomer', t: 'Utilise deux doigts pour déplacer la carte' },
  en: { w: 'Use Ctrl + scroll to zoom', m: 'Use ⌘ + scroll to zoom', t: 'Use two fingers to move the map' }
};

const start = async () => {
  if (!window.pmtiles) await new Promise(r => addEventListener('load', r, { once: true }));
  const lang = (document.documentElement.lang || 'de').slice(0, 2);
  const o = location.origin;
  const protocol = new window.pmtiles.Protocol();
  addProtocol('pmtiles', protocol.tile);
  const h = HILFE[lang] || HILFE.de;
  const map = new Map({
    container: el,
    style: {
      version: 8,
      glyphs: `${o}/karte/fonts/{fontstack}/{range}.pbf`,
      sprite: `${o}/karte/sprites/light`,
      sources: { protomaps: { type: 'vector', url: `pmtiles://${o}/karte/luxemburg.pmtiles`,
        attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://protomaps.com">Protomaps</a>' } },
      layers: layers('protomaps', namedFlavor('light'), { lang })
    },
    bounds: [[5.73, 49.44], [6.53, 50.19]],
    fitBoundsOptions: { padding: 20 },
    maxBounds: [[5.2, 49.1], [7.0, 50.5]],
    minZoom: 7.5, maxZoom: 16,
    attributionControl: false,
    cooperativeGestures: true,
    locale: { 'CooperativeGesturesHandler.WindowsHelpText': h.w, 'CooperativeGesturesHandler.MacHelpText': h.m, 'CooperativeGesturesHandler.MobileHelpText': h.t }
  });
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
  new ResizeObserver(() => map.resize()).observe(el);

  const daten = JSON.parse(document.getElementById('sektionen-daten').textContent || '[]').filter(s => !s.zentral && s.la);
  const tpl = box.querySelector('#finder-texte').content;
  const text = k => tpl.querySelector(`[data-k="${k}"]`).textContent.trim();
  const pins = {};
  const popup = new Popup({ offset: 30, closeButton: true, maxWidth: '260px' });

  daten.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pin' + (s.kg ? ' kg' : '') + (s.gg ? ' gg' : '');
    b.setAttribute('aria-label', s.name);
    b.innerHTML = '<svg viewBox="0 0 28 36" aria-hidden="true"><path d="M14 35s12-11.6 12-21A12 12 0 0 0 2 14c0 9.4 12 21 12 21z"/><circle cx="14" cy="14" r="5"/></svg>';
    b.addEventListener('click', e => {
      e.stopPropagation();
      const inhalt = document.createElement('div');
      const t = document.createElement('strong'); t.textContent = s.name;
      const a = document.createElement('a'); a.href = s.url; a.textContent = text('ueber');
      inhalt.append(t, document.createElement('br'), a);
      popup.setLngLat([s.lo, s.la]).setDOMContent(inhalt).addTo(map);
      box.dispatchEvent(new CustomEvent('finder:auswahl', { detail: { slug: s.slug } }));
    });
    pins[s.slug] = new Marker({ element: b, anchor: 'bottom' }).setLngLat([s.lo, s.la]).addTo(map);
  });

  // Nach einer Suche: Suchpunkt zeigen und auf die nächsten Sektionen zoomen
  let du = null;
  const aufSuche = ({ punkt, sektionen }) => {
    if (du) { du.remove(); du = null; }
    if (!punkt) return;
    const d = document.createElement('div'); d.className = 'pin-du'; d.setAttribute('aria-hidden', 'true');
    du = new Marker({ element: d }).setLngLat([punkt.lo, punkt.la]).addTo(map);
    const b = new LngLatBounds([punkt.lo, punkt.la], [punkt.lo, punkt.la]);
    sektionen.slice(0, 3).forEach(s => b.extend([s.lo, s.la]));
    map.fitBounds(b, { padding: 60, maxZoom: 12.5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800 });
  };
  box.addEventListener('finder:ergebnis', e => aufSuche(e.detail));
  if (box.letzteSuche) aufSuche(box.letzteSuche);
  box.addEventListener('finder:ansicht', () => map.resize());
};

if (el) start();
