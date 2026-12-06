import type {Song} from './catalog.ts';
import repertoire from './repertoire.json' with {type:'json'};
import previousArrangements from './previous-arrangements.json' with {type:'json'};
export type Preferences = { shift:number; font:number; speed:number; flats?:boolean; capo?:number };
export type Setlist = {id:string; name:string; songs:string[]};
export type Book = {version:1; songs:Song[]; favorites:string[]; lists:Setlist[]; recent:string[]; prefs:Record<string,Preferences>; dark:boolean};
export const defaults: Preferences = {shift:0,font:23,speed:24};
const storageKey = 'cuaderno-de-musica-v1';
const fresh:Book = {version:1,songs:repertoire as Song[],favorites:[],lists:[],recent:[],prefs:{},dark:false};
const stringList = (value:unknown):value is string[] => Array.isArray(value) && value.every(item=>typeof item==='string');
const record = (value:unknown):value is Record<string,unknown> => typeof value==='object' && value!==null && !Array.isArray(value);
const range = (value:unknown,min:number,max:number):value is number => typeof value==='number' && Number.isInteger(value) && value>=min && value<=max;
const fields = ['id','title','artist','category','key','tuning','tempo','rhythm','text','original','url','notes'];
export function restore(raw:string):Book {
  const value:unknown = JSON.parse(raw);
  if (!record(value) || value.version !== 1 || !Array.isArray(value.songs) || !value.songs.length ||
      !stringList(value.favorites) || !stringList(value.recent) || !Array.isArray(value.lists) ||
      !record(value.prefs) || typeof value.dark !== 'boolean') throw Error('Formato de respaldo no reconocido.');
  const ids = new Set<string>();
  for (const song of value.songs) {
    if (!record(song) || !fields.every(field=>typeof song[field]==='string') || typeof song.id!=='string' ||
        !song.id.trim() || typeof song.title!=='string' || !song.title.trim() || typeof song.category!=='string' || !song.category.trim() ||
        !['es','en'].includes(String(song.language)) || !range(song.capo,0,12) || ids.has(song.id)) throw Error('El respaldo contiene canciones inválidas o duplicadas.');
    ids.add(song.id);
  }
  const listIds = new Set<string>();
  for (const list of value.lists) {
    if (!record(list) || typeof list.id!=='string' || !list.id.trim() || listIds.has(list.id) || typeof list.name!=='string' ||
        !list.name.trim() || !stringList(list.songs) || list.songs.some(id=>!ids.has(id)) ||
        new Set(list.songs).size!==list.songs.length) throw Error('El respaldo contiene listas inválidas.');
    listIds.add(list.id);
  }
  for (const [id,pref] of Object.entries(value.prefs)) {
    if (!ids.has(id) || !record(pref) || !range(pref.shift,-24,24) || !range(pref.font,16,50) || !range(pref.speed,5,100) ||
        (pref.flats!==undefined && typeof pref.flats!=='boolean') || (pref.capo!==undefined && !range(pref.capo,0,12))) throw Error('El respaldo contiene ajustes inválidos.');
  }
  if ([...value.favorites,...value.recent].some(id=>!ids.has(id))) throw Error('El respaldo hace referencia a canciones que faltan.');
  return value as unknown as Book;
}
const starterSongs = new Map(fresh.songs.map(song=>[song.id,song]));
const previousCharts = new Map(previousArrangements.map(chart=>[chart.id,chart]));

function isPreviousChart(song:Song) {
  const previous=previousCharts.get(song.id);
  return previous?.text===song.text || previous?.additionalTexts?.includes(song.text);
}

export function isRetiredChart(song:Song) {
  return previousCharts.get(song.id)?.retired===true && (!song.text.trim() || isPreviousChart(song));
}

export function withStarterCharts(book:Book):Book {
  const songs=book.songs.filter(song=>!isRetiredChart(song)).map(song=>{
    const starter=starterSongs.get(song.id);
    if (!starter) return song;
    if (isPreviousChart(song)) return {...song,text:starter.text,key:song.key||starter.key};
    if (song.text.trim()) return song;
    const unconfirmed=song.artist==='Artista por confirmar';
    return {...song,text:starter.text,original:song.original||starter.original,
      artist:unconfirmed?starter.artist:song.artist,
      notes:unconfirmed&&song.notes==='Artista y versión por confirmar'?starter.notes:song.notes,
      key:song.key||starter.key,capo:song.capo||starter.capo,url:song.url||starter.url};
  });
  const ids=new Set(songs.map(song=>song.id));
  return {...book,songs:songs.length?songs:fresh.songs,
    favorites:book.favorites.filter(id=>ids.has(id)),
    recent:book.recent.filter(id=>ids.has(id)),
    prefs:Object.fromEntries(Object.entries(book.prefs).filter(([id])=>ids.has(id))),
    lists:book.lists.map(list=>({...list,songs:list.songs.filter(id=>ids.has(id))}))};
}

export function load():Book {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? withStarterCharts(restore(saved)) : fresh;
  } catch { return fresh; }
}
export function persist(book:Book) { localStorage.setItem(storageKey,JSON.stringify(book)); }
export function backup(book:Book) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href=url;
  link.download='cuaderno-de-musica.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
