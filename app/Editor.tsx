import {useState, type FormEvent} from 'react';
import {categories,type Song} from './catalog.ts';
import {plainToChordPro} from './music.ts';
import {Sheet} from './Sheet.tsx';
const sample = '{start_of_verse}\n[G]Hoy camino junto al [D]mar\n[Em]Con mi guitarra y ganas de [C]cantar\n{end_of_verse}';
export function Editor({song,onSave,onClose}:{song:Song;onSave:(song:Song)=>void;onClose:()=>void}) {
  const [draft,setDraft]=useState(song);
  const [error,setError]=useState('');
  const [format,setFormat]=useState<'chordpro'|'plain'>('chordpro');
  const update=<K extends keyof Song,>(field:K,value:Song[K])=>setDraft(current=>({...current,[field]:value}));
  const preview=format==='plain'?plainToChordPro(draft.text):draft.text;
  function submit(event:FormEvent) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.category.trim()) {setError('Escribe un título y una categoría.');return;}
    if (draft.url && !/^https?:\/\//i.test(draft.url)) {setError('La fuente debe comenzar con https:// o http://.');return;}
    onSave({...draft,title:draft.title.trim(),category:draft.category.trim(),key:draft.key.trim(),text:preview,original:draft.original||draft.text});
  }
  return <form onSubmit={submit} className="editor">
    <div className="editor-heading"><div><p className="eyebrow">CUADERNO DE MÚSICA</p><h1>{song.id?'Editar canción':'Nueva canción'}</h1></div><button type="button" onClick={onClose}>Cerrar</button></div>
    <div className="form-grid">
      <label>Título<input required value={draft.title} onChange={e=>update('title',e.target.value)}/></label>
      <label>Artista / versión<input value={draft.artist} onChange={e=>update('artist',e.target.value)}/></label>
      <label>Categoría<input required list="categories" value={draft.category} onChange={e=>update('category',e.target.value)}/><datalist id="categories">{categories.map(group=><option key={group} value={group}/>)}</datalist></label>
      <label>Idioma<select value={draft.language} onChange={e=>update('language',e.target.value as Song['language'])}><option value="es">Español</option><option value="en">Inglés</option></select></label>
      <label>Tono de las posiciones<input placeholder="Am" value={draft.key} onChange={e=>update('key',e.target.value)}/></label>
      <label>Cejilla original<input type="number" min="0" max="12" required value={draft.capo} onChange={e=>update('capo',Number(e.target.value))}/></label>
      <label>Afinación<input placeholder="E A D G B E" value={draft.tuning} onChange={e=>update('tuning',e.target.value)}/></label>
      <label>Tempo (BPM)<input type="number" min="1" max="400" value={draft.tempo} onChange={e=>update('tempo',e.target.value)}/></label>
      <label>Rasgueo o arpegio<input value={draft.rhythm} onChange={e=>update('rhythm',e.target.value)}/></label>
      <label>Enlace a la fuente<input type="url" value={draft.url} onChange={e=>update('url',e.target.value)}/></label>
      <label className="span">Notas de la versión<textarea rows={2} value={draft.notes} onChange={e=>update('notes',e.target.value)}/></label>
    </div>
    <div className="editor-columns">
      <div>
        <label>Formato<select value={format} onChange={e=>setFormat(e.target.value as typeof format)}><option value="chordpro">ChordPro</option><option value="plain">Texto con acordes arriba</option></select></label>
        <label>Letra y acordes<textarea className="code" rows={12} spellCheck={false} value={draft.text} placeholder="[G]Hoy camino junto al [D]mar" onChange={e=>update('text',e.target.value)}/></label>
        <div className="actions">
          <label className="button file">Importar archivo<input type="file" aria-label="Importar archivo" accept=".txt,.cho,.pro,.chordpro,.crd,.chopro,.chopro,text/plain" onChange={async e=>{
            const file=e.target.files?.[0];e.target.value='';
            if (!file) return;
            try {
              if(file.size>2_000_000) throw Error('El archivo debe pesar menos de 2 MB.');
              const raw=(await file.text()).replace(/^\uFEFF/,'');
              if (!raw.trim() || raw.includes('\0') || raw.includes('\uFFFD')) throw Error('Selecciona un archivo de texto UTF-8 con contenido.');
              const metadata=(names:string)=>raw.match(new RegExp('^\\{(?:'+names+'):\\s*(.*)\\}$','im'))?.[1]?.trim();
              const capo=metadata('capo');
              setDraft(current=>({...current,text:raw,original:raw,title:current.title||metadata('title|t')||'',artist:current.artist||metadata('artist|subtitle|st')||'',key:current.key||metadata('key')||'',capo:capo&&/^(?:[0-9]|1[0-2])$/.test(capo)?Number(capo):current.capo}));
              setFormat(/\.txt$/i.test(file.name)&&!/[{[]/.test(raw)?'plain':'chordpro');
              setError('');
            } catch (failure) {setError(failure instanceof Error?failure.message:'No se pudo leer el archivo.');}
          }}/></label>
          {!draft.text && <button type="button" onClick={()=>{update('text',sample);setFormat('chordpro');}}>Cargar ejemplo</button>}
        </div>
        {draft.original && <details><summary>Texto original</summary><pre>{draft.original}</pre></details>}
      </div>
      <div className="preview"><h2>Vista previa</h2>{preview.trim()?<Sheet text={preview}/>:<p className="muted">La letra y los acordes aparecerán aquí.</p>}</div>
    </div>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="actions save"><button type="submit" className="primary">Guardar canción</button><button type="button" onClick={onClose}>Cancelar</button></div>
  </form>;
}
