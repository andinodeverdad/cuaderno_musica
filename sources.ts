type Reference = {label: string; url: string};
const cifra = (path: string) => 'https://www.cifraclub.com/' + path;
const eChords = (path: string) => 'https://www.e-chords.com/chords/' + path;
const urls = [
  [cifra('trio-los-panchos/sin-ti/'), cifra('trio-los-panchos/historia-de-un-amor/'), cifra('trio-los-panchos/sabor-a-mi/'), cifra('armando-manzanero/contigo-aprendi/')],
  [cifra('mercedes-sosa/todo-cambia/'), cifra('silvio-rodriguez/ojala/'), cifra('pablo-milanes/yolanda/'), 'https://acordes.lacuerda.net/victor_jara/te_recuerdo_amanda.shtml', cifra('parra-violeta/gracias-la-vida/'), cifra('hernaldo-zuiga/procuro-olvidarte/'), cifra('nino-bravo/un-beso-una-flor/')],
  [cifra('francis-cabrel/la-quiero-morir/tgsspp.html'), cifra('mana/rayando-el-sol/'), '', cifra('jarabe-de-palo/la-flaca/'), 'https://acordes.lacuerda.net/enanitos/lamento_boliviano.shtml'],
  ['', cifra('julio-jaramillo/nuestro-juramento/')],
  [
    eChords('the-beatles/yesterday'), eChords('the-beatles/let-it-be'), eChords('the-beatles/hey-jude'),
    eChords('the-beatles/here-comes-the-sun'), 'https://www.e-chords.com/en/chords/the-beatles/michelle', eChords('the-beatles/blackbird'),
    eChords('john-lennon/imagine'), eChords('ben-e-king/stand-by-me'), cifra('the-eagles/hotel-california/'),
    cifra('elvis-presley/cant-help-falling-in-love/'), cifra('eric-clapton/wonderful-tonight/'), eChords('simon-garfunkel/the-sound-of-silence'),
    cifra('john-denver/take-me-home-country-roads/'), 'https://www.e-chords.com/en/chords/leonard-cohen/hallelujah', eChords('cat-stevens/father-and-son'),
    eChords('pink-floyd/wish-you-were-here'), cifra('eric-clapton/tears-in-heaven/'), eChords('louis-armstrong/what-a-wonderful-world')
  ]
];
const references = new Map<string, Reference[]>();
urls.forEach((group, groupIndex) => group.forEach((url, index) => {
  if (url) references.set(`catalog-${groupIndex}-${index}`, [{label:'Ver letra y acordes ↗',url}]);
}));
references.set('catalog-3-0', [
  {label:'Ver letra ↗',url:'https://www.museopasillo.gob.ec/wp-content/uploads/2023/12/Guerrero_Tamayo_Cesar_Letra_El_Aguacate.pdf#page=1'},
  {label:'Ver acordes ↗',url:'https://chordify.net/es/chords/gonzalo-benitez-el-aguacate-pasillo-ecuatoriano-letra-y-musica-cesar-guerrero-tamayo-vamosecuador'}
]);
export function songReferences(id: string) {
  return references.get(id) || [];
}
