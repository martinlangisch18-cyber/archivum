// Rechenregeln für den Statistikraum. Reine Funktionen, getestet in scripts/statistik.test.mjs.
// Ein Eintrag ist { datum: 'JJJJ-MM-TT', luzid, klarheit, kontrolle, woerter }. Tage sind Tage des Aufwachens.
export const nr = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
export const ausNr = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const steuerwert = k => typeof k === 'number' ? k : { keine: 1, etwas: 5, viel: 9 }[k] ?? null; // alte Angaben wie im Regler
const mittel = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
const jeTag = l => { const m = new Map(); for (const e of l) m.set(e.datum, (m.get(e.datum) || 0) + 1); return m; };
export const SEITE = 250; // Wörter je Buchseite

// Tage in Folge mit Erinnerung. Die laufende Serie bricht erst, wenn ein ganzer Tag fehlt.
export function serien(tage, heute) {
  const l = [...new Set(tage)].map(nr).sort((a, b) => a - b), h = nr(heute); let rekord = 0, ende = null, n = 0, aktuell = 0;
  l.forEach((t, i) => { n = t === l[i - 1] + 1 ? n + 1 : 1; if (n > rekord) { rekord = n; ende = t; } if (t >= h - 1) aktuell = n; });
  return { rekord, von: ende === null ? null : ausNr(ende - rekord + 1), bis: ende === null ? null : ausNr(ende), aktuell };
}

export function uebersicht(l, heute) {
  const tage = jeTag(l), luzid = l.filter(e => e.luzid === 'luzid').length, woerter = l.reduce((a, e) => a + e.woerter, 0), [rekordTag, rekord] = [...tage].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0] || [null, 0];
  return { traeume: l.length, naechte: tage.size, jeNacht: tage.size ? l.length / tage.size : 0, luzid, quote: l.length ? luzid / l.length : 0, woerter, seiten: Math.ceil(woerter / SEITE), serie: serien(tage.keys(), heute), rekord, rekordTag };
}

export function klartraeume(l, heute) {
  const k = l.filter(e => e.luzid === 'luzid'), naechte = jeTag(k), tage = [...naechte.keys()].map(nr).sort((a, b) => a - b), h = nr(heute), steuer = k.map(e => steuerwert(e.kontrolle)).filter(x => x !== null);
  const erster = l.length ? Math.min(...l.map(e => nr(e.datum))) : h, anteil = x => l.length ? l.filter(e => e.luzid === x).length / l.length : 0;
  const monate = [], [j, m] = [+heute.slice(0, 4), +heute.slice(5, 7) - 1];
  for (let i = 11; i >= 0; i--) { const s = new Date(Date.UTC(j, m - i, 1)).toISOString().slice(0, 7); monate.push({ monat: s, n: k.filter(e => e.datum.startsWith(s)).length }); }
  return { n: k.length, seit: tage.length ? Math.max(0, h - tage.at(-1)) : null, letzter: tage.length ? ausNr(tage.at(-1)) : null, abstand: tage.length > 1 ? (tage.at(-1) - tage[0]) / (tage.length - 1) : null,
    jeMonat: k.length / Math.max(1, (h - erster + 1) / 30.44), verdacht: anteil('verdacht'), verschwommen: anteil('verschwommen'), offen: l.filter(e => !e.luzid || e.luzid === 'unklar').length,
    kontrolle: mittel(steuer), kontrolleN: steuer.length, mehrfach: [...naechte.values()].filter(n => n > 1).length, monate };
}

// Erfolg = in derselben Nacht steht mindestens ein Klartraum. Jede Nacht zählt je Technik einmal, eine noch offene Nacht gar nicht.
export function techniken(naechte, l, namen, heute) {
  const da = jeTag(l), luzid = jeTag(l.filter(e => e.luzid === 'luzid'));
  return namen.map(name => { const d = new Set(naechte.filter(n => n.versuche?.some(v => v.technik === name) && (n.datum < heute || da.has(n.datum) || (n.ohne && n.datum === heute))).map(n => n.datum)); return { name, n: d.size, erfolg: [...d].filter(x => luzid.has(x)).length }; });
}

