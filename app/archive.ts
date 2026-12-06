import {unzipSync} from 'fflate';
import {catalog,type Song} from './catalog.ts';
import {isChord,plainToChordPro} from './music.ts';

const normalize = (value:string) => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const section = /^(?:intro(?:ducción)?|instrumental|vers[eo]|estrofa|coro|estribillo|puente|bridge|chorus|solo|outro|final|refr[aã]o|primeira parte|segunda parte|primera parte|segunda parte|pré-refrão)(?:\s+\d+)?$/i;
const chordToken = (value:string) => value.replace('º','°');
const inlineChord = (value:string) => {
  const chord=chordToken(value);
  return isChord(chord) && (chord.length>1 || /^[BCDEFG]$/.test(chord)) ? '['+chord+']' : value;
};

function convert(raw:string) {
  const normalized = raw.replace(/\r/g,'');
  const lines = normalized.split('\n');
  const markdownTitle = lines.findIndex(line=>/^##\s/.test(line));
  const start = normalized.startsWith('# ') && markdownTitle>=0 ? markdownTitle+1 : 0;
  const clean = lines.slice(start).map(line => {
    if (/^##\s+comments/i.test(line)) return null;
    if (/^\s*(?:URL:|Published:|\*\*(?:Género|Capo)|Tom:|Tonalidad:|Cejilla:|\{(?:title|artist):)/i.test(line)) return '';
    const label=line.trim().match(/^\[([^\]]+)\]$|^\*\*([^*]+):?\*\*$/);
    const name=(label?.[1]||label?.[2]||'').replace(/:$/,'');
    if(section.test(name)) return '{comment: '+name+'}';
    return line.replace(/\*\*([^*]+)\*\*/g,'$1')
      .replace(/(^|\s)([A-G][#b]?[^\s]*?º)(?=\s|$)/g,(_,space:string,chord:string)=>space+chordToken(chord));
  });
  const comments=clean.indexOf(null);
  const body=(comments<0?clean:clean.slice(0,comments)).filter((line):line is string=>line!==null);
  // Preserve stacked chord columns and ignore blank lines introduced between a chord row and its lyric.
  const plain=body.filter((line,index) => {
    if (line.trim() || !body[index-1]?.trim() || !body[index+1]?.trim()) return true;
    return !body[index-1].trim().split(/\s+/).every(isChord);
  });
  return plainToChordPro(plain.join('\n')).split('\n').map(line=>{
    if (/^[{#]/.test(line.trim())) return line;
    const tab = /(?:[EADGBe]|[1-6])\|[-0-9xXhHpPbBrRsS~^/\\()\s]+\|/g;
    const tabs=[...line.matchAll(tab)];
    if (tabs.length && line.length<180) return line;
    if (tabs.length) line=line.replace(tab,' ').replace(/ {2,}/g,' ').trim();
    if (/\[([^\]]+)\]/g.test(line) && [...line.matchAll(/\[([^\]]+)\]/g)].some(match=>isChord(match[1]))) return line;
    // Long single lines and collapsed web excerpts sometimes retain inline chord tokens.
    if (line.length<180 && line.trim().split(/\s+/).filter(word=>inlineChord(word)!==word).length<2) return line;
    return line.replace(/\S+/g,inlineChord);
  }).join('\n').trim();
}

export function readSongArchive(bytes:Uint8Array): Song[] {
  if(bytes.byteLength>2_000_000) throw Error('El ZIP debe pesar menos de 2 MB.');
  let total=0;
  const entries = unzipSync(bytes,{filter:entry=>{
    const file=entry.name.split('/').at(-1)||'';
    if(!/^\d+ - .+\.md$/i.test(file)) return false;
    total+=entry.originalSize;
    if(total>2_000_000) throw Error('El contenido del ZIP supera los 2 MB.');
    return true;
  }});
  const decoder=new TextDecoder('utf-8',{fatal:true});
  const imported=new Map<string,Song>();
  for (const bytes of Object.values(entries)) {
    const original=decoder.decode(bytes).replace(/^\uFEFF/,'');
    const title=original.match(/^# ([^\r\n]+)/)?.[1];
    const song=catalog.find(item=>title&&normalize(item.title)===normalize(title));
    const chart=original.match(/^```[^\n]*\n([\s\S]*?)^```\s*$/m)?.[1];
    if(!song || !chart?.trim()) throw Error('No se reconoció una de las fichas del ZIP.');
    if(imported.has(song.id)) throw Error('El ZIP contiene una canción duplicada: '+song.title);
    const metadata=(name:string)=>original.match(new RegExp('^\\*\\*'+name+':\\*\\* *([^\\r\\n]+)','m'))?.[1].trim()||'';
    const key=metadata('Tonalidad');
    const capo=metadata('Capo');
    const url=metadata('Fuente');
    const text=convert(chart);
    if(!text) throw Error('La ficha está vacía: '+song.title);
    imported.set(song.id,{...song,text,original,
      artist:song.artist==='Artista por confirmar'?metadata('Artista')||song.artist:song.artist,
      notes:song.artist==='Artista por confirmar'&&metadata('Artista')?'':song.notes,
      key:isChord(key)?key:'',
      capo:/^(?:[0-9]|1[0-2])$/.test(capo)?Number(capo):0,
      url:/^https?:\/\//i.test(url)?url:''});
  }
  if (!imported.size) throw Error('El ZIP no contiene fichas de canciones compatibles.');
  return [...imported.values()];
}
