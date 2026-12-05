export type Song = {
  id: string;
  title: string;
  artist: string;
  category: string;
  language: 'es' | 'en';
  key: string;
  capo: number;
  tuning: string;
  tempo: string;
  rhythm: string;
  text: string;
  original: string;
  url: string;
  notes: string;
};
export const categories = ['Boleros románticos', 'Trova y canción latinoamericana', 'Rock y pop en español', 'Música ecuatoriana', 'English Classics'];
const repertoire = [
  ['Sin ti|Los Panchos','Historia de un amor|Los Panchos','Sabor a mí|Los Panchos','Contigo aprendí|Armando Manzanero'],
  ['Todo cambia|Mercedes Sosa','Ojalá|Silvio Rodríguez','Yolanda|Pablo Milanés','Te recuerdo Amanda|Víctor Jara','Gracias a la vida|Violeta Parra','Procuro olvidarte|Hernaldo Zúñiga','Un beso y una flor|Nino Bravo'],
  ['La quiero a morir|Francis Cabrel','Rayando el sol|Maná','Oso blanco|Artista por confirmar','La flaca|Jarabe de Palo','Lamento boliviano|Enanitos Verdes'],
  ['El aguacate|Pasillo ecuatoriano','Nuestro juramento|Julio Jaramillo'],
  ['Yesterday|The Beatles','Let It Be|The Beatles','Hey Jude|The Beatles','Here Comes the Sun|The Beatles','Michelle|The Beatles','Blackbird|The Beatles','Imagine|John Lennon','Stand by Me|Ben E. King','Hotel California|Eagles',"Can't Help Falling in Love|Elvis Presley",'Wonderful Tonight|Eric Clapton','The Sound of Silence|Simon & Garfunkel','Take Me Home, Country Roads|John Denver','Hallelujah|Leonard Cohen','Father and Son|Cat Stevens','Wish You Were Here|Pink Floyd','Tears in Heaven|Eric Clapton','What a Wonderful World|Louis Armstrong']
];
export const blankSong: Song = {id:'',title:'',artist:'',category:categories[0],language:'es',key:'',capo:0,tuning:'',tempo:'',rhythm:'',text:'',original:'',url:'',notes:''};
export const catalog = repertoire.flatMap((group, index) => group.map((entry, i): Song => {
  const [title, artist] = entry.split('|');
  return {...blankSong,id:`catalog-${index}-${i}`,title,artist,category:categories[index],language:index===4?'en':'es',
    notes:title==='La quiero a morir'?'Versión en español':title==='Oso blanco'?'Artista y versión por confirmar':''};
}));
