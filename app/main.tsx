import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {blankSong,categories,type Song} from './catalog.ts';
import {backup,defaults,load,persist,restore,isRetiredChart,withStarterCharts,type Book,type Preferences} from './storage.ts';
import {chartChords,isChordLine,parse,transpose} from './music.ts';
import {Diagram,Sheet} from './Sheet.tsx';
import {Editor} from './Editor.tsx';
import './style.css';

const svgPaths:Record<string,ReactNode> = {
  book:<><path d="M3 5h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H3z"/><path d="M21 5h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z"/></>,
  music:<><path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></>,
  heart:<path d="M20.8 5.7a5 5 0 0 0-7.1 0L12 7.4l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.2a5 5 0 0 0 0-7.1Z"/>,
  list:<><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></>,
  moon:<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>,
  sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></>,
  edit:<><path d="m15 5 4 4M4 20l4-.7L20 7l-4-4L4 15z"/></>,
  arrow:<path d="m9 5 7 7-7 7"/>,
  plus:<path d="M12 5v14M5 12h14"/>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m9 3-.7 3-2.6 1.5-3-.8-1 2 2 2.4v2.8l-2 2.4 1 2 3-.8 2.6 1.5.7 3h2.4l.8-3 2.6-1.5 3 .8 1-2-2-2.4v-2.8l2-2.4-1-2-3 .8L12.2 6l-.8-3z" transform="translate(2 0)"/></>,
  play:<path d="m8 5 12 7-12 7z"/>,
  check:<path d="m5 12 4 4L19 6"/>
};
function Icon({name}:{name:string}) {return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{svgPaths[name]}</svg>;}
const normalize=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const alphabet=(a:Song,b:Song)=>a.title.localeCompare(b.title,'es');
function extractTabs(original:string) {
  const row=/(?:^|\s)((?:[EADGBe]|[1-6])\|[-0-9xXhHpPbBrRsS~^/\\() ]{3,}(?:\|(?=\s|$)|(?=$)))/gm;
  const lines=[...original.matchAll(row)].map(match=>match[1]);
  return lines.length>=3?lines.join('\n'):'';
}
function SongPage({song,pref,update,performance,setPerformance,edit,favorite,toggleFavorite,lists,addToList,navigate,onPlayed}:{song:Song;pref:Preferences;update:(p:Partial<Preferences>)=>void;performance:boolean;setPerformance:(p:boolean)=>void;edit:()=>void;favorite:boolean;toggleFavorite:()=>void;lists:Book['lists'];addToList:(id:string)=>void;navigate:(delta:number)=>void;onPlayed:()=>void}) {
  const [rolling,setRolling]=useState(false);
  const [keepAwake,setKeepAwake]=useState(false);
  const [notice,setNotice]=useState('');
  const [showOptions,setShowOptions]=useState(false);
  const area=useRef<HTMLDivElement>(null);
  const lyricsSection=useRef<HTMLDivElement>(null);
  const tabsSection=useRef<HTMLElement>(null);
  function showSection(section:HTMLElement|null) {
    setRolling(false);
    section?.focus({preventScroll:true});
    section?.scrollIntoView({block:'start'});
  }
  const speed=useRef(pref.speed);
  speed.current=pref.speed;
  const capo=pref.capo??song.capo;
  const flatPreference=pref.flats??(/[b♭]/.test(song.key.slice(1,2))||undefined);
  const key=transpose(song.key,pref.shift,flatPreference);
  const sound=transpose(song.key,pref.shift+capo,flatPreference);
  const chart=parse(song.text);
  const hasInlineTabs=chart.some(part=>part.kind==='tab');
  const hasLyrics=chart.some(part=>part.kind==='line'&&part.text.trim()&&!isChordLine(part.text));
  const tabs=hasInlineTabs?'':extractTabs(song.original);
  const hasTabs=hasInlineTabs||Boolean(tabs);
  function showTabs() {
    if (hasInlineTabs) showSection(lyricsSection.current?.querySelector('.sheet-tab')||null);
    else showSection(tabsSection.current);
  }
  const chords=[...new Set(chartChords(song.text).map(chord=>transpose(chord,pref.shift,flatPreference)))];
  useEffect(()=>{
    if (!rolling) return;
    const container=area.current;
    if (!container) return;
    let frame:number;
    let last=0;
    let remainder=0;
    const tick=(time:number)=>{
      if(last) {
        remainder+=Math.min(time-last,80)*speed.current/1000;
        const pixels=Math.floor(remainder);
        if (pixels) {container.scrollTop+=pixels;remainder-=pixels;}
      }
      last=time;
      if(container.scrollTop+container.clientHeight>=container.scrollHeight-1) {setRolling(false);return;}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[rolling]);
  useEffect(()=>{
    if (!keepAwake || !performance) return;
    let active=true;
    let lock:WakeLockSentinel|undefined;
    let requesting=false;
    const acquire=async()=>{
      if (!active || requesting || (lock&&!lock.released) || document.visibilityState!=='visible') return;
      requesting=true;
      try {
        if (!navigator.wakeLock) throw Error();
        const result=await navigator.wakeLock.request('screen');
        if (active) {lock=result;setNotice('');} else await result.release();
      } catch { if(active) {setNotice('Este navegador no pudo mantener la pantalla activa.');setKeepAwake(false);} }
      finally {requesting=false;}
    };
    void acquire();
    document.addEventListener('visibilitychange',acquire);
    return ()=>{active=false;document.removeEventListener('visibilitychange',acquire);void lock?.release();};
  },[keepAwake,performance]);
  useEffect(()=>{
    const handle=(event:KeyboardEvent)=>{
      if (event.key==='Escape' && performance && !document.fullscreenElement) {setRolling(false);setPerformance(false);}
    };
    window.addEventListener('keydown',handle);
    return ()=>window.removeEventListener('keydown',handle);
  },[performance,setPerformance]);
  async function toggleFullscreen() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {setNotice('Pantalla completa no disponible en este navegador.');}
  }
  function togglePerformance() {
    setRolling(false);
    setPerformance(!performance);
    if(performance && document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
    if(!performance) onPlayed();
  }
  return <section className={'song-view'+(performance?' performance':'')} aria-label={song.title}>
    {song.text.trim() && <div className="reading-bar">
      <div className="actions">
        <button className="primary" onClick={togglePerformance}>{performance?'Salir de tocar':<><Icon name="play"/> Tocar</>}</button>
        <button onClick={()=>setRolling(!rolling)}>{rolling?'Pausar':'Auto-desplazar'}</button>
        <button onClick={()=>{setRolling(false);area.current?.scrollTo({top:0});}}>Inicio</button>
        <button aria-expanded={showOptions} onClick={()=>setShowOptions(!showOptions)}>Ajustes de lectura</button>
      </div>
      {showOptions && <div className="read-options">
        <label>Velocidad <input type="range" min="5" max="100" value={pref.speed} onChange={e=>update({speed:Number(e.target.value)})}/></label>
        <label>Tamaño <input type="range" min={performance?30:16} max="50" value={performance?Math.max(30,pref.font):pref.font} onChange={e=>update({font:Number(e.target.value)})}/></label>
        {performance && <><button onClick={toggleFullscreen}>Pantalla completa</button><label className="check"><input type="checkbox" checked={keepAwake} onChange={e=>{setNotice('');setKeepAwake(e.target.checked);}}/> Mantener pantalla activa</label></>}
      </div>}
      {notice && <p role="status" className="muted">{notice}</p>}
    </div>}
    <div ref={area} className="sheet-scroll" tabIndex={0} aria-label="Hoja de la canción">
      <div className="paper">
        <div className="song-top">
          <p className="eyebrow">{song.category}</p>
          {!performance && <div className="actions song-actions">
            <button className={'icon-button '+(favorite?'hearted':'')} aria-label="Favorita" aria-pressed={favorite} onClick={toggleFavorite}><Icon name="heart"/></button>
            <button className="icon-button" aria-label="Editar canción" onClick={edit}><Icon name="edit"/></button>
          </div>}
        </div>
        <h1>{song.title}</h1>
        {song.artist && <p className="artist">{song.artist}</p>}
        {hasTabs && hasLyrics && !performance && <nav className="actions song-sections" aria-label="Partes de la canción">
          <button onClick={()=>showSection(lyricsSection.current)}>Letra y acordes</button>
          <button onClick={showTabs}>Tablatura</button>
        </nav>}
        {!!song.text.trim() && <div className="song-meta">
          {key && <span><b>Posiciones</b> {key}</span>}{sound && <span><b>Tono real</b> {sound}</span>}
          <span><b>Cejilla</b> {capo||'Sin cejilla'}</span><span><b>Afinación</b> {song.tuning||'E A D G B E'}</span>
          {song.tempo && <span><b>Tempo</b> {song.tempo} BPM</span>}
          {song.rhythm && <span><b>Ritmo</b> {song.rhythm}</span>}
        </div>}
        {!!song.text.trim() && !performance && <>
          <div className="transpose actions">
            <span>Transposición</span><button disabled={pref.shift<=-24} aria-label="Bajar un semitono" onClick={()=>update({shift:pref.shift-1})}>−</button>
            <output aria-live="polite">{pref.shift>0?'+':''}{pref.shift}</output>
            <button disabled={pref.shift>=24} aria-label="Subir un semitono" onClick={()=>update({shift:pref.shift+1})}>+</button>
            <button onClick={()=>update({shift:0,flats:undefined,capo:undefined})}>Restablecer</button>
            <label>Cejilla <select aria-label="Cejilla" value={capo} onChange={e=>update({capo:Number(e.target.value)})}>{Array.from({length:13},(_,i)=><option key={i}>{i}</option>)}</select></label>
            <label>Alteraciones <select aria-label="Alteraciones" value={pref.flats===undefined?'auto':pref.flats?'flat':'sharp'} onChange={e=>update({flats:e.target.value==='auto'?undefined:e.target.value==='flat'})}><option value="auto">Auto</option><option value="sharp">♯</option><option value="flat">♭</option></select></label>
          </div>
          {!!chords.length && <details className="diagrams"><summary>Diagramas de acordes</summary><div>{chords.map(chord=><Diagram key={chord} chord={chord}/>)}</div></details>}
        </>}
        {song.text.trim()?<div ref={lyricsSection} tabIndex={-1} aria-label="Letra y acordes">
          <Sheet text={song.text} shift={pref.shift} flats={flatPreference} font={performance?Math.max(30,pref.font):pref.font}/>
        </div>:<div className="pending">
          <div className="pending-mark"><Icon name="music"/></div>
          <h2>Pendiente de importar</h2><p>Añade tu versión con letra y acordes para tenerla a mano al tocar.</p>
          <div className="actions reference-actions">
            <button className="primary" onClick={edit}><Icon name="plus"/> Importar letra y acordes</button>

          </div>
        </div>}
        {tabs && <section ref={tabsSection} tabIndex={-1} className="tabs" aria-label="Tablatura original">
          <h2>Tablatura original</h2><pre>{tabs}</pre>
        </section>}
        {!performance && <div className="sheet-end">
          {song.notes && <p className="annotation">{song.notes}</p>}

          <div className="actions">
            {!!song.text.trim() && <button onClick={()=>window.print()}>Imprimir hoja</button>}
            {!!lists.length && <select aria-label="Añadir a una lista" value="" onChange={e=>addToList(e.target.value)}>
              <option value="" disabled>Añadir a una lista</option>{lists.map(list=><option key={list.id} value={list.id} disabled={list.songs.includes(song.id)}>{list.name}</option>)}
            </select>}
          </div>
        </div>}
      </div>
    </div>
    <div className="song-nav"><button onClick={()=>navigate(-1)}>‹ Anterior</button><button onClick={()=>navigate(1)}>Siguiente ›</button></div>
  </section>;
}
function App(){
  const [book,setBook]=useState(load);
  const [selected,setSelected]=useState(()=>load().recent[0]||load().songs[0].id);
  const [mobileSong,setMobileSong]=useState(false);
  const [view,setView]=useState('library');
  const [query,setQuery]=useState('');
  const [sort,setSort]=useState('category');
  const [performance,setPerformance]=useState(false);
  const [draft,setDraft]=useState<Song|null>(null);
  const [settings,setSettings]=useState(false);
  const [status,setStatus]=useState('');
  const [offline,setOffline]=useState(false);
  const [newList,setNewList]=useState('');
  const settingsDialog=useRef<HTMLDialogElement>(null);
  const editorDialog=useRef<HTMLDialogElement>(null);
  const list=book.lists.find(item=>item.id===view);
  const song=book.songs.find(item=>item.id===selected)||book.songs[0];
  const pref=book.prefs[song.id]||defaults;
  function updateBook(change:(current:Book)=>Book) {
    const updated=change(book);
    try {persist(updated);setBook(updated);return true;}
    catch {setStatus('No se pudo guardar. Revisa el espacio disponible en el navegador.');return false;}
  }
  useEffect(()=>{
    document.documentElement.dataset.theme=book.dark?'dark':'light';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',book.dark?'#211e1a':'#f7f3eb');
  },[book.dark]);
  useEffect(()=>{
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(new URL('./sw.js',document.baseURI)).then(()=>navigator.serviceWorker.ready).then(()=>setOffline(true)).catch(()=>setOffline(false));
  },[]);
  useEffect(()=>{
    const dialog=settingsDialog.current;
    if (settings && dialog && !dialog.open) dialog.showModal();
    else if (!settings && dialog?.open) dialog.close();
  },[settings]);
  useEffect(()=>{
    const dialog=editorDialog.current;
    if (draft && dialog && !dialog.open) dialog.showModal();
    else if (!draft && dialog?.open) dialog.close();
  },[draft]);
  const available = list ? list.songs.map(id=>book.songs.find(item=>item.id===id)!).filter(Boolean)
    : view==='recent' ? book.recent.map(id=>book.songs.find(item=>item.id===id)!).filter(Boolean)
    : view==='favorites'?book.songs.filter(item=>book.favorites.includes(item.id)):book.songs;
  const filtered=available.filter(item=>normalize(item.title+' '+item.artist+' '+item.category).includes(normalize(query.trim())));
  const visible=sort==='alpha'&&!list&&view!=='recent'?[...filtered].sort(alphabet):filtered;
  const grouped=view==='library'&&sort==='category';
  const groups=grouped?[...new Set([...categories,...book.songs.map(item=>item.category)])].map(group=>({group,songs:visible.filter(item=>item.category===group)})).filter(entry=>entry.songs.length):[{group:'',songs:visible}];
  const order=grouped?groups.flatMap(entry=>entry.songs):visible;
  function recordPlayed(id:string) {
    updateBook(current=>({...current,recent:[id,...current.recent.filter(item=>item!==id)].slice(0,36)}));
  }
  function openSong(id:string) {setSelected(id);setMobileSong(true);recordPlayed(id);}
  function navigate(delta:number) {
    const path=order.some(item=>item.id===song.id)?order:book.songs;
    const index=path.findIndex(item=>item.id===song.id);
    openSong(path[(index+delta+path.length)%path.length].id);
  }
  function switchView(next:string) {setView(next);setQuery('');setMobileSong(false);}
  function reorder(id:string,delta:number) {
    if(!list) return;
    const items=[...list.songs];
    const index=items.indexOf(id);
    if(delta===0) items.splice(index,1);
    else [items[index],items[index+delta]]=[items[index+delta],items[index]];
    updateBook(current=>({...current,lists:current.lists.map(item=>item.id===list.id?{...item,songs:items}:item)}));
  }
  return <div className={'app'+(mobileSong?' mobile-song':'')+(performance?' playing':'')}>
    <header className="masthead">
      <button className="brand" onClick={()=>{setPerformance(false);switchView('library');}}><span className="brand-mark"><Icon name="book"/></span><span>Cuaderno de Música<small>GUITARRA Y VOZ</small></span></button>
      <div className="actions header-actions">
        <button className="icon-button" aria-label={book.dark?'Activar modo claro':'Activar modo oscuro'} onClick={()=>updateBook(current=>({...current,dark:!current.dark}))}><Icon name={book.dark?'sun':'moon'}/></button>
        {!performance && <button className="icon-button" aria-label="Configuración y respaldo" onClick={()=>{setStatus('');setSettings(true);}}><Icon name="settings"/></button>}
      </div>
    </header>
    <div className="workspace">
      <aside className="library" aria-label="Repertorio">
        <div className="library-top">
          <div className="library-title"><h2>Repertorio</h2><button className="icon-button new-song" aria-label="Nueva canción" onClick={()=>setDraft({...blankSong})}><Icon name="plus"/></button></div>
          <label className="search"><Icon name="search"/><input type="search" aria-label="Buscar canciones" placeholder="Buscar título o artista" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <nav className="filters" aria-label="Filtrar repertorio">
            {[['library','Todas'],['favorites','Favoritas'],['recent','Recientes'],['lists','Listas']].map(([id,label])=><button key={id} aria-pressed={view===id||(id==='lists'&&!!list)} onClick={()=>switchView(id)}>{label}</button>)}
          </nav>
          {view!=='lists' && <div className="list-controls"><span>{visible.length} {visible.length===1?'canción':'canciones'}</span>{!list&&view!=='recent'&&<select aria-label="Ordenar canciones" value={sort} onChange={e=>setSort(e.target.value)}><option value="category">Por categoría</option><option value="alpha">A–Z</option></select>}</div>}
        </div>
        <div className="library-scroll">
          {view==='lists' ? <>
            <form className="list-form actions" onSubmit={e=>{e.preventDefault();if(!newList.trim())return;const id=crypto.randomUUID();if(updateBook(current=>({...current,lists:[...current.lists,{id,name:newList.trim(),songs:[]}]}))){setNewList('');switchView(id);}}}>
              <input aria-label="Nombre de la lista" placeholder="Nombre de la lista" value={newList} onChange={e=>setNewList(e.target.value)}/><button type="submit" className="icon-button" aria-label="Crear lista"><Icon name="plus"/></button>
            </form>
            {book.lists.map(item=><button className="list-card" key={item.id} onClick={()=>switchView(item.id)}><Icon name="list"/><strong>{item.name}</strong><span>{item.songs.length}</span><Icon name="arrow"/></button>)}
          </>:<>
            {list && <div className="list-heading"><h3>{list.name}</h3><button onClick={()=>switchView('lists')}>Ver listas</button></div>}
            {!visible.length && <p className="empty-list">{query?'Sin resultados.':list?'Abre una canción y añádela a esta lista.':view==='favorites'?'Pulsa el corazón en una canción para guardarla aquí.':'Todavía no hay canciones recientes.'}</p>}
            {groups.map(({group,songs})=><div key={group}>
              {group && <h3 className="group-heading">{group}</h3>}
              {songs.map(item=><div className="song-item" key={item.id}>
                <button className="song-row" aria-current={item.id===song.id?'true':undefined} onClick={()=>openSong(item.id)}>
                  <span className="row-mark"><Icon name="music"/></span>
                  <span className="row-text"><strong>{item.title}</strong><small>{item.artist}{item.artist&&item.key?' · ':''}{item.key}</small><small className="row-status">{item.text.trim()?'Disponible':'Pendiente de importar'}</small></span>
                  {book.favorites.includes(item.id)&&<span className="hearted"><Icon name="heart"/></span>}<Icon name="arrow"/>
                </button>
                {list && <div className="reorder actions">
                  <button aria-label={`Subir ${item.title}`} disabled={list.songs[0]===item.id} onClick={()=>reorder(item.id,-1)}>↑</button>
                  <button aria-label={`Bajar ${item.title}`} disabled={list.songs.at(-1)===item.id} onClick={()=>reorder(item.id,1)}>↓</button>
                  <button aria-label={`Quitar ${item.title}`} onClick={()=>reorder(item.id,0)}>×</button>
                </div>}
              </div>)}
            </div>)}
          </>}
        </div>
      </aside>
      <main className="reader">
        {!performance && <button className="back" onClick={()=>setMobileSong(false)}>‹ Repertorio</button>}
        <SongPage key={song.id} song={song} pref={pref} update={values=>updateBook(current=>({...current,prefs:{...current.prefs,[song.id]:{...pref,...values}}}))}
          performance={performance} setPerformance={setPerformance} edit={()=>setDraft(song)} favorite={book.favorites.includes(song.id)}
          toggleFavorite={()=>updateBook(current=>({...current,favorites:current.favorites.includes(song.id)?current.favorites.filter(id=>id!==song.id):[...current.favorites,song.id]}))}
          lists={book.lists} addToList={id=>updateBook(current=>({...current,lists:current.lists.map(item=>item.id===id&&!item.songs.includes(song.id)?{...item,songs:[...item.songs,song.id]}:item)}))}
          navigate={navigate} onPlayed={()=>recordPlayed(song.id)}/>
      </main>
    </div>
    <dialog ref={editorDialog} onCancel={()=>setDraft(null)} aria-label="Editor de canciones">
      {draft && <Editor song={draft} onClose={()=>setDraft(null)} onSave={value=>{
        const saved={...value,id:value.id||crypto.randomUUID()};
        if(updateBook(current=>({...current,songs:value.id?current.songs.map(item=>item.id===saved.id?saved:item):[...current.songs,saved]}))){
          setSelected(saved.id);setMobileSong(true);setDraft(null);setStatus('');
        }
      }}/>}
      {draft&&status&&<p className="error" role="alert">{status}</p>}
    </dialog>
    <dialog className="settings-dialog" ref={settingsDialog} onCancel={()=>setSettings(false)} aria-label="Configuración y respaldo">
      <div className="editor-heading"><h2>Configuración</h2><button onClick={()=>setSettings(false)}>Cerrar</button></div>
      <p className="offline"><Icon name={offline?'check':'book'}/> {offline?'Disponible sin conexión':'Preparando el acceso sin conexión'}</p>
      <h3>Tu biblioteca</h3><p>Importa el ZIP del cancionero para cargar varias canciones a la vez. Las canciones y los ajustes se guardan en este navegador. Usa un respaldo para transferirlos a otro dispositivo.</p>
      <div className="actions">
        <label className="button primary file">Importar cancionero ZIP<input type="file" accept=".zip,application/zip" aria-label="Importar cancionero ZIP" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value='';
          if(!file)return;
          try {
            if(file.size>2_000_000) throw Error('El ZIP debe pesar menos de 2 MB.');
            const {readSongArchive}=await import('./archive.ts');
            const imported=readSongArchive(new Uint8Array(await file.arrayBuffer())).filter(song=>!isRetiredChart(song));
            if(updateBook(current=>{
              const byId=new Map(imported.map(item=>[item.id,item]));
              let count=0;
              const songs=current.songs.map(item=>{
                const entry=byId.get(item.id);
                byId.delete(item.id);
                if (!entry || item.text.trim()) return item;
                count++;
                return {...item,text:entry.text,original:entry.original,
                  artist:item.artist==='Artista por confirmar'?entry.artist:item.artist,
                  notes:item.notes==='Artista y versión por confirmar'&&entry.artist!=='Artista por confirmar'?'':item.notes,
                  key:item.key||entry.key,capo:item.capo||entry.capo,url:item.url||entry.url};
              });
              count+=byId.size;
              setStatus(`${count} canciones importadas. ${imported.length-count} ya tenían contenido.`);
              return {...current,songs:[...songs,...byId.values()]};
            })) return;
          } catch (failure){setStatus(failure instanceof Error?failure.message:'No se pudo importar el ZIP.');}
        }}/></label>
        <button onClick={()=>backup(book)}>Descargar respaldo</button>
        <label className="button file">Restaurar respaldo<input type="file" accept=".json,application/json" aria-label="Restaurar respaldo" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value='';
          if(!file)return;
          try {
            const restored=withStarterCharts(restore(await file.text()));
            if (!window.confirm('¿Reemplazar la biblioteca actual con este respaldo?')) return;
            if(updateBook(()=>restored)){setStatus('Respaldo restaurado.');setSelected(restored.songs[0].id);switchView('library');}
          } catch (failure){setStatus(failure instanceof SyntaxError?'El archivo no contiene JSON válido.':failure instanceof Error?failure.message:'No se pudo restaurar el respaldo.');}
        }}/></label>
      </div>
      {status&&<p role="status">{status}</p>}
    </dialog>
    {!draft&&!settings&&status&&<div className="toast" role="alert">{status}<button onClick={()=>setStatus('')}>Cerrar</button></div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
