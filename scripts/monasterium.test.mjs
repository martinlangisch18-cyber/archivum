import test from 'node:test';
import assert from 'node:assert/strict';
import {TUEREN,szene,vorschlag,ico} from '../js/bilder.js';
import {readFile} from 'node:fs/promises';
const lade = f => readFile(new URL('../'+f,import.meta.url));
test('Bisherige Bildnummern bleiben gleich',()=>{
 'see treppe wald haus berge flur bruecke turm bibliothek gleise garten sterne'.split(' ').forEach((name,i)=>assert.equal(szene(i),'img/tuer-'+name+'.webp'));
});
test('Bildvorschläge und manuelle Auswahl',()=>{
 assert.equal(TUEREN.length,24);
 for (const [name,n] of [['Grundschule',15],['Küche',17],['Supermarkt',18],['Restaurant',19],['Alte Wohnung',20],['Wald',2]]) assert.equal(vorschlag(name),n);
 assert.equal(vorschlag('Unbekannt'),undefined);
 assert.ok(ico('galerie').includes('rect'));
});
test('Gemälde, Dekor und Icons liegen in der App',async()=>{
 const namen=TUEREN.map((_,i)=>szene(i));
 assert.equal(new Set(namen).size,24);
 for(const f of [...namen,...['wand','rahmen','regal','saal'].map(n=>'img/'+n+'.webp')]) assert.equal((await lade(f)).toString('ascii',8,12),'WEBP');
 for(const n of [180,192,512]){const data=await lade('icons/'+n+'.png');assert.equal(data.readUInt32BE(16),n);assert.equal(data.readUInt32BE(20),n)}
});
