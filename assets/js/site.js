const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// "Leichter lesen": alles größer, besser lesbare Schrift, Insekten aus. Bleibt beim nächsten Besuch eingeschaltet.
const root = document.documentElement, lesen = document.getElementById('lesen');
const syncLesen = () => lesen.setAttribute('aria-pressed', root.classList.contains('leicht'));
syncLesen();
lesen.addEventListener('click', () => {
  const on = root.classList.toggle('leicht');
  try { localStorage.setItem('leicht', on ? '1' : '0'); } catch (e) {}
  syncLesen();
});

// Hauptmenü (Mega-Menü). Am Computer klappt jeder Menüpunkt ein Panel auf; auf Tablet und Handy öffnet "Menü" eine Liste,
// in der die Menüpunkte aufklappen. Ob das kompakte Menü gilt, entscheidet das CSS (Breite und Textgröße).
const menuBtn = document.querySelector('.menu-btn'), nav = document.getElementById('hauptnav');
const kopf = document.querySelector('.site-head'), dimmer = document.querySelector('.dimmer');
const topBtns = [...nav.querySelectorAll('.top-btn')];
const mobil = () => getComputedStyle(menuBtn).display !== 'none';
const panelVon = b => document.getElementById(b.getAttribute('aria-controls'));

// Platz unter dem Kopf, damit Menüs nie unter den Bildschirmrand reichen
const platz = () => kopf.style.setProperty('--platz', Math.max(160, innerHeight - kopf.getBoundingClientRect().bottom) + 'px');

function schliessen(ausser) {
  topBtns.forEach(b => {
    if (b === ausser) return;
    b.setAttribute('aria-expanded', 'false');
    panelVon(b).classList.remove('open');
  });
  if (!ausser && !nav.classList.contains('open')) document.body.classList.remove('menu-offen');
}
const setMenu = open => {
  menuBtn.setAttribute('aria-expanded', open);
  platz();
  nav.classList.toggle('open', open);
  document.body.classList.toggle('menu-offen', open);
  if (!open) schliessen();
};

topBtns.forEach(b => b.addEventListener('click', () => {
  const offen = b.getAttribute('aria-expanded') === 'true';
  const panel = panelVon(b);
  const vorher = b.getBoundingClientRect().top;
  platz();
  schliessen(b);
  b.setAttribute('aria-expanded', String(!offen));
  panel.classList.toggle('open', !offen);
  if (!mobil()) { document.body.classList.toggle('menu-offen', !offen); return; }
  // Handy: Die angetippte Zeile bleibt unter dem Finger, dann rückt der Inhalt ins Bild
  nav.scrollTop += b.getBoundingClientRect().top - vorher;
  if (offen) return;
  const n = nav.getBoundingClientRect();
  let oben = b.getBoundingClientRect().top - n.top;
  if (oben < 0) { nav.scrollTop += oben; oben = 0; }
  const fehlt = b.parentElement.getBoundingClientRect().bottom - n.bottom;
  if (fehlt > 0) nav.scrollBy({ top: Math.min(fehlt, oben), behavior: reduce ? 'auto' : 'smooth' });
}));

// Tastatur: Wer mit Tab weitergeht, lässt kein Menü offen zurück
topBtns.forEach(b => b.parentElement.addEventListener('focusout', e => {
  if (!mobil() && e.relatedTarget && !b.parentElement.contains(e.relatedTarget)) schliessen();
}));
kopf.addEventListener('focusout', e => {
  if (nav.classList.contains('open') && e.relatedTarget && !kopf.contains(e.relatedTarget)) setMenu(false);
});

// Gedrehtes Tablet, neue Fenstergröße oder größere Schrift: sauber zurücksetzen
let warMobil = mobil();
const pruefen = () => {
  platz();
  if (mobil() === warMobil) return;
  warMobil = !warMobil;
  setMenu(false);
};
addEventListener('resize', pruefen);
addEventListener('scroll', platz, { passive: true });
new ResizeObserver(pruefen).observe(kopf);

menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const auf = topBtns.find(b => b.getAttribute('aria-expanded') === 'true');
  if (auf && !mobil()) { schliessen(); auf.focus(); }
  else if (nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});
dimmer.addEventListener('click', () => { schliessen(); if (nav.classList.contains('open')) setMenu(false); });
// Klick auf einen Link: Menü zu (wichtig bei Sprungzielen auf derselben Seite)
nav.addEventListener('click', e => { if (e.target.closest('a')) { schliessen(); setMenu(false); } });

// Kalenderblatt unter "Vereinsleben" zeigt immer das heutige Datum
const blatt = nav.querySelector('.blatt');
if (blatt) {
  const d = new Date();
  blatt.querySelector('small').textContent = blatt.dataset.monate.split(',')[d.getMonth()];
  blatt.querySelector('b').textContent = d.getDate();
}

// Am Computer die Menübilder kurz nach dem Laden im Hintergrund holen, damit nichts nachlädt; am Handy erst beim Öffnen
addEventListener('load', () => setTimeout(() => {
  if (!mobil()) nav.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
}, 300));

// Foto-Streifen ohne Ende: die Fotos stehen dreimal hintereinander (Kopien davor und dahinter),
// man startet in der Mitte. Kommt man an eine Kopie, springt der Streifen unbemerkt zurück in die Mitte.
// Rastet auf jedem Foto ein, Zähler, Pfeile (auch Pfeiltasten), mit der Maus ziehen, per Touch wischen.
document.querySelectorAll('.strip').forEach(strip => {
  const box = strip.querySelector('.carousel'), track = strip.querySelector('.track');
  const originals = [...track.querySelectorAll('.tile')], n = originals.length;
  const prev = strip.querySelector('[data-dir="-1"]'), next = strip.querySelector('[data-dir="1"]');
  const cur = strip.querySelector('.cur');
  strip.querySelector('.tot').textContent = n;
  if (n > 1) {
    const copy = el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = true; c.querySelectorAll('img').forEach(i => { i.alt = ''; i.loading = 'lazy'; }); return c; };
    originals.slice().reverse().forEach(el => track.prepend(copy(el)));
    originals.forEach(el => track.append(copy(el)));
  }
  const items = [...track.querySelectorAll('.tile')], first = n > 1 ? n : 0;
  const centreOf = el => el.offsetLeft + el.offsetWidth / 2;
  const current = () => { const c = box.scrollLeft + box.clientWidth / 2; return items.reduce((best, el, i) => Math.abs(centreOf(el) - c) < Math.abs(centreOf(items[best]) - c) ? i : best, 0); };
  let ziel = first, bis = 0; // wohin die Pfeile gerade unterwegs sind (damit schnelle Klicks nicht verloren gehen)
  const go = (i, instant) => {
    i = ziel = Math.max(0, Math.min(items.length - 1, i));
    bis = Date.now() + 1000;
    box.scrollTo({ left: centreOf(items[i]) - box.clientWidth / 2, behavior: instant || reduce ? 'auto' : 'smooth' });
  };
  // Aus einer Kopie zurück zum gleichen Foto in der Mitte springen (ohne Bewegung)
  const recentre = () => {
    if (n < 2 || drag) return;
    const i = current();
    if (i >= first && i < first + n) return;
    const shift = centreOf(items[first]) - centreOf(items[0]);
    box.style.scrollSnapType = 'none';
    box.scrollLeft += i < first ? shift : -shift;
    requestAnimationFrame(() => { box.style.scrollSnapType = ''; });
  };
  const update = () => {
    // Noch unterwegs zum Ziel? Dann später nachsehen.
    if (Date.now() < bis && current() !== ziel) { clearTimeout(t); t = setTimeout(update, 120); return; }
    recentre();
    ziel = current();
    cur.textContent = (ziel % n) + 1;
  };
  prev.addEventListener('click', () => go(ziel - 1));
  next.addEventListener('click', () => go(ziel + 1));
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(ziel + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(ziel - 1); }
  });
  let t; box.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(update, 120); }, { passive: true });
  let drag = null;
  box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, s: box.scrollLeft }; box.classList.add('dragging'); box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (drag) box.scrollLeft = drag.s - (e.clientX - drag.x); });
  ['pointerup', 'pointercancel'].forEach(type => box.addEventListener(type, () => { if (!drag) return; drag = null; box.classList.remove('dragging'); go(current()); }));
  go(first, true); update();
});

