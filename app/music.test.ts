import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from './catalog.ts';
import {chartChords, guitarShape,isChord,isChordLine,parse,plainToChordPro,transpose} from './music.ts';
import {restore} from './storage.ts';

test('36 distinct pending songs, in the five brief categories',()=>{
  assert.equal(catalog.length,36);
  assert.equal(new Set(catalog.map(song=>song.title)).size,36);
  assert.deepEqual([...new Set(catalog.map(song=>song.category))].map(category=>catalog.filter(song=>song.category===category).length),[4,7,5,2,18]);
  assert.ok(catalog.every(song=>song.text===''));
});
test('transpose accidentals, inversions and extensions without modifying suffixes',()=>{
  const cases:[string,number,string,boolean?][]=[
    ['Bbmaj7/D',2,'Cmaj7/E'],['F#m7b5/C#',-2,'Em7b5/B'],
    ['C7(#9)/E',1,'C#7(#9)/F'],['C6/9/E',1,'Db6/9/F',true],
    ['E♭sus4/B♭',2,'Fsus4/C'],['G♯add9',2,'A♯add9',false],['Cb',1,'C'],
    ['G#13',12,'G#13'],['Cdim7',-1,'Bdim7'],['C#',1,'D'],['Cø7/Eb',1,'C#ø7/E']
  ];
  for(const [input,delta,expected,flat] of cases) assert.equal(transpose(input,delta,flat),expected,input);
  for(const chord of ['C','F#m7','Ebmaj7/Bb','Ab13','C7(b9)/G']) {
    const flats=chord.includes('b')&&!chord.includes('(b');
    assert.equal(transpose(transpose(chord,5,flats),-5,flats),chord);
  }
  assert.equal(isChord('Coro'),false);
});
test('plain import preserves offsets and ChordPro section markup',()=>{
  assert.equal(plainToChordPro('G         D\nHoy camino al mar\nEm    C'), '[G]Hoy camino[D] al mar\n[Em]      [C]');
  assert.deepEqual(parse('{title: Demo}\n{soc: Coro}\n[G]Hola\n{eoc}').map(item=>item.kind),['hidden','section','line','hidden']);
  assert.deepEqual(chartChords('[G]hola [Coro]\n[G]adiós [Em7b5]'),['G','Em7b5']);
  assert.equal(guitarShape('A♯m'),'x13321');
});
test('invalid backup data is rejected before it can be stored',()=>{
  const valid={version:1,songs:catalog,favorites:[],lists:[],recent:[],prefs:{},dark:false};
  assert.equal(restore(JSON.stringify(valid)).songs.length,36);
  assert.throws(()=>restore(JSON.stringify({...valid,songs:[catalog[0],catalog[0]]})));
  assert.throws(()=>restore(JSON.stringify({...valid,lists:[{id:'x',name:'Lista',songs:['missing']}]})));
  assert.throws(()=>restore(JSON.stringify({...valid,prefs:{[catalog[0].id]:{shift:25,font:20,speed:15}}})));
});

test('starter charts fill older empty entries while preserving personal charts',async()=>{
  const {withStarterCharts}=await import('./storage.ts');
  const existing={...catalog[1],text:'[G]Mi versión'};
  const retired=catalog[0];
  const book={version:1 as const,songs:[retired,catalog[2],existing],favorites:[retired.id,existing.id],lists:[{id:'set',name:'Lista',songs:[retired.id,existing.id]}],recent:[retired.id],prefs:{},dark:true};
  const updated=withStarterCharts(book);
  const {default:previous}=await import('./previous-arrangements.json',{with:{type:'json'}});
  const old=previous.find(entry=>entry.id===existing.id)!;
  assert.notEqual(withStarterCharts({...book,songs:[{...existing,text:old.text}]}).songs[0].text,old.text);
  assert.ok(updated.songs[0].text.length>0);
  assert.equal(updated.songs[1],existing);
  assert.ok(!updated.songs.some(song=>song.id===retired.id));
  assert.deepEqual(updated.favorites,[existing.id]);
  assert.deepEqual(updated.lists[0].songs,[existing.id]);
  assert.equal(updated.recent.length,0);
  const custom={...retired,text:'[G]Mi letra personal'};
  assert.equal(withStarterCharts({...book,songs:[custom,existing]}).songs[0],custom);
});


test('the published 30-song repertoire contains sung lyrics',async()=>{
  const {default:songs}=await import('./repertoire.json',{with:{type:'json'}});
  assert.equal(songs.length,30);
  for (const song of songs) {
    assert.ok(parse(song.text).some(part=>part.kind==='line'&&!isChordLine(part.text)&&/\p{L}{2,}\s+\p{L}{2,}/u.test(part.text.replace(/\[[^\]]+\]/g,''))),song.title);
  }
});
