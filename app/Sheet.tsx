import {Fragment} from 'react';
import {guitarShape, isChord, isChordLine, parse, transpose} from './music.ts';
export function Sheet({text,shift=0,flats,font}: {text:string;shift?:number;flats?:boolean;font?:number}) {
  return <div className="sheet" style={{fontSize:font}}>
    {parse(text).map((line,index)=>{
      if (line.kind==='hidden') return null;
      if (line.kind==='section') return <h3 key={index}>{line.text}</h3>;
      if (line.kind==='tab') return <pre className="sheet-tab" key={index} tabIndex={0} aria-label="Tablatura">{line.text.replace(/\[([^\]\n]+)\]/g,(token,chord:string)=>isChord(chord)?transpose(chord,shift,flats).padEnd(chord.length):token)}</pre>;
      if (line.kind==='comment') return <p className="annotation" key={index}>{line.text}</p>;
      if (!line.text.trim()) return <div key={index} className="stanza-gap"/>;
      if (isChordLine(line.text)) return <div className="chord-progression" key={index}>
        {line.text.split(/(\[[^\]\n]+\])/g).map((part,i)=>i%2===1
          ? <b key={i} className="chord">{transpose(part.slice(1,-1),shift,flats)}</b>
          : part.trim() && <span key={i}>{part.trim()}</span>)}
      </div>;
      // A word stays together, including any chord placed inside it.
      const lyric=line.text.trimStart().replace(/^(?:\[[^\]\n]+\][ \t]*)+(?=\S)/,prefix=>{
        const chords=[...prefix.matchAll(/\[([^\]\n]+)\]/g)];
        return chords.every(match=>isChord(match[1]))?prefix.replace(/\s+/g,''):prefix;
      });
      const words=lyric.match(/(?:\[[^\]\n]*\]|[^\s[]|\[(?![^\]\n]*\]))+|[^\S\n]+/g)||[lyric];
      const hasChords = [...line.text.matchAll(/\[([^\]\n]+)\]/g)].some(match=>isChord(match[1]));
      return <div key={index} className={'lyric-line'+(hasChords?' has-chords':'')}>
        {words.map((word,i)=> {
          if (!word.trim()) return <Fragment key={i}>{'\u00a0'.repeat(word.length-1)+' '}</Fragment>;
          const parts=word.split(/((?:\[[^\]\n]+\])+)/g);
          const chordGroups=parts.map((part,j)=>j%2===1?[...part.matchAll(/\[([^\]\n]+)\]/g)].map(match=>match[1]):[]);
          return <span key={i} className="word">{parts.map((part,j)=>{
            if (j%2===0) return part;
            const chords=chordGroups[j];
            if (!chords.every(isChord)) return part;
            return <span key={j} className="syllable">
              <span className="chord">{chords.map(chord=>transpose(chord,shift,flats)).join('  ')}</span>
              <span>{parts[j+1] || '\u00a0'}</span>
            </span>;
          }).filter((_,j)=>!(j>0 && j%2===0 && chordGroups[j-1].every(isChord)))}</span>;
        })}
      </div>;
    })}
  </div>;
}
export function Diagram({chord}:{chord:string}) {
  const shape=guitarShape(chord);
  if (!shape) return <div className="diagram unavailable"><b>{chord}</b><small>Sin diagrama</small></div>;
  const marks=[...shape];
  const used=marks.map(Number).filter(value=>value>0);
  const start=Math.max(...used)>4?Math.min(...used):1;
  return <div className="diagram"><b>{chord}</b><svg viewBox="0 0 86 87" aria-label={`Digitación de ${chord}, sexta a primera cuerda: ${marks.join(', ')}`} role="img">
    {start>1 && <text x="1" y="30">{start}</text>}
    {Array.from({length:5},(_,i)=><line key={i} x1="20" x2="75" y1={19+i*15} y2={19+i*15} strokeWidth={i===0&&start===1?3:1}/>)}
    {marks.map((fret,i)=><g key={i}>
      <line x1={20+i*11} x2={20+i*11} y1="19" y2="79"/>
      {fret==='x'||fret==='0'?<text x={20+i*11} y="13" textAnchor="middle">{fret==='x'?'×':'○'}</text>:<circle cx={20+i*11} cy={26.5+(Number(fret)-start)*15} r="3.9"/>}
    </g>)}
  </svg></div>;
}