// E-Mail-Adressen zusammensetzen (im HTML stehen sie rückwärts, damit Spam-Roboter sie nicht finden)
const entschluesseln = s => s.split('').reverse().join('').replace('|', '@');
document.querySelectorAll('.js-mail').forEach(a => {
  const mail = entschluesseln(a.dataset.m);
  a.href = 'mailto:' + mail;
  a.textContent = mail;
});

// Vergangene Termine und Fristen ausblenden (die Seite wird nicht jeden Tag neu gebaut)
const heute = new Date().toISOString().slice(0, 10);
document.querySelectorAll('[data-ende]').forEach(el => { if (el.dataset.ende < heute) el.remove(); });
document.querySelectorAll('[data-max]').forEach(box => {
  const max = +box.dataset.max;
  [...box.children].forEach((el, i) => { if (i >= max) el.remove(); });
  const leer = box.nextElementSibling;
  if (leer && leer.classList.contains('leer')) leer.hidden = box.children.length > 0;
});

// "Was ist im … zu tun?": immer der aktuelle Monat
const wissen = document.querySelector('[data-titel]');
if (wissen) { try { wissen.textContent = JSON.parse(wissen.dataset.titel)[new Date().getMonth()]; } catch (e) {} }

// Vereinssuche: die nächsten Sektionen zu einem Ort, einer Postleitzahl oder dem eigenen Standort.
// Die Ortsliste (offizielle Adressdaten) wird erst beim ersten Tippen geladen.
const finderBox = document.getElementById('finder-box');
if (finderBox) {
  const form = finderBox.querySelector('#finder'), ort = form.querySelector('#ort');
  const result = finderBox.querySelector('#finder-result'), vorschlaege = finderBox.querySelector('#ort-vorschlaege');
  const nurGaerten = form.querySelector('[name="gaerten"]'), locate = form.querySelector('.locate');
  const tpl = finderBox.querySelector('#finder-texte').content;
  const text = k => tpl.querySelector(`[data-k="${k}"]`).textContent.trim();
  const sektionen = JSON.parse(document.getElementById('sektionen-daten').textContent || '[]');
  const lokal = sektionen.filter(s => !s.zentral && s.la), zentral = sektionen.filter(s => s.zentral);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ICON = {
    kg: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7z"/><path d="M12 15c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z"/><path d="M4 21h16"/></svg>',
    gg: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="7" r="2.5"/><path d="M3 20c0-4 2.2-7 5-7s5 3 5 7M11 20c0-4 2.2-7 5-7s5 3 5 7"/></svg>',
    post: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };

  // Ortsliste laden (einmal)
  let orte = null;
  const ladeOrte = () => orte ? Promise.resolve(orte) :
    fetch(finderBox.dataset.orte).then(r => r.json()).then(d => (orte = d.map(o => ({ ...o, n: norm(o.o) }))));
  const ortLabel = o => (norm(o.g) === o.n ? o.o : `${o.o} (${o.g})`);

  // Vorschläge beim Tippen
  ort.addEventListener('input', async () => {
    const nq = norm(ort.value);
    if (nq.length < 2) { vorschlaege.replaceChildren(); return; }
    await ladeOrte();
    let liste;
    if (/^\d+$/.test(nq)) {
      liste = orte.flatMap(o => o.p.filter(p => p.startsWith(nq)).map(p => `${p} ${o.o}`)).slice(0, 8);
    } else {
      const sek = lokal.filter(s => norm(s.name).includes(nq)).map(s => s.name);
      const orteTreffer = [...orte.filter(o => o.n.startsWith(nq)), ...orte.filter(o => !o.n.startsWith(nq) && o.n.includes(nq))].map(ortLabel);
      liste = [...new Set([...orteTreffer, ...sek])].slice(0, 8);
    }
    vorschlaege.replaceChildren(...liste.map(t => new Option(t)));
  });

  // Eingabe in einen Punkt auf der Karte übersetzen
  const finde = q => {
    const plz = q.match(/^\s*(\d{4})\b/);
    if (plz) { const o = orte.find(x => x.p.includes(plz[1])); return o && { la: o.la, lo: o.lo, label: `${plz[1]} ${o.o}` }; }
    const klammer = q.match(/^(.*?)\s*\((.*)\)\s*$/);
    const nq = norm(klammer ? klammer[1] : q), ng = klammer ? norm(klammer[2]) : null;
    const sek = lokal.find(s => norm(s.name) === nq || norm(s.name.replace(/^Sektion\s+/i, '')) === nq);
    const kandidaten = orte.filter(o => o.n === nq && (!ng || norm(o.g) === ng));
    const o = kandidaten.find(x => norm(x.g) === x.n) || kandidaten[0];
    if (o) return { la: o.la, lo: o.lo, label: o.o };
    if (sek) return { la: sek.la, lo: sek.lo, label: sek.name };
    const teil = orte.find(x => x.n.startsWith(nq)) || orte.find(x => x.n.includes(nq));
    if (teil && nq.length >= 3) return { la: teil.la, lo: teil.lo, label: teil.o };
    const sekTeil = lokal.find(s => norm(s.name).includes(nq));
    return sekTeil ? { la: sekTeil.la, lo: sekTeil.lo, label: sekTeil.name } : null;
  };

  const km = (a, b) => {
    const r = Math.PI / 180, dLa = (b.la - a.la) * r, dLo = (b.lo - a.lo) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin(dLo / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const kmText = d => text('km').replace('{km}', d < 1 ? '< 1' : Math.round(d).toLocaleString(document.documentElement.lang));

  // Eine Sektion als Karte in der Liste
  const karte = (s, d) => {
    const li = el('li', 'sek-karte' + (s.zentral ? ' zentral' : '')); li.dataset.slug = s.slug;
    if (s.zentral) li.append(el('p', 'sk-zentral', text('zentral-titel')));
    const kopf = el('div', 'sk-kopf'), h = el('h4'), a = el('a', '', s.name); a.href = s.url;
    h.append(a); kopf.append(h);
    if (d != null) kopf.append(el('span', 'sk-km', kmText(d)));
    li.append(kopf);
    if (s.zentral) li.append(el('p', 'sk-text', text('zentral-text')));
    else if (s.ort) {
      const ortText = norm(s.ort) === norm(s.gemeinde) || !s.gemeinde ? s.ort : `${s.ort} · ${text('gemeinde')} ${s.gemeinde}`;
      if (norm(ortText) !== norm(s.name)) li.append(el('p', 'sk-ort', ortText)); // nicht doppelt, wenn der Verein wie sein Ort heißt
    }
    if (s.kg || s.gg) {
      const tags = el('ul', 'sk-tags');
      [['kg', s.kg], ['gg', s.gg]].forEach(([k, on]) => { if (!on) return; const t = el('li', 'sk-tag ' + k); t.innerHTML = ICON[k]; t.append(text(k)); tags.append(t); });
      li.append(tags);
    }
    const aktionen = el('div', 'sk-aktionen');
    if (s.kontakt) { const k = el('a', 'btn btn-small btn-outline'); k.href = s.kontakt; k.innerHTML = ICON.post; k.append(text('kontakt')); aktionen.append(k); }
    const u = el('a', 'more'); u.href = s.url; u.append(el('span', '', text('ueber'))); u.setAttribute('aria-label', `${text('ueber')}: ${s.name}`);
    aktionen.append(u); li.append(aktionen);
    return li;
  };

  let letzte = null;
  const zeige = (punkt) => {
    letzte = punkt;
    result.replaceChildren(); result.hidden = false;
    const kandidaten = lokal.filter(s => !nurGaerten.checked || s.kg || s.gg);
    let liste, titel;
    if (punkt) {
      liste = kandidaten.map(s => ({ s, d: km(punkt, s) })).sort((a, b) => a.d - b.d);
      titel = text('treffer').replace('{q}', punkt.label);
    } else {
      liste = kandidaten.map(s => ({ s, d: null })).sort((a, b) => a.s.name.localeCompare(b.s.name));
      titel = text('alle');
    }
    result.append(el('h3', '', titel));
    const ul = el('ul', 'sek-liste'); result.append(ul);
    let n = 0; const schritt = punkt ? 5 : liste.length;
    const mehr = el('button', 'btn btn-small btn-outline mehr', text('mehr')); mehr.type = 'button';
    const weiter = () => {
      const neu = liste.slice(n, n + schritt).map(x => karte(x.s, x.d));
      ul.append(...neu); n += neu.length;
      mehr.hidden = n >= liste.length;
      if (neu.length && n > schritt) neu[0].querySelector('a').focus();
      finderBox.letzteSuche = { punkt, sektionen: liste.slice(0, n).map(x => x.s) };
      finderBox.dispatchEvent(new CustomEvent('finder:ergebnis', { detail: finderBox.letzteSuche }));
    };
    mehr.addEventListener('click', weiter);
    result.append(mehr);
    const z = el('ul', 'sek-liste'); z.append(...zentral.map(s => karte(s, null))); result.append(z);
    weiter();
    const link = document.querySelector('a[href*="#karte-link"], .finder-karte-link');
    if (link && punkt) { const u = new URL(link.href, location.href); u.searchParams.set('ort', punkt.label); link.href = u.pathname + u.search; }
  };
  const meldung = t => { result.replaceChildren(el('p', '', t)); result.hidden = false; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const q = ort.value.trim();
    if (!q) { meldung(text('leer')); ort.focus(); return; }
    await ladeOrte();
    const punkt = finde(q);
    if (!punkt) { meldung(text('unbekannt').replace('{q}', q)); const z = el('ul', 'sek-liste'); z.append(...zentral.map(s => karte(s, null))); result.append(z); return; }
    zeige(punkt);
  });
  nurGaerten.addEventListener('change', () => { if (letzte || finderBox.hasAttribute('data-alle')) zeige(letzte); });

  locate.addEventListener('click', () => {
    if (!navigator.geolocation) { meldung(text('standort-fehler')); return; }
    meldung(text('suche-standort'));
    navigator.geolocation.getCurrentPosition(
      p => zeige({ la: p.coords.latitude, lo: p.coords.longitude, label: text('standort') }),
      () => meldung(text('standort-fehler')),
      { timeout: 10000, maximumAge: 600000 });
  });

  // Klick auf eine Stecknadel in der Karte: passende Sektion in der Liste hervorheben
  finderBox.addEventListener('finder:auswahl', e => {
    finderBox.querySelectorAll('.sek-karte.aktiv').forEach(x => x.classList.remove('aktiv'));
    const li = finderBox.querySelector(`.sek-karte[data-slug="${CSS.escape(e.detail.slug)}"]`);
    if (li) { li.classList.add('aktiv'); if (finderBox.dataset.view !== 'karte') li.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
  });

  // Liste / Karte umschalten (Handy)
  finderBox.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => {
    finderBox.dataset.view = b.dataset.show;
    finderBox.querySelectorAll('[data-show]').forEach(x => x.setAttribute('aria-pressed', x === b));
    finderBox.dispatchEvent(new CustomEvent('finder:ansicht'));
  }));

  // Vorbelegung über die Adresse (?ort=…), z. B. vom Link "Alle Vereine auf der Karte"
  const start = new URLSearchParams(location.search).get('ort');
  if (start) { ort.value = start; ladeOrte().then(() => form.requestSubmit()); }
  else if (finderBox.hasAttribute('data-alle')) zeige(null);
}

// Häufige Fragen: ein Link auf #frage klappt die passende Frage auf
function frageAuf() {
  const d = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); }
}
window.addEventListener('hashchange', frageAuf);
frageAuf();
