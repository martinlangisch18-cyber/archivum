import test from 'node:test'; import assert from 'node:assert/strict';
import * as T from '../js/statistik.js';
const e = (datum, luzid = 'nicht', x = {}) => ({ datum, luzid, klarheit: null, kontrolle: null, woerter: 10, ...x });
test('Übersicht: Nächte, Quote, Seiten, Rekord', () => {
  const u = T.uebersicht([e('2026-03-01'), e('2026-03-01', 'luzid'), e('2026-03-02', 'nicht', { woerter: 481 }), e('2026-03-05')], '2026-03-06');
  assert.deepEqual([u.traeume, u.naechte, u.jeNacht, u.luzid, u.quote, u.woerter, u.seiten, u.rekord, u.rekordTag], [4, 3, 4 / 3, 1, .25, 511, 3, 2, '2026-03-01']);
  assert.deepEqual(u.serie, { rekord: 2, von: '2026-03-01', bis: '2026-03-02', aktuell: 1 });
  assert.equal(T.uebersicht([], '2026-03-06').jeNacht, 0);
});
test('Serien über Monat, Jahr, Schalttag und Zeitumstellung', () => {
  assert.equal(T.serien(['2025-12-31', '2026-01-01'], '2026-01-05').rekord, 2);
  assert.equal(T.serien(['2024-02-28', '2024-02-29', '2024-03-01'], '2026-01-05').rekord, 3);
  assert.equal(T.serien(['2026-03-28', '2026-03-29', '2026-03-30', '2026-10-24', '2026-10-25'], '2026-10-26').rekord, 3);
  const l = ['2026-05-01', '2026-05-02', '2026-05-03'];
  assert.deepEqual(['2026-05-03', '2026-05-04', '2026-05-05'].map(h => T.serien(l, h).aktuell), [3, 3, 0]);
});
test('Klarträume: Abstand, Anteile, Kontrolle, Monate', () => {
  const k = T.klartraeume([e('2026-01-01', 'luzid', { kontrolle: 8 }), e('2026-01-01', 'luzid', { kontrolle: 'keine' }), e('2026-01-11', 'luzid'), e('2026-01-31', 'luzid', { kontrolle: 6 }), e('2026-02-01', 'verdacht'), e('2026-02-02', 'verschwommen'), e('2026-02-02', 'unklar'), e('2026-02-03')], '2026-02-10');
  assert.deepEqual([k.n, k.seit, k.abstand, k.verdacht, k.verschwommen, k.offen, k.kontrolle, k.kontrolleN, k.mehrfach], [4, 10, 15, 1 / 8, 1 / 8, 1, 5, 3, 1]);
  assert.equal(k.monate.length, 12); assert.deepEqual(k.monate.slice(-2), [{ monat: '2026-01', n: 4 }, { monat: '2026-02', n: 0 }]); assert.equal(k.monate[0].monat, '2025-03');
  const leer = T.klartraeume([e('2026-01-01')], '2026-01-02'); assert.deepEqual([leer.seit, leer.abstand, leer.kontrolle], [null, null, null]);
});
test('Techniken: je Nacht einmal, offene Nacht zählt nicht', () => {
  const v = (...t) => t.map(technik => ({ technik, zeit: '04:00' })), n = [{ datum: '2026-01-01', versuche: v('MILD', 'MILD', 'WBTB') }, { datum: '2026-01-02', versuche: v('MILD'), ohne: true }, { datum: '2026-01-03', versuche: v('MILD') }, { datum: '2026-01-04', versuche: [] }];
  assert.deepEqual(T.techniken(n, [e('2026-01-01', 'luzid'), e('2026-01-01', 'luzid')], ['WILD', 'MILD', 'WBTB'], '2026-01-03'), [{ name: 'WILD', n: 0, erfolg: 0 }, { name: 'MILD', n: 2, erfolg: 1 }, { name: 'WBTB', n: 1, erfolg: 1 }]);
});
test('Kalender: jeder Tag genau einmal, Montag oben', () => {
  for (const [j, n] of [[2024, 366], [2025, 365], [2026, 365]]) { const k = T.kalender([e(j + '-05-04', 'luzid'), e(j + '-05-04'), e('2020-05-04')], j), alle = k.haelften.flatMap(x => x.tage);
    assert.equal(alle.length, n); assert.equal(new Set(alle.map(t => t.datum)).size, n); assert.ok(k.haelften.every(x => x.wochen <= 27 && x.monate.length === 6 && new Set(x.tage.map(t => t.x + '|' + t.y)).size === x.tage.length));
    for (const t of alle) assert.equal(t.y, (new Date(t.datum + 'T12:00:00Z').getUTCDay() + 6) % 7);
    assert.equal(k.tage.size, 1); assert.deepEqual(k.tage.get(j + '-05-04'), { n: 2, luzid: true }); }
});
test('Glatte Skala', () => assert.deepEqual([0, .14, 1, 3, 37, 210].map(T.rund), [1, .2, 1, 5, 50, 500]));
test('Verlauf: 7-Tage-Schnitt, Lücken, Monate', () => {
  const l = [e('2026-01-01', 'nicht', { klarheit: 2 }), e('2026-01-08', 'luzid', { klarheit: 4, kontrolle: 6 }), e('2026-01-08', 'nicht', { woerter: 40 })];
  const v = T.verlauf(l, 'traeume', 'alles', '2026-01-10'); assert.equal(v.punkte.length, 10); assert.equal(v.punkte[0].wert, 1); assert.equal(v.punkte[6].wert, 1 / 7); assert.equal(v.punkte[7].wert, 2 / 7); assert.equal(v.punkte[7].roh, 2); assert.equal(v.schnitt, .3);
  assert.deepEqual(T.verlauf(l, 'klarheit', 7, '2026-01-10').punkte.map(p => p.wert), [2, 2, 2, 2, 4, 4, 4]);
  assert.equal(T.verlauf(l, 'woerter', 'alles', '2026-01-10').punkte[7].wert, 25); assert.equal(T.verlauf(l, 'kontrolle', 'alles', '2026-01-10').punkte[0].wert, null);
  const lang = T.verlauf([e('2024-01-15'), ...l], 'traeume', 'alles', '2026-01-10'); assert.ok(lang.monatlich); assert.equal(lang.punkte.length, 25); assert.equal(lang.punkte[0].wert, 1 / 17); assert.equal(lang.punkte.at(-1).wert, .3);
  assert.deepEqual(T.verlauf([], 'traeume', 7, '2026-01-10').punkte, []);
});