// Jahr als zwei Halbjahre, Spalten sind Wochen ab Montag.
export function kalender(l, jahr) {
  const tage = new Map(); for (const e of l) if (e.datum.startsWith(jahr + '-')) { const t = tage.get(e.datum) || { n: 0, luzid: false }; t.n++; t.luzid ||= e.luzid === 'luzid'; tage.set(e.datum, t); }
  const wtag = n => (n + 3) % 7; // 1.1.1970 war ein Donnerstag
  return { tage, haelften: [[1, 6, 30], [7, 12, 31]].map(([a, b, c]) => {
    const von = nr(`${jahr}-${String(a).padStart(2, '0')}-01`), bis = nr(`${jahr}-${String(b).padStart(2, '0')}-${c}`), start = von - wtag(von), aus = [], monate = [];
    for (let n = von; n <= bis; n++) { const datum = ausNr(n), x = Math.floor((n - start) / 7), y = wtag(n); if (datum.endsWith('-01')) monate.push({ m: +datum.slice(5, 7) - 1, x: x + (y > 3 ? 1 : 0) }); aus.push({ datum, x, y, ...(tage.get(datum) || { n: 0, luzid: false }) }); }
    return { tage: aus, monate, wochen: aus.at(-1).x + 1 };
  }) };
}

// Nächster glatter Wert für das obere Ende einer Skala
export const rund = x => { if (!(x > 0)) return 1; const p = 10 ** Math.floor(Math.log10(x)); return +([1, 2, 5, 10].find(f => f * p >= x - 1e-9) * p).toPrecision(3); };

export const MASSE = { traeume: e => 1, luzid: e => +(e.luzid === 'luzid'), woerter: e => e.woerter || null, klarheit: e => e.klarheit || null, kontrolle: e => e.luzid === 'luzid' ? steuerwert(e.kontrolle) : null };
// Verlauf eines Maßes: roh je Tag und gleitend über die letzten 7 Tage, bei sehr langen Zeiträumen je Monat.
// Anzahlen werden pro Tag gemittelt, die anderen Maße über die Träume im Fenster mit Angabe. Tage vor dem ersten Traum zählen nicht mit.
export function verlauf(l, mass, spanne, heute) {
  if (!l.length) return { punkte: [], monatlich: false, schnitt: null };
  const h = nr(heute), nummern = l.map(e => nr(e.datum)), erster = Math.min(...nummern), letzter = Math.max(h, ...nummern), ab = spanne === 'alles' ? erster : Math.max(erster, h - spanne + 1), zaehlt = mass === 'traeume' || mass === 'luzid', tage = new Map();
  l.forEach((e, i) => { const v = MASSE[mass](e); if (v === null) return; const t = tage.get(nummern[i]) || [0, 0]; t[0] += v; t[1]++; tage.set(nummern[i], t); });
  const fenster = (a, b) => { let s = 0, n = 0; for (let d = Math.max(a, erster); d <= b; d++) { const t = tage.get(d); if (t) { s += t[0]; n += t[1]; } } const teiler = zaehlt ? b - Math.max(a, erster) + 1 : n; return teiler > 0 ? s / teiler : null; };
  const punkte = [], monatlich = letzter - ab > 400;
  if (monatlich) for (let [j, m] = [+ausNr(ab).slice(0, 4), +ausNr(ab).slice(5, 7) - 1]; ; m++) { const a = Math.round(Date.UTC(j, m, 1) / 864e5), b = Math.min(letzter, Math.round(Date.UTC(j, m + 1, 1) / 864e5) - 1); if (a > letzter) break; punkte.push({ datum: ausNr(a), roh: null, wert: fenster(a, b) }); }
  else for (let d = ab; d <= letzter; d++) { const t = tage.get(d); punkte.push({ datum: ausNr(d), roh: zaehlt ? t?.[0] || 0 : t ? t[0] / t[1] : null, wert: fenster(d - 6, d) }); }
  return { punkte, monatlich, schnitt: fenster(ab, letzter) };
}
