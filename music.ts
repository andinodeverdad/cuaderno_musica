const sharps = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const flats = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const chordPattern = /^([A-G][#b♯♭]{0,2})((?:maj|min|dom|sus|add|dim|aug|no|m|M|Δ|ø|°|[0-9#b♯♭()+/−-])*)(?:\/([A-G][#b♯♭]{0,2}))?$/;
export function isChord(value: string) { return chordPattern.test(value); }
function move(note: string, shift: number, preferFlats: boolean) {
  const base = sharps.indexOf(note[0]);
  const accidental = Array.from(note.slice(1)).reduce((sum, char) => sum + ('#♯'.includes(char) ? 1 : -1), 0);
  const scale = preferFlats ? flats : sharps;
  const result = scale[((base + accidental + shift) % 12 + 12) % 12];
  return /[♯♭]/.test(note) ? result : result.replace('♯','#').replace('♭','b');
}
export function transpose(chord: string, shift: number, preferFlats = /[b♭]/.test(chord.slice(1,2))) {
  const match = chord.match(chordPattern);
  if (!match || shift % 12 === 0) return chord;
  const [,root,suffix,bass] = match;
  return move(root, shift, preferFlats) + suffix + (bass ? '/' + move(bass, shift, preferFlats) : '');
}
const directives: Record<string,string> = {sov:'Verso',start_of_verse:'Verso',soc:'Estribillo',start_of_chorus:'Estribillo',sob:'Puente',start_of_bridge:'Puente',sot:'Tablatura',start_of_tab:'Tablatura',sog:'Instrumental',start_of_grid:'Instrumental'};
export function parse(text: string) {
  return text.replace(/\r/g,'').split('\n').map(line => {
    const directive = line.trim().match(/^\{([\w-]+)(?::\s*(.*))?\}$/);
    if (!directive) return {kind:'line',text:line};
    const [,name,value] = directive;
    if (name in directives) return {kind:'section',text:value || directives[name]};
    if (['comment','comment_italic','comment_box','c','ci','cb'].includes(name)) return {kind:'comment',text:value || ''};
    return {kind:'hidden',text:''};
  });
}
export function plainToChordPro(text: string) {
  const lines = text.replace(/\r/g,'').replace(/\t/g,'    ').split('\n');
  const converted: string[] = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const tokens = [...line.matchAll(/\S+/g)];
    if (tokens.length && tokens.every(token => isChord(token[0]))) {
      const next = lines[index+1];
      const lyric = next && next.trim() && !/^[{[]/.test(next.trim()) && !next.trim().split(/\s+/).every(isChord) ? next : '';
      if (lyric) index++;
      const padded = lyric.padEnd(tokens.at(-1)!.index);
      let position = 0;
      converted.push(tokens.map(token => {
        const segment = padded.slice(position,token.index) + '[' + token[0] + ']';
        position = token.index;
        return segment;
      }).join('') + padded.slice(position));
    } else converted.push(line);
  }
  return converted.join('\n');
}
export function chartChords(text: string) {
  return [...new Set([...text.matchAll(/\[([^\]\n]+)\]/g)].map(match=>match[1]).filter(isChord))];
}
export const shapes: Record<string,string> = {
  C:'x32010', D:'xx0232', E:'022100', F:'133211', G:'320003', A:'x02220', B:'x24442',
  Cm:'x35543', Dm:'xx0231', Em:'022000', Fm:'133111', Gm:'355333', Am:'x02210', Bm:'x24432',
  C7:'x32310', D7:'xx0212', E7:'020100', F7:'131211', G7:'320001', A7:'x02020', B7:'x21202',
  Cmaj7:'x32000', Dmaj7:'xx0222', Emaj7:'021100', Fmaj7:'xx3210', Gmaj7:'320002', Amaj7:'x02120',
  Am7:'x02010', Dm7:'xx0211', Em7:'020000', Bm7:'x24232', Gm7:'353333',
  Cadd9:'x32033', Dsus4:'xx0233', Asus4:'x02230', Esus4:'022200', 'D/F#':'200232', 'G/B':'x20003', 'C/G':'332010', 'Am/G':'302210',
  'C#':'x46664', 'Eb':'x68886', 'F#':'244322', 'Ab':'466544', 'Bb':'x13331',
  'C#m':'x46654', 'Ebm':'x68876', 'F#m':'244222', 'Abm':'466444', 'Bbm':'x13321'
};
export function guitarShape(chord: string) {
  const normalized = chord.replaceAll('♯','#').replaceAll('♭','b');
  const enharmonic: Record<string,string> = {Db:'C#','D#':'Eb',Gb:'F#','G#':'Ab','A#':'Bb'};
  return shapes[normalized] || shapes[normalized.replace(/^[A-G][#b]/, note => enharmonic[note] || note)];
}
