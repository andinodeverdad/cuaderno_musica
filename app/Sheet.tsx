import {Fragment} from 'react';
import {guitarShape, isChord, parse, transpose} from './music.ts';
export function Sheet({text,shift=0,flats,font}: {text:string;shift?:number;flats?:boolean;font?:number}) {
  return <div className="sheet" style={{fontSize:font}}>
    {parse(text).map((line,index)=>{
      if (line.kind==='hidden') return null;
      if (line.kind==='section') return <h3 key={index}>{line.text}</h3>;
      if (line.kind==='tab') return <pre className="sheet-tab" key={index}>{line.text.replace(/\[([^\]\n]+)\]/g,(token,chord:string)=>isChord(chord)?transpose(chord,shift,flats).padEnd(chord.length):token)}</pre>;
      if (line.kind==='comment') return <p className="annotation" key={index}>{line.text}</p>;
      if (!line.text.trim()) return <div key={index} className="stanza-gap"/>;
      // A word stays together, including any chord placed inside it.
      const words = line.text.match(/(?:\[[^\]\n]*\]|[^\s[]|\[(?![^\]\n]*\]))+|[^\S\n]+/g) || [line.text];
      const hasChords = [...line.text.matchAll(/\[([^\]\n]+)\]/g)].some(match=>isChord(match[1]));
      return <div key={index} className={'lyric-line'+(hasChords?' has-chords':'')}>
        {words.map((word,i)=> {
          if (!word.trim()) return <Fragment key={i}>{'\u00a0'.repeat(word.length-1)+' '}</Fragment>;
          const parts = word.split(/(\[[^\]\n]+\])/g);
          return <span key={i} className="word">{parts.map((part,j)=>{
            if (j%2===0) return part;
            const chord=part.slice(1,-1);
            if (!isChord(chord)) return part;
            return <span key={j} className="syllable"><span className="chord">{transpose(chord,shift,flats)}</span><span>{parts[j+1] || '\u00a0'}</span></span>;
          }).filter((_,j)=>!(j>0 && j%2===0 && isChord(parts[j-1].slice(1,-1))))}</span>;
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
