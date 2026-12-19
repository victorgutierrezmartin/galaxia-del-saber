/* =====================================================================
   FORMATO DE LAS FICHAS (colección "temas" de la base de datos)
   temas/<id> = {
     asignatura: "Ciencias Naturales", titulo: "Los ecosistemas", curso?: "4.º",
     color?: "#22b996", orden?: 1, creado: <ms>, activo?: true, fuente?: "Ficha tema 3",
     preguntas: [
       {id:"q1", tipo:"mc",    p:"Enunciado (admite <b>, <i>, <br>)", o:["A","B","C"], r:"A", x:"Explicación"},
       {id:"q2", tipo:"vf",    p:"...", r:"V" | "F", x:"..."},
       {id:"q3", tipo:"num",   p:"...", r: 12, u:"km", x:"..."},
       {id:"q4", tipo:"texto", p:"...", r:"fotosíntesis", alt:["la fotosintesis"], x:"..."},
       opcional en cualquiera: svg:"<svg ...>"  (dibujo)
     ]
   }
   ===================================================================== */
let LSK='galaxia-mates-v1';
function withTimeout(p,ms){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej({code:'timeout'}),ms))])}
/* ===================== conexión con el servidor (Vercel) ===================== */
const API={sid:null,me:null,
  async call(path,opt={}){const r=await fetch(path,Object.assign({credentials:'same-origin',headers:{'Content-Type':'application/json'}},opt));
    const j=await r.json().catch(()=>({}));if(r.status===401&&!path.includes('/api/auth')){toast('La sesión ha caducado');setTimeout(()=>location.reload(),1200)}
    if(!r.ok)throw Object.assign(new Error(j.error||('Error '+r.status)),{code:r.status});return j},
  get(p){return this.call(p)},send(p,m,b){return this.call(p,{method:m,body:JSON.stringify(b||{})})},
  admin(action,b){return this.send('/api/admin','POST',Object.assign({action},b||{}))}};
const Store={mode:'db',why:'',q:Promise.resolve(),cache:null,
  async init(){},
  async loadAll(){if(!this.cache)this.cache=await API.get('/api/data?what=all&student='+API.sid);return this.cache},
  async loadState(){return (await this.loadAll()).state},
  async loadTemas(){return (await this.loadAll()).temas||[]},
  async loadExams(){return (await this.loadAll()).exams||[]},
  saveState(st){const data=JSON.parse(JSON.stringify(st));const sid=API.sid;this.q=this.q.then(()=>API.send('/api/data?what=state&student='+sid,'PUT',{state:data}).catch(()=>toast('No se pudo guardar. Revisa la conexión.')));return this.q},
  async addSession(s){try{await API.send('/api/data?what=session&student='+API.sid,'POST',{session:s})}catch(e){toast('No se pudo guardar la sesión')}},
  async listSessions(){try{return (await API.get('/api/data?what=sessions&student='+API.sid)).sessions}catch(e){return null}},
  async clearAll(){try{await API.send('/api/data?what=sessions&student='+API.sid,'DELETE')}catch(e){}},
  async saveExam(e){try{await API.send('/api/data?what=exam&student='+API.sid,'PUT',{exam:e});return true}catch(err){toast('No se pudo guardar el examen');return false}}
};
const AI={fn:null,async init(){this.fn=null;if(!API.me||!API.me.ai)return;const call=async(p,json)=>(await API.send('/api/ai','POST',{prompt:p,json})).out;const f=(p)=>call(p,false);f.json=(p)=>call(p,true);this.fn=f}};

/* ===================== versión sin internet (archivo descargado) ===================== */
function enableOffline(seed){window.OFFLINE=true;window.OFFLINE_SEED=seed;const OFF=seed||{};LSK='galaxia-off-'+(OFF.sid||0);
  const g=k=>{try{return JSON.parse(localStorage.getItem(LSK+k)||'null')}catch(e){return null}};
  const put=(k,v)=>{try{localStorage.setItem(LSK+k,JSON.stringify(v))}catch(e){toast('No queda espacio para guardar en este dispositivo')}};
  Object.assign(Store,{mode:'local',why:'offline',
    async loadAll(){let st=g('-state');if(!st&&OFF.state){st=JSON.parse(JSON.stringify(OFF.state));delete st.offBase;st.offBase={xp:st.xp||0,gems:st.gems||0,missions:st.missions||0,answered:st.answered||0,ts:Date.now()};put('-state',st)}
      return {name:OFF.name,state:st,temas:OFF.temas||[],exams:g('-exams')||OFF.exams||[]}},
    saveState(st){put('-state',st);return Promise.resolve()},
    async addSession(x){const a=g('-ses')||[];a.push(x);put('-ses',a)},
    async listSessions(){return (OFF.sessions||[]).concat(g('-ses')||[])},
    async clearAll(){},
    async saveExam(e){const a=(await this.loadAll()).exams.slice();const i=a.findIndex(x=>x.id===e.id);if(i>=0)a[i]=e;else a.push(e);put('-exams',a);return true}});
}
if(window.OFFLINE)enableOffline(window.OFFLINE_SEED||{});
const TTS={t:null,async init(){try{if(window.claude&&typeof window.claude.use==='function'){this.t=await Promise.race([window.claude.use('tts'),new Promise(r=>setTimeout(()=>r(null),10000))])}}catch(e){this.t=null}},
  ok(){return !!this.t||('speechSynthesis' in window)},
  async say(text,lang='es',rate=0.95){if(!text)return;if(this.t){try{await this.t.speak(String(text).slice(0,1900),{language:lang,rate});return}catch(e){if(e&&e.code==='not_granted')this.t=null}}
    try{if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang==='en'?'en-GB':lang==='fr'?'fr-FR':'es-ES';u.rate=rate*0.9;speechSynthesis.speak(u)}}catch(e){}}};
/* ===================== PERSONAJE (avatar) ===================== */
const SKINS={s1:'#ffe3cc',s2:'#f6c9a0',s3:'#e0a878',s4:'#b97a50',s5:'#8a5636'};
const HAIRC={castano:'#6b3f22',negro:'#2b1d16',rubio:'#e8b74a',pelirrojo:'#c4531f',azul:'#4f8cff',rosa:'#ff7ab6',morado:'#9b5de5',plata:'#cfd6e6',verde:'#2ec4a0',arcoiris:'url(#rainbow)'};
const darken=(hex,f=0.75)=>{if(!hex.startsWith('#'))return '#6b4bb8';const n=parseInt(hex.slice(1),16);const r=Math.round((n>>16)*f),g=Math.round(((n>>8)&255)*f),b=Math.round((n&255)*f);return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)};
const BANGS='M54,100 Q52,42 100,42 Q148,42 146,100 Q140,74 124,70 Q112,60 100,68 Q88,60 76,70 Q60,74 54,100 Z';
const HAIR={
  melena:{b:'M54,92 Q44,180 68,186 L132,186 Q156,180 146,92 Z',f:BANGS},
  corta:{b:'M52,92 Q46,140 64,146 L136,146 Q154,140 148,92 Z',f:BANGS},
  coleta:{b:'M58,92 Q56,120 66,128 L134,128 Q144,120 142,92 Z',x:'<path d="M138,62 Q176,70 168,128 Q162,160 150,170 Q156,128 140,92 Z" fill="HC"/><circle cx="141" cy="66" r="7" fill="#ff5fa2"/>',f:'M54,102 Q50,44 100,42 Q150,44 146,98 Q126,58 74,80 Q62,88 54,102 Z'},
  coletas:{b:'M58,92 Q56,120 66,128 L134,128 Q144,120 142,92 Z',x:'<path d="M58,92 Q24,100 30,150 Q34,170 48,176 Q44,140 62,112 Z" fill="HC"/><path d="M142,92 Q176,100 170,150 Q166,170 152,176 Q156,140 138,112 Z" fill="HC"/><circle cx="58" cy="96" r="7" fill="#ffc23d"/><circle cx="142" cy="96" r="7" fill="#ffc23d"/>',f:'M54,100 Q52,42 100,42 Q148,42 146,100 Q136,70 104,66 L100,54 L96,66 Q64,70 54,100 Z'},
  mono:{b:'M58,92 Q56,118 66,124 L134,124 Q144,118 142,92 Z',x:'<circle cx="100" cy="36" r="20" fill="HC"/><path d="M84,44 Q100,50 116,44" stroke="#ff7ab6" stroke-width="5" fill="none" stroke-linecap="round"/>',f:BANGS},
  rizos:{b:'M50,96 Q40,170 66,182 L134,182 Q160,170 150,96 Z',x:'<g fill="HC">'+[[50,120],[46,148],[56,172],[150,120],[154,148],[144,172],[70,40],[100,32],[130,40],[56,62],[144,62]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="15"/>`).join('')+'</g>',f:'M56,98 Q50,46 100,44 Q150,46 144,98 Q130,66 100,70 Q70,66 56,98 Z'}
};
const OUTFITS={
  basic:{name:'Camiseta y falda',top:'#7bdff2',bottom:'#ff7ab6',legs:null,draw:(c)=>`<path d="M72,144 Q100,136 128,144 L131,186 L69,186 Z" fill="${c.top}"/><path d="M66,182 L134,182 L146,214 L54,214 Z" fill="${c.bottom}"/><path d="M90,146 Q100,154 110,146" stroke="#fff" stroke-width="3" fill="none"/>`,sleeve:'#7bdff2'},
  princesa:{name:'Vestido de princesa',sleeve:'#d9a6ff',draw:()=>`<path d="M76,144 Q100,136 124,144 L128,176 L160,224 Q100,236 40,224 L72,176 Z" fill="#c77dff"/><path d="M72,178 L128,178 L148,222 Q100,230 52,222 Z" fill="#e0b3ff" opacity=".7"/><path d="M76,176 L124,176" stroke="#ffd76a" stroke-width="5"/><circle cx="100" cy="176" r="5" fill="#ff5fa2"/><circle cx="74" cy="148" r="10" fill="#e0b3ff"/><circle cx="126" cy="148" r="10" fill="#e0b3ff"/>`,noLegsTop:true},
  hada:{name:'Vestido de hada',sleeve:'#8ee6b8',draw:()=>`<path d="M76,144 Q100,136 124,144 L128,180 L70,180 Z" fill="#4fd19b"/><path d="M66,178 L134,178 L146,212 L134,204 L124,216 L112,204 L100,218 L88,204 L76,216 L66,204 L54,212 Z" fill="#8ee6b8"/><circle cx="100" cy="160" r="5" fill="#ffd76a"/>`},
  astro:{name:'Traje de astronauta',sleeve:'#eef1f8',legs:'#eef1f8',shoes:'#7b8db5',draw:()=>`<path d="M70,144 Q100,136 130,144 L134,210 L66,210 Z" fill="#eef1f8" stroke="#c5cde0" stroke-width="2"/><rect x="86" y="158" width="28" height="20" rx="4" fill="#7b8db5"/><circle cx="94" cy="168" r="3" fill="#ff5fa2"/><circle cx="104" cy="168" r="3" fill="#4fe3b0"/><rect x="66" y="196" width="68" height="8" fill="#ff8a3d"/>`},
  deporte:{name:'Chándal',sleeve:'#2ec4a0',legs:'#2a3a6b',shoes:'#fff',draw:()=>`<path d="M70,144 Q100,136 130,144 L134,204 L66,204 Z" fill="#2ec4a0"/><line x1="100" y1="144" x2="100" y2="204" stroke="#fff" stroke-width="3"/><path d="M66,198 L134,198 L134,212 L66,212 Z" fill="#2a3a6b"/>`},
  pirata:{name:'Traje de pirata',sleeve:'#fff',legs:'#8a5636',draw:()=>{let s='';for(let y=146;y<200;y+=10)s+=`<rect x="72" y="${y}" width="56" height="5" fill="#e5484d"/>`;return `<path d="M72,144 Q100,136 128,144 L131,202 L69,202 Z" fill="#fff"/>${s}<path d="M72,144 L86,144 L84,202 L69,202 Z M128,144 L114,144 L116,202 L131,202 Z" fill="#2b1d16"/><rect x="68" y="196" width="64" height="18" rx="4" fill="#8a5636"/>`}},
  pijama:{name:'Pijama de estrellas',sleeve:'#2d3a8c',legs:'#2d3a8c',shoes:'#ffb8d6',draw:()=>`<path d="M70,144 Q100,136 130,144 L134,212 L66,212 Z" fill="#2d3a8c"/>`+[[84,160],[112,170],[94,190],[120,196],[80,204]].map(([x,y])=>`<text x="${x}" y="${y}" font-size="12" fill="#ffd76a">★</text>`).join('')},
  super:{name:'Traje de superheroína',sleeve:'#7b5cff',legs:'#7b5cff',shoes:'#e5484d',draw:()=>`<path d="M70,144 Q100,136 130,144 L134,212 L66,212 Z" fill="#7b5cff"/><polygon points="100,152 105,164 118,164 108,172 112,185 100,177 88,185 92,172 82,164 95,164" fill="#ffd76a"/><rect x="66" y="194" width="68" height="7" fill="#e5484d"/>`},
  invierno:{name:'Abrigo de invierno',sleeve:'#e5484d',legs:'#3a3a5a',shoes:'#8a5636',draw:()=>`<path d="M68,144 Q100,134 132,144 L138,216 L62,216 Z" fill="#e5484d"/><line x1="100" y1="146" x2="100" y2="216" stroke="#b03434" stroke-width="3"/>${[160,180,200].map(y=>`<circle cx="106" cy="${y}" r="3" fill="#fff"/>`).join('')}<path d="M80,138 Q100,152 120,138 L122,150 Q100,162 78,150 Z" fill="#ffd76a"/><rect x="112" y="146" width="10" height="26" rx="3" fill="#ffd76a"/>`},
  sirena:{name:'Cola de sirena',sleeve:'#7bdff2',legs:'none',draw:()=>`<path d="M76,144 Q100,136 124,144 L126,176 L74,176 Z" fill="#b8a6ff"/><path d="M72,174 L128,174 Q130,210 108,236 L120,252 L100,244 L80,252 L92,236 Q70,210 72,174 Z" fill="#2ec4a0"/>`+[[88,190],[104,198],[96,214],[110,182]].map(([x,y])=>`<path d="M${x-5},${y} Q${x},${y+6} ${x+5},${y}" stroke="#8ef0d0" stroke-width="2" fill="none"/>`).join('')}
};
const HEADS={
  corona:'<path d="M70,50 L72,26 L86,40 L100,20 L114,40 L128,26 L130,50 Z" fill="#ffc23d" stroke="#d99400" stroke-width="2"/><circle cx="100" cy="38" r="4" fill="#e5484d"/><circle cx="82" cy="44" r="3" fill="#4f8cff"/><circle cx="118" cy="44" r="3" fill="#4fe3b0"/>',
  tiara:'<path d="M72,54 Q100,34 128,54" stroke="#bfe3ff" stroke-width="5" fill="none"/><polygon points="100,26 106,40 100,48 94,40" fill="#9fd8ff" stroke="#fff" stroke-width="1.5"/><polygon points="84,36 88,44 84,50 80,44" fill="#9fd8ff"/><polygon points="116,36 120,44 116,50 112,44" fill="#9fd8ff"/>',
  flores:[60,76,92,108,124,140].map((x,i)=>`<g transform="translate(${x},${i===0||i===5?62:i===1||i===4?50:46})">${[0,72,144,216,288].map(a=>`<circle cx="${6*Math.cos(a*Math.PI/180)}" cy="${6*Math.sin(a*Math.PI/180)}" r="5" fill="${['#ff7ab6','#ffc23d','#b8a6ff'][i%3]}"/>`).join('')}<circle r="3.5" fill="#fff"/></g>`).join(''),
  gato:'<polygon points="58,64 64,24 90,50" fill="#3a3a5a"/><polygon points="64,56 67,36 82,50" fill="#ff9ac4"/><polygon points="142,64 136,24 110,50" fill="#3a3a5a"/><polygon points="136,56 133,36 118,50" fill="#ff9ac4"/>',
  conejo:'<ellipse cx="82" cy="18" rx="11" ry="32" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><ellipse cx="82" cy="20" rx="5" ry="22" fill="#ffc2d9"/><ellipse cx="118" cy="18" rx="11" ry="32" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><ellipse cx="118" cy="20" rx="5" ry="22" fill="#ffc2d9"/>',
  unicornio:'<polygon points="100,2 92,44 108,44" fill="#ffd76a" stroke="#e0a800" stroke-width="2"/><path d="M95,30 L105,26 M94,38 L106,34 M97,20 L103,17" stroke="#e0a800" stroke-width="2"/><polygon points="66,58 70,34 86,50" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><polygon points="134,58 130,34 114,50" fill="#fff" stroke="#e4e0fa" stroke-width="2"/>',
  bruja:'<path d="M48,58 Q100,40 152,58 Q100,70 48,58 Z" fill="#5a2a8f"/><path d="M70,54 L112,-6 Q118,-10 116,0 L130,54 Z" fill="#7b3fc4"/><rect x="72" y="44" width="56" height="9" fill="#ffc23d"/><text x="92" y="30" font-size="16" fill="#ffd76a">★</text>',
  pirata:'<path d="M44,56 Q100,8 156,56 Q130,46 100,48 Q70,46 44,56 Z" fill="#2b1d16"/><path d="M60,52 Q100,40 140,52" stroke="#ffc23d" stroke-width="3" fill="none"/><text x="91" y="40" font-size="18" fill="#fff">✦</text>',
  pompon:'<path d="M56,66 Q56,22 100,20 Q144,22 144,66 Z" fill="#e5484d"/><rect x="52" y="58" width="96" height="14" rx="7" fill="#fff"/><circle cx="100" cy="16" r="12" fill="#fff"/>',
  gorra:'<path d="M58,62 Q58,26 100,26 Q142,26 142,62 Z" fill="#4f8cff"/><path d="M100,60 Q140,56 170,66 Q140,72 100,68 Z" fill="#2a5fd0"/><circle cx="100" cy="28" r="4" fill="#fff"/>',
  monstruo:'<path d="M48,108 Q40,30 100,24 Q160,30 152,108 Q150,60 100,56 Q50,60 48,108 Z" fill="#4fd19b"/>'+[60,80,100,120,140].map(x=>`<circle cx="${x}" cy="${x===100?26:x===80||x===120?30:42}" r="9" fill="#4fd19b"/>`).join('')+'<polygon points="74,30 66,6 86,24" fill="#fff"/><polygon points="126,30 134,6 114,24" fill="#fff"/><circle cx="84" cy="44" r="7" fill="#fff"/><circle cx="84" cy="44" r="3.5" fill="#1d1b3a"/><circle cx="116" cy="44" r="7" fill="#fff"/><circle cx="116" cy="44" r="3.5" fill="#1d1b3a"/>',
  chef:'<rect x="70" y="40" width="60" height="18" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><circle cx="78" cy="30" r="14" fill="#fff"/><circle cx="100" cy="22" r="16" fill="#fff"/><circle cx="122" cy="30" r="14" fill="#fff"/>',
  auris:'<path d="M50,100 Q50,40 100,40 Q150,40 150,100" stroke="#2b1d16" stroke-width="7" fill="none"/><rect x="40" y="88" width="18" height="30" rx="8" fill="#ff5fa2"/><rect x="142" y="88" width="18" height="30" rx="8" fill="#ff5fa2"/>',
  astro:'<circle cx="100" cy="92" r="62" fill="#bfe3ff" opacity=".28" stroke="#dfe8f7" stroke-width="6"/><path d="M58,58 Q72,38 96,34" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>'
};
const FACES={
  gafas:'<circle cx="84" cy="100" r="12" fill="none" stroke="#e5484d" stroke-width="3"/><circle cx="116" cy="100" r="12" fill="none" stroke="#e5484d" stroke-width="3"/><line x1="96" y1="100" x2="104" y2="100" stroke="#e5484d" stroke-width="3"/>',
  sol:'<path d="M70,92 L98,92 L94,108 Q84,114 74,108 Z M102,92 L130,92 L126,108 Q116,114 106,108 Z" fill="#1d1b3a"/><line x1="98" y1="95" x2="102" y2="95" stroke="#1d1b3a" stroke-width="3"/>',
  pecas:'<g fill="#c98a5a">'+[[74,110],[79,114],[71,115],[126,110],[121,114],[129,115]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')+'</g>',
  estrellas:'<text x="68" y="118" font-size="12" fill="#ff5fa2">★</text><text x="122" y="118" font-size="12" fill="#ff5fa2">★</text>'
};
const BACKS={
  alas:'<g opacity=".85"><path d="M78,150 Q20,90 30,150 Q34,176 78,166 Z" fill="#bfe3ff" stroke="#9fd8ff" stroke-width="2"/><path d="M78,166 Q30,190 46,206 Q64,210 80,176 Z" fill="#e0d4ff"/><path d="M122,150 Q180,90 170,150 Q166,176 122,166 Z" fill="#bfe3ff" stroke="#9fd8ff" stroke-width="2"/><path d="M122,166 Q170,190 154,206 Q136,210 120,176 Z" fill="#e0d4ff"/></g>',
  capa:'<path d="M72,144 Q60,200 50,236 Q100,246 150,236 Q140,200 128,144 Z" fill="#e5484d"/><path d="M72,144 Q60,200 50,236 L64,236 Q74,200 80,150 Z" fill="#b03434"/>',
  cohete:'<rect x="62" y="150" width="20" height="44" rx="8" fill="#cfd6e6" stroke="#9aa6c4" stroke-width="2"/><rect x="118" y="150" width="20" height="44" rx="8" fill="#cfd6e6" stroke="#9aa6c4" stroke-width="2"/><path d="M66,194 L72,214 L78,194 Z M122,194 L128,214 L134,194 Z" fill="#ff8a3d"/>',
  mochila:'<rect x="66" y="148" width="68" height="56" rx="14" fill="#ffc23d"/><rect x="80" y="182" width="40" height="16" rx="5" fill="#f2a51b"/>'
};
const HANDS={
  varita:'<line x1="146" y1="200" x2="166" y2="160" stroke="#8a5636" stroke-width="4" stroke-linecap="round"/><polygon points="168,140 172,152 184,152 174,159 178,171 168,164 158,171 162,159 152,152 164,152" fill="#ffd76a" stroke="#e0a800" stroke-width="1.5"/>',
  globo:'<path d="M144,194 Q150,150 170,110" stroke="#9a96c0" stroke-width="1.5" fill="none"/><ellipse cx="172" cy="92" rx="18" ry="22" fill="#ff5fa2"/><path d="M168,113 L176,113 L172,118 Z" fill="#ff5fa2"/><ellipse cx="166" cy="84" rx="5" ry="7" fill="#fff" opacity=".5"/>',
  libro:'<rect x="138" y="178" width="30" height="24" rx="3" fill="#7b5cff" transform="rotate(-10 153 190)"/><rect x="142" y="181" width="22" height="18" rx="2" fill="#fff" transform="rotate(-10 153 190)"/><text x="146" y="196" font-size="11" fill="#ffd76a" transform="rotate(-10 153 190)">★</text>',
  helado:'<polygon points="140,196 152,196 146,220" fill="#e0a878"/><circle cx="146" cy="188" r="9" fill="#ff9ac4"/><circle cx="146" cy="178" r="8" fill="#a8f0d8"/><circle cx="148" cy="170" r="3" fill="#e5484d"/>',
  catalejo:'<rect x="140" y="170" width="40" height="10" rx="4" fill="#c4891c" transform="rotate(-30 146 192)"/><rect x="172" y="168" width="10" height="14" rx="3" fill="#8a5636" transform="rotate(-30 146 192)"/>',
  micro:'<line x1="146" y1="198" x2="150" y2="172" stroke="#2b1d16" stroke-width="5" stroke-linecap="round"/><circle cx="151" cy="166" r="9" fill="#9aa6c4"/>'
};
const PETS={
  gato:'<g transform="translate(178,210)"><path d="M18,18 Q40,10 34,-10" stroke="#ff9f43" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="22" rx="20" ry="16" fill="#ff9f43"/><circle cx="0" cy="0" r="16" fill="#ff9f43"/><polygon points="-14,-6 -12,-22 -2,-12" fill="#ff9f43"/><polygon points="14,-6 12,-22 2,-12" fill="#ff9f43"/><circle cx="-6" cy="-1" r="2.6" fill="#1d1b3a"/><circle cx="6" cy="-1" r="2.6" fill="#1d1b3a"/><path d="M-3,6 Q0,9 3,6" stroke="#1d1b3a" stroke-width="1.5" fill="none"/></g>',
  perro:'<g transform="translate(178,210)"><ellipse cx="0" cy="22" rx="20" ry="16" fill="#e0b989"/><circle cx="0" cy="0" r="16" fill="#e0b989"/><ellipse cx="-15" cy="2" rx="6" ry="12" fill="#8a5636"/><ellipse cx="15" cy="2" rx="6" ry="12" fill="#8a5636"/><circle cx="-6" cy="-2" r="2.6" fill="#1d1b3a"/><circle cx="6" cy="-2" r="2.6" fill="#1d1b3a"/><ellipse cx="0" cy="6" rx="4" ry="3" fill="#1d1b3a"/><path d="M0,9 Q0,14 3,14" stroke="#e5484d" stroke-width="2" fill="none"/></g>',
  unicornio:'<g transform="translate(178,210)"><ellipse cx="0" cy="22" rx="20" ry="15" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><circle cx="0" cy="0" r="15" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><polygon points="0,-30 -4,-12 4,-12" fill="#ffd76a"/><path d="M-12,-10 Q-22,4 -16,16" stroke="#ff7ab6" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="5" cy="-1" r="2.6" fill="#1d1b3a"/><circle cx="8" cy="6" r="3" fill="#ffb8d6"/></g>',
  dragon:'<g transform="translate(178,210)"><path d="M16,24 Q36,30 34,10" stroke="#4fd19b" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-10,12 Q-30,0 -20,24 Z" fill="#a8f0d8"/><ellipse cx="0" cy="22" rx="18" ry="15" fill="#4fd19b"/><circle cx="0" cy="0" r="15" fill="#4fd19b"/><polygon points="-8,-12 -4,-24 0,-13" fill="#ffd76a"/><polygon points="8,-12 4,-24 0,-13" fill="#ffd76a"/><circle cx="-5" cy="-1" r="3" fill="#fff"/><circle cx="-5" cy="-1" r="1.5" fill="#1d1b3a"/><circle cx="5" cy="-1" r="3" fill="#fff"/><circle cx="5" cy="-1" r="1.5" fill="#1d1b3a"/><path d="M-4,7 Q0,10 4,7" stroke="#1d1b3a" stroke-width="1.5" fill="none"/></g>',
  pinguino:'<g transform="translate(178,210)"><ellipse cx="0" cy="12" rx="17" ry="26" fill="#2b2b44"/><ellipse cx="0" cy="16" rx="11" ry="18" fill="#fff"/><circle cx="-5" cy="-4" r="2.4" fill="#fff"/><circle cx="5" cy="-4" r="2.4" fill="#fff"/><circle cx="-5" cy="-4" r="1.2" fill="#1d1b3a"/><circle cx="5" cy="-4" r="1.2" fill="#1d1b3a"/><polygon points="-4,1 4,1 0,6" fill="#ff9f43"/><ellipse cx="-7" cy="38" rx="6" ry="3" fill="#ff9f43"/><ellipse cx="7" cy="38" rx="6" ry="3" fill="#ff9f43"/></g>',
  conejo:'<g transform="translate(178,212)"><ellipse cx="-6" cy="-24" rx="5" ry="14" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><ellipse cx="6" cy="-24" rx="5" ry="14" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><ellipse cx="0" cy="20" rx="18" ry="15" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><circle cx="0" cy="0" r="14" fill="#fff" stroke="#e4e0fa" stroke-width="2"/><circle cx="-5" cy="-1" r="2.4" fill="#1d1b3a"/><circle cx="5" cy="-1" r="2.4" fill="#1d1b3a"/><circle cx="0" cy="5" r="2" fill="#ff9ac4"/></g>'
};
const DEF_AV={skin:'s2',hair:'coleta',hairc:'castano',outfit:'basic',head:null,face:null,back:null,hand:null,pet:null};
function avatar(sz=120,av){
  av=Object.assign({},DEF_AV,av||(S&&S.av)||{});const sk=SKINS[av.skin]||SKINS.s2;const H=HAIR[av.hair]||HAIR.coleta;const hc=HAIRC[av.hairc]||HAIRC.castano;const O=OUTFITS[av.outfit]||OUTFITS.basic;
  const sleeve=O.sleeve||'#7bdff2';const legs=O.legs===undefined||O.legs===null?sk:O.legs;const shoes=O.shoes||'#e5484d';
  const hx=s=>s.replace(/HC/g,hc);
  const helmet=av.head==='astro';
  return `<svg width="${sz}" height="${sz*1.08}" viewBox="0 0 240 260"><defs><linearGradient id="rainbow" x1="0" x2="1"><stop offset="0" stop-color="#ff5fa2"/><stop offset=".35" stop-color="#ffc23d"/><stop offset=".65" stop-color="#4fd19b"/><stop offset="1" stop-color="#4f8cff"/></linearGradient></defs>
  ${av.back&&BACKS[av.back]?BACKS[av.back]:''}
  <path d="${H.b}" fill="${hc}"/>
  ${legs!=='none'?`<rect x="85" y="200" width="12" height="40" rx="5" fill="${legs}"/><rect x="103" y="200" width="12" height="40" rx="5" fill="${legs}"/><ellipse cx="90" cy="243" rx="11" ry="6" fill="${shoes}"/><ellipse cx="110" cy="243" rx="11" ry="6" fill="${shoes}"/>`:''}
  <line x1="74" y1="150" x2="60" y2="192" stroke="${sk}" stroke-width="12" stroke-linecap="round"/><line x1="126" y1="150" x2="140" y2="192" stroke="${sk}" stroke-width="12" stroke-linecap="round"/>
  ${O.draw(O)}
  <line x1="74" y1="150" x2="68" y2="170" stroke="${sleeve}" stroke-width="14" stroke-linecap="round"/><line x1="126" y1="150" x2="132" y2="170" stroke="${sleeve}" stroke-width="14" stroke-linecap="round"/>
  <circle cx="60" cy="194" r="7.5" fill="${sk}"/><circle cx="140" cy="194" r="7.5" fill="${sk}"/>
  <rect x="92" y="128" width="16" height="16" rx="5" fill="${sk}"/>
  ${H.x&&!helmet?hx(H.x):''}
  <circle cx="100" cy="92" r="44" fill="${sk}"/>
  <path d="M78,86 Q84,82 90,86 M110,86 Q116,82 122,86" stroke="${darken(hc.startsWith('#')?hc:'#6b3f22',0.7)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <ellipse cx="84" cy="100" rx="5.5" ry="7" fill="#2b1d16"/><ellipse cx="116" cy="100" rx="5.5" ry="7" fill="#2b1d16"/><circle cx="86" cy="97" r="2.2" fill="#fff"/><circle cx="118" cy="97" r="2.2" fill="#fff"/>
  <path d="M78,95 L75,92 M122,95 L125,92" stroke="#2b1d16" stroke-width="2" stroke-linecap="round"/>
  <circle cx="74" cy="112" r="6" fill="#ff8fa3" opacity=".45"/><circle cx="126" cy="112" r="6" fill="#ff8fa3" opacity=".45"/>
  <path d="M92,116 Q100,125 108,116 Q100,120 92,116 Z" fill="#c2415a" stroke="#c2415a" stroke-width="2" stroke-linejoin="round"/>
  ${av.face&&FACES[av.face]?FACES[av.face]:''}
  ${helmet||av.head==='monstruo'?'':`<path d="${H.f}" fill="${hc}"/>`}
  ${av.head&&HEADS[av.head]?HEADS[av.head]:''}
  ${av.hand&&HANDS[av.hand]?HANDS[av.hand]:''}
  ${av.pet&&PETS[av.pet]?PETS[av.pet]:''}
  </svg>`;
}
/* catálogo: free = gratis */
const AV_ITEMS=[
  ...Object.entries(SKINS).map(([k,v],i)=>({id:'skin_'+k,slot:'skin',val:k,cat:'Piel',name:'Tono '+(i+1),price:0,sw:v})),
  ...[['coleta','Coleta'],['coletas','Dos coletas'],['melena','Melena larga'],['corta','Media melena'],['mono','Moño'],['rizos','Rizos']].map(([k,n])=>({id:'hair_'+k,slot:'hair',val:k,cat:'Peinado',name:n,price:k==='rizos'?40:0})),
  ...[['castano','Castaño',0],['negro','Negro',0],['rubio','Rubio',0],['pelirrojo','Pelirrojo',0],['azul','Azul fantasía',60],['rosa','Rosa chicle',60],['morado','Morado',60],['verde','Verde sirena',60],['plata','Plateado',90],['arcoiris','Arcoíris',200]].map(([k,n,p])=>({id:'hairc_'+k,slot:'hairc',val:k,cat:'Color de pelo',name:n,price:p,sw:HAIRC[k]})),
  ...[['basic',0],['deporte',50],['pijama',60],['invierno',70],['pirata',90],['hada',100],['astro',120],['super',120],['princesa',150],['sirena',180]].map(([k,p])=>({id:'out_'+k,slot:'outfit',val:k,cat:'Ropa',name:OUTFITS[k].name,price:p})),
  ...[['gorra','Gorra',40],['pompon','Gorro de pompón',50],['flores','Corona de flores',60],['gato','Orejas de gato',70],['conejo','Orejas de conejo',70],['chef','Gorro de cocinera',70],['auris','Auriculares',80],['pirata','Sombrero pirata',90],['bruja','Sombrero de bruja',100],['monstruo','Capucha de monstruo',120],['unicornio','Cuerno de unicornio',130],['tiara','Tiara de cristal',150],['astro','Casco espacial',160],['corona','Corona real',250]].map(([k,n,p])=>({id:'head_'+k,slot:'head',val:k,cat:'Cabeza',name:n,price:p})),
  ...[['pecas','Pecas',0],['gafas','Gafas redondas',40],['estrellas','Estrellas en la cara',50],['sol','Gafas de sol',60]].map(([k,n,p])=>({id:'face_'+k,slot:'face',val:k,cat:'Cara',name:n,price:p})),
  ...[['helado','Helado',30],['globo','Globo',40],['libro','Libro mágico',50],['micro','Micrófono',60],['catalejo','Catalejo',60],['varita','Varita mágica',90]].map(([k,n,p])=>({id:'hand_'+k,slot:'hand',val:k,cat:'En la mano',name:n,price:p})),
  ...[['mochila','Mochila',40],['capa','Capa',90],['alas','Alas de hada',130],['cohete','Mochila cohete',160]].map(([k,n,p])=>({id:'back_'+k,slot:'back',val:k,cat:'En la espalda',name:n,price:p})),
  ...[['gato','Gatito',100],['perro','Perrito',100],['conejo','Conejito',100],['pinguino','Pingüino',140],['dragon','Dragoncito',200],['unicornio','Unicornio',220]].map(([k,n,p])=>({id:'pet_'+k,slot:'pet',val:k,cat:'Mascota',name:n,price:p}))
];
const AVM=Object.fromEntries(AV_ITEMS.map(i=>[i.id,i]));
const OPTIONAL_SLOTS=['head','face','hand','back','pet'];

/* ===================== MONSTRUITOS (cromos) ===================== */
const MON_NAMES=['Blip','Mimí','Tolo','Ñam','Pipa','Zuzu','Bolo','Kiki','Fufi','Lulo','Rino','Tata','Gogo','Nube','Chispa','Pompón','Burbu','Tic','Toc','Moli','Yuyu','Pelusa','Cachi','Dodo','Fresi','Limi','Cocó','Bimba','Pancho','Luli','Zas','Pío','Tuno','Ñoqui','Rufi','Gumi'];
const MON_COL=['#ff7ab6','#7bdff2','#ffc23d','#4fd19b','#b8a6ff','#ff9f43','#4f8cff','#e5484d','#a8f0d8','#ffb8d6','#9b5de5','#2ec4a0'];
const RARE_FROM=30;
function monster(i,sz=64){
  let h=(i+1)*2654435761>>>0;const r=()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return (h%1000)/1000};
  const col=MON_COL[i%MON_COL.length],dk=darken(col,0.75),shape=Math.floor(r()*4),eyes=1+Math.floor(r()*3),top=Math.floor(r()*5),mouth=Math.floor(r()*4),spots=r()<0.5;const rare=i>=RARE_FROM;
  let body;if(shape===0)body=`<circle cx="50" cy="56" r="34" fill="${col}"/>`;else if(shape===1)body=`<rect x="18" y="24" width="64" height="64" rx="22" fill="${col}"/>`;else if(shape===2)body=`<path d="M50,18 Q84,40 80,70 Q76,92 50,92 Q24,92 20,70 Q16,40 50,18 Z" fill="${col}"/>`;else body=`<path d="M18,56 Q18,20 50,20 Q82,20 82,56 L82,88 L74,80 L66,88 L58,80 L50,88 L42,80 L34,88 L26,80 L18,88 Z" fill="${col}"/>`;
  const tops=['',`<polygon points="30,30 26,8 40,24" fill="${dk}"/><polygon points="70,30 74,8 60,24" fill="${dk}"/>`,`<line x1="50" y1="24" x2="50" y2="6" stroke="${dk}" stroke-width="3"/><circle cx="50" cy="6" r="5" fill="#ffd76a"/>`,`<circle cx="26" cy="28" r="9" fill="${dk}"/><circle cx="74" cy="28" r="9" fill="${dk}"/>`,`<polygon points="50,4 44,24 56,24" fill="#fff"/>`][top];
  const ey=eyes===1?[[50,50,11]]:eyes===2?[[38,50,8],[62,50,8]]:[[34,52,6.5],[50,44,7],[66,52,6.5]];
  const E=ey.map(([x,y,rr])=>`<circle cx="${x}" cy="${y}" r="${rr}" fill="#fff"/><circle cx="${x+1}" cy="${y+1}" r="${rr*0.5}" fill="#1d1b3a"/><circle cx="${x+2}" cy="${y-1}" r="${rr*0.18}" fill="#fff"/>`).join('');
  const M=[`<path d="M38,68 Q50,80 62,68" stroke="#1d1b3a" stroke-width="3" fill="none" stroke-linecap="round"/>`,`<path d="M38,66 Q50,84 62,66 Z" fill="#1d1b3a"/><rect x="46" y="66" width="7" height="6" fill="#fff"/>`,`<path d="M40,66 Q50,78 60,66 Z" fill="#1d1b3a"/><ellipse cx="50" cy="74" rx="5" ry="4" fill="#ff7ab6"/>`,`<ellipse cx="50" cy="71" rx="6" ry="7" fill="#1d1b3a"/>`][mouth];
  const SP=spots?`<circle cx="30" cy="74" r="4" fill="${dk}" opacity=".5"/><circle cx="72" cy="70" r="5" fill="${dk}" opacity=".5"/><circle cx="64" cy="82" r="3" fill="${dk}" opacity=".5"/>`:'';
  const arms=`<ellipse cx="14" cy="64" rx="6" ry="10" fill="${col}" transform="rotate(25 14 64)"/><ellipse cx="86" cy="64" rx="6" ry="10" fill="${col}" transform="rotate(-25 86 64)"/>`;
  const glow=rare?`<circle cx="50" cy="54" r="46" fill="url(#rg${i})"/><text x="6" y="18" font-size="14" fill="#ffc23d">✦</text><text x="82" y="96" font-size="12" fill="#ffc23d">✦</text>`:'';
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100">${rare?`<defs><radialGradient id="rg${i}"><stop offset="0" stop-color="#fff6c2"/><stop offset="1" stop-color="#fff6c2" stop-opacity="0"/></radialGradient></defs>`:''}${glow}${arms}${tops}${body}${SP}${E}${M}</svg>`;
}
function pickStickerOld(){const missing=STICKERS.filter(s=>!S.stickers[s]);const commons=STICKERS.slice(0,RARE_FROM),rares=STICKERS.slice(RARE_FROM);
  if(Math.random()<0.08)return pick(rares);
  const mc=missing.filter(s=>commons.includes(s));if(mc.length&&Math.random()<0.65)return pick(mc);return pick(commons)}


/* ===================== utilidades de fecha ===================== */
const DAY=86400000;
const today=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayNum=(t=Date.now())=>{const d=new Date(t);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY)};
const dateOfNum=n=>{const d=new Date(n*DAY);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')};
const numOfDate=s=>{const [y,m,d]=s.split('-').map(Number);return Math.round(Date.UTC(y,m-1,d)/DAY)};
function weekKey(t=Date.now()){const n=dayNum(t);const wd=(new Date(t).getDay()+6)%7;return dateOfNum(n-wd)}

/* ===================== registro de asignaturas ===================== */
const PALETTE=['#22b996','#ff5fa2','#a66bff','#ff8a3d','#00b8d9','#f2b31b','#e5484d','#4f8cff'];
let SUBJECTS=[],GROUPS=[],ALL=[],SKM={};
const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function buildRegistry(temas){
  SUBJECTS=SUBJ_BUILTIN.map(s=>Object.assign({},s));
  GROUPS=PLANETS_DEF.map(p=>({id:p.id,name:p.name,hex:p.hex,subject:p.subject||'mat'}));
  const psub=Object.fromEntries(GROUPS.map(g=>[g.id,g.subject]));
  ALL=SKILLS.map(s=>Object.assign({},s,{subject:psub[s.planet],group:s.planet}));
  const ts=(temas||[]).filter(t=>t&&t.titulo&&Array.isArray(t.preguntas)&&t.preguntas.length&&t.activo!==false)
    .sort((a,b)=>((a.orden??1e9)-(b.orden??1e9))||((a.creado||0)-(b.creado||0)));
  for(const t of ts){
    const sname=t.asignatura||'Otras';const sid=slug(sname)||'otras';
    let sub=SUBJECTS.find(s=>s.id===sid||slug(s.name)===sid);
    if(!sub){sub={id:sid,name:sname,hex:t.color||PALETTE[(SUBJECTS.length-1)%PALETTE.length]};SUBJECTS.push(sub)}
    const gid='t_'+t.id;
    GROUPS.push({id:gid,name:t.titulo,hex:sub.hex,subject:sub.id,tema:t});
    ALL.push({id:gid,name:t.titulo,subject:sub.id,group:gid,bank:t.preguntas,tema:t});
  }
  SKM=Object.fromEntries(ALL.map(s=>[s.id,s]));
}
const grp=id=>GROUPS.find(g=>g.id===id);
const subj=id=>SUBJECTS.find(s=>s.id===id);
const skName=id=>SKM[id]?SKM[id].name:(SK[id]?SK[id].name:id);

/* ===================== estado ===================== */
let STICKERS=[];
const RANKS=[[0,'Cadete'],[100,'Exploradora'],[250,'Piloto'],[500,'Navegante'],[800,'Astronauta'],[1200,'Capitana'],[1700,'Comandante'],[2300,'Almirante'],[3000,'Leyenda estelar'],[4000,'Reina de la galaxia'],[6000,'Emperatriz cósmica']];
let S=null;
function newDay(){return {d:today(),xp:0,missions:0,answered:0,perfect:0,bestCombo:0,groups:[],subjects:[],claimed:[],chest:false}}
function blank(){return {v:2,name:'',xp:0,gems:0,stickers:{},streak:{n:0,last:'',best:0},freezes:0,days:[],iceDays:[],skills:{},qs:{},missions:0,perfects:0,answered:0,pin:'',sound:true,perMission:8,goal:50,day:newDay(),ach:{},owned:[],equip:{color:null,hat:null,theme:null},av:Object.assign({},DEF_AV),focus:{},boost:0,week:{k:weekKey(),xp:0},bestWeek:0,aiBy:{},created:Date.now()}}
function migrate(s){if(!s.av)s.av=Object.assign({},DEF_AV);if(s.ai&&!s.aiBy){s.aiBy={all:s.ai}}delete s.ai;const b=blank();for(const k in b)if(s[k]===undefined)s[k]=b[k];if(!s.streak.best)s.streak.best=s.streak.n||0;s.v=2;return s}
function ensureDay(){if(!S.day||S.day.d!==today())S.day=newDay();const wk=weekKey();if(!S.week||S.week.k!==wk){if(S.week)S.bestWeek=Math.max(S.bestWeek||0,S.week.xp||0);S.week={k:wk,xp:0}}}
function checkStreak(){
  if(!S.streak.last)return null;const gap=dayNum()-numOfDate(S.streak.last);
  if(gap<=1)return null;const missed=gap-1;
  if(S.freezes>=missed){S.freezes-=missed;for(let i=1;i<=missed;i++)S.iceDays.push(dateOfNum(dayNum()-i));S.iceDays=S.iceDays.slice(-30);S.streak.last=today(Date.now()-DAY);return 'freeze'}
  S.streak.n=0;S.streak.last='';return 'lost';
}
function st(id){return S.skills[id]||{n:0,ok:0,hist:'',box:0,last:0}}
function mastery(s){if(!s.n)return 0;const h=s.hist.slice(-10);let w=0,v=0;for(let i=0;i<h.length;i++){const wt=1+i*0.25;w+=wt;if(h[i]==='1')v+=wt}return w?v/w:0}
function levelOf(s){if(s.n<3)return 1;const m=mastery(s);return m<0.6?1:m<0.85?2:3}
function starsOf(s){if(s.n<3)return 0;const m=mastery(s);return (m>=0.9&&s.n>=8)?3:m>=0.75?2:1}
const INTERVAL=[0,1,2,4,7,14];
function isDue(s){return Date.now()-s.last>=INTERVAL[Math.min(s.box,5)]*DAY*0.9}
function rank(xp){let r=RANKS[0],i=0;RANKS.forEach((x,k)=>{if(xp>=x[0]){r=x;i=k}});const next=RANKS[i+1];return {name:r[1],i,from:r[0],to:next?next[0]:r[0]+2000}}
function record(q,ok){
  const s=Object.assign({},st(q.skill));s.n++;if(ok)s.ok++;s.hist=(s.hist+(ok?'1':'0')).slice(-20);s.box=ok?Math.min(5,s.box+1):Math.max(0,s.box-2);s.last=Date.now();S.skills[q.skill]=s;checkMastered(q.skill,s);srsUpdate(q.skill,ok);petFeed(ok);
  if(q.qid){const r=S.qs[q.qid]||[0,0,0,0];S.qs[q.qid]=[r[0]+1,r[1]+(ok?1:0),dayNum(),ok?1:0]}
}
const boostOn=()=>S.boost&&S.boost>Date.now();

/* ===================== preguntas de fichas ===================== */
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.¡!¿?,;:"«»()]/g,'').replace(/\s+/g,' ').trim();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function rich(s){return esc(s).replace(/&lt;(\/?)(b|i|u|br)\s*\/?&gt;/g,'<$1$2>').replace(/\n/g,'<br>')}
function cleanSvg(s){return String(s).replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi,'').replace(/\son[a-z]+\s*=/gi,' data-x=').replace(/(href\s*=\s*["'])\s*javascript:/gi,'$1#')}
const DIB={"pir":"<svg viewBox=\"0 0 320 190\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%\"><rect width=\"320\" height=\"190\" fill=\"#fff\"/><rect x=\"87\" y=\"150\" width=\"63\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"150\" width=\"56\" height=\"8\" fill=\"#e5533d\"/><rect x=\"80\" y=\"140\" width=\"70\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"140\" width=\"63\" height=\"8\" fill=\"#e5533d\"/><rect x=\"66\" y=\"130\" width=\"84\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"130\" width=\"77\" height=\"8\" fill=\"#e5533d\"/><rect x=\"52\" y=\"120\" width=\"98\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"120\" width=\"98\" height=\"8\" fill=\"#e5533d\"/><rect x=\"45\" y=\"110\" width=\"105\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"110\" width=\"105\" height=\"8\" fill=\"#e5533d\"/><rect x=\"38\" y=\"100\" width=\"112\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"100\" width=\"112\" height=\"8\" fill=\"#e5533d\"/><rect x=\"38\" y=\"90\" width=\"112\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"90\" width=\"119\" height=\"8\" fill=\"#e5533d\"/><rect x=\"45\" y=\"80\" width=\"105\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"80\" width=\"112\" height=\"8\" fill=\"#e5533d\"/><rect x=\"59\" y=\"70\" width=\"91\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"70\" width=\"98\" height=\"8\" fill=\"#e5533d\"/><rect x=\"73\" y=\"60\" width=\"77\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"60\" width=\"84\" height=\"8\" fill=\"#e5533d\"/><rect x=\"87\" y=\"50\" width=\"63\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"50\" width=\"70\" height=\"8\" fill=\"#e5533d\"/><rect x=\"101\" y=\"40\" width=\"49\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"40\" width=\"63\" height=\"8\" fill=\"#e5533d\"/><rect x=\"115\" y=\"30\" width=\"35\" height=\"8\" fill=\"#7cb342\"/><rect x=\"170\" y=\"30\" width=\"49\" height=\"8\" fill=\"#e5533d\"/><text x=\"75\" y=\"18\" font-size=\"13\" font-weight=\"700\" fill=\"#4a7d1e\" font-family=\"sans-serif\">Hombres</text><text x=\"200\" y=\"18\" font-size=\"13\" font-weight=\"700\" fill=\"#b8321f\" font-family=\"sans-serif\">Mujeres</text><text x=\"160\" y=\"185\" font-size=\"10\" text-anchor=\"middle\" fill=\"#555\" font-family=\"sans-serif\">A\u00f1os</text><line x1=\"160\" y1=\"25\" x2=\"160\" y2=\"160\" stroke=\"#999\" stroke-dasharray=\"2 2\"/></svg>","adventure": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#cfe9c8\"/><path d=\"M0,40 L320,40\" stroke=\"#8a5a2b\" stroke-width=\"4\"/><rect y=\"110\" width=\"320\" height=\"70\" fill=\"#3aa0d8\"/><path d=\"M0,120 Q40,112 80,120 T160,120 T240,120 T320,120\" stroke=\"#bfe6ff\" stroke-width=\"3\" fill=\"none\"/><path d=\"M0,40 L0,180 L40,180 L60,110 L20,40Z\" fill=\"#7a5a3a\"/><path d=\"M320,40 L320,180 L280,180 L262,110 L300,40Z\" fill=\"#7a5a3a\"/><line x1=\"160\" y1=\"40\" x2=\"160\" y2=\"62\" stroke=\"#8a5a2b\" stroke-width=\"3\"/><g transform=\"translate(160 100) scale(1)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#6b3f22\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><path d=\"M-4,-32 Q0,-29 4,-32\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#e0a43b\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g><g transform=\"translate(150 140)\"><path d=\"M0,0 L50,-6 L60,0 L50,6Z\" fill=\"#2e8b57\"/><path d=\"M50,-6 L62,-14 L64,-2Z\" fill=\"#2e8b57\"/><circle cx=\"54\" cy=\"-4\" r=\"2\" fill=\"#fff\"/><path d=\"M52,2 l3,-3 l3,3 l3,-3\" stroke=\"#fff\" fill=\"none\"/></g></svg>", "scifi": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#1b1446\"/><circle cx=\"40\" cy=\"30\" r=\"2\" fill=\"#fff\"/><circle cx=\"270\" cy=\"20\" r=\"2\" fill=\"#fff\"/><circle cx=\"200\" cy=\"50\" r=\"1.5\" fill=\"#fff\"/><circle cx=\"90\" cy=\"60\" r=\"1.5\" fill=\"#fff\"/><circle cx=\"260\" cy=\"60\" r=\"26\" fill=\"#ff9f43\"/><ellipse cx=\"260\" cy=\"60\" rx=\"42\" ry=\"8\" fill=\"none\" stroke=\"#ffd29a\" stroke-width=\"3\"/><path d=\"M0,150 Q80,130 160,150 T320,145 L320,180 L0,180Z\" fill=\"#b8507a\"/><g transform=\"translate(120 70)\"><path d=\"M0,-40 Q14,-20 14,20 L-14,20 Q-14,-20 0,-40Z\" fill=\"#dfe7f5\"/><circle cy=\"-8\" r=\"6\" fill=\"#4f8cff\"/><path d=\"M-14,10 L-26,26 L-14,22Z M14,10 L26,26 L14,22Z\" fill=\"#e5484d\"/><path d=\"M-8,20 L0,40 L8,20Z\" fill=\"#ffc23d\"/></g><g transform=\"translate(210 118)\"><rect x=\"-14\" y=\"-30\" width=\"28\" height=\"26\" rx=\"5\" fill=\"#9aa6bd\"/><circle cx=\"-6\" cy=\"-18\" r=\"4\" fill=\"#7bdff2\"/><circle cx=\"6\" cy=\"-18\" r=\"4\" fill=\"#7bdff2\"/><line x1=\"0\" y1=\"-30\" x2=\"0\" y2=\"-40\" stroke=\"#9aa6bd\" stroke-width=\"3\"/><circle cy=\"-42\" r=\"3\" fill=\"#e5484d\"/><rect x=\"-10\" y=\"-4\" width=\"20\" height=\"22\" rx=\"3\" fill=\"#9aa6bd\"/><rect x=\"-9\" y=\"18\" width=\"6\" height=\"10\" fill=\"#6c7891\"/><rect x=\"3\" y=\"18\" width=\"6\" height=\"10\" fill=\"#6c7891\"/></g></svg>", "scary": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#2b3157\"/><circle cx=\"260\" cy=\"40\" r=\"22\" fill=\"#f3f0c8\"/><circle cx=\"252\" cy=\"36\" r=\"22\" fill=\"#1d2340\"/><path d=\"M0,150 L320,150 L320,180 L0,180Z\" fill=\"#141a2e\"/><path d=\"M40,150 L50,60 L60,150Z M30,90 L50,80 M50,100 L70,88\" stroke=\"#2a2233\" stroke-width=\"6\" fill=\"#2a2233\"/><path d=\"M270,150 L282,70 L294,150Z M262,105 L282,95 M282,110 L302,100\" stroke=\"#2a2233\" stroke-width=\"6\" fill=\"#2a2233\"/><g transform=\"translate(150 95)\"><path d=\"M-22,30 L-22,-6 Q-22,-30 0,-30 Q22,-30 22,-6 L22,30 L14,22 L7,30 L0,22 L-7,30 L-14,22Z\" fill=\"#f4f4fb\" opacity=\".92\"/><ellipse cx=\"-8\" cy=\"-8\" rx=\"4\" ry=\"6\" fill=\"#1d1b3a\"/><ellipse cx=\"8\" cy=\"-8\" rx=\"4\" ry=\"6\" fill=\"#1d1b3a\"/><ellipse cx=\"0\" cy=\"8\" rx=\"5\" ry=\"7\" fill=\"#1d1b3a\"/></g><g transform=\"translate(225 150)\"><g transform=\"translate(0 0) scale(1)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#e8b74a\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"0\" cy=\"-31\" r=\"3\" fill=\"#1d1b3a\"/><path d=\"M0,0\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#e5484d\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g></g></svg>", "musical": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#3b1d5e\"/><path d=\"M0,0 L60,0 L40,180 L0,180Z M320,0 L260,0 L280,180 L320,180Z\" fill=\"#b0213c\"/><rect y=\"140\" width=\"320\" height=\"40\" fill=\"#7a4a24\"/><path d=\"M110,0 L90,140 L130,140Z\" fill=\"#fff7c2\" opacity=\".35\"/><path d=\"M210,0 L190,140 L230,140Z\" fill=\"#fff7c2\" opacity=\".35\"/><g transform=\"translate(110 140) scale(1)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#2b1d16\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><path d=\"M-4,-32 Q0,-29 4,-32\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#ff7ab6\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g><g transform=\"translate(160 140) scale(1)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#e8b74a\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><path d=\"M-4,-32 Q0,-29 4,-32\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#ffc23d\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g><g transform=\"translate(210 140) scale(1)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#c4531f\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><path d=\"M-4,-32 Q0,-29 4,-32\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#4fd19b\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g><text x=\"70\" y=\"50\" font-size=\"26\" fill=\"#ffc23d\">♪</text><text x=\"240\" y=\"45\" font-size=\"28\" fill=\"#ffc23d\">♫</text><text x=\"160\" y=\"40\" font-size=\"22\" fill=\"#fff\">♪</text></svg>", "wildlife": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#5fb6e0\"/><rect y=\"150\" width=\"320\" height=\"30\" fill=\"#e9d29a\"/><path d=\"M30,150 Q26,120 34,100 M40,150 Q44,130 38,110 M290,150 Q286,120 294,104\" stroke=\"#2e8b57\" stroke-width=\"5\" fill=\"none\"/><g transform=\"translate(150 70)\"><ellipse rx=\"70\" ry=\"26\" fill=\"#6c8db0\"/><path d=\"M60,-4 L95,-24 L88,0 L95,22Z\" fill=\"#6c8db0\"/><path d=\"M-60,8 Q-30,24 30,18\" stroke=\"#eef3f8\" stroke-width=\"10\" fill=\"none\"/><circle cx=\"-45\" cy=\"-6\" r=\"3.5\" fill=\"#1d1b3a\"/></g><g transform=\"translate(240 130)\"><circle r=\"12\" fill=\"#ff8a3d\"/><path d=\"M-10,8 q-6,14 -2,18 M-4,10 q-2,14 2,16 M4,10 q2,14 6,14 M10,8 q8,10 10,16\" stroke=\"#ff8a3d\" stroke-width=\"4\" fill=\"none\"/><circle cx=\"-4\" cy=\"-2\" r=\"2\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-2\" r=\"2\" fill=\"#1d1b3a\"/></g><g transform=\"translate(70 125)\"><path d=\"M0,0 Q10,-8 20,0 Q10,8 0,0Z M20,0 L28,-6 L28,6Z\" fill=\"#ffc23d\"/></g></svg>", "western": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#f6c98a\"/><circle cx=\"270\" cy=\"40\" r=\"20\" fill=\"#ffd23d\"/><path d=\"M0,130 L320,130 L320,180 L0,180Z\" fill=\"#e8b46a\"/><path d=\"M0,130 L40,90 L70,110 L100,80 L140,130Z\" fill=\"#c77a3a\"/><g transform=\"translate(270 130)\"><rect x=\"-6\" y=\"-50\" width=\"12\" height=\"50\" rx=\"6\" fill=\"#3e9a4f\"/><path d=\"M-6,-30 L-18,-30 L-18,-44\" stroke=\"#3e9a4f\" stroke-width=\"10\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M6,-22 L16,-22 L16,-36\" stroke=\"#3e9a4f\" stroke-width=\"10\" fill=\"none\" stroke-linecap=\"round\"/></g><g transform=\"translate(170 140)\"><ellipse cx=\"0\" cy=\"-20\" rx=\"38\" ry=\"16\" fill=\"#8a5636\"/><rect x=\"-30\" y=\"-10\" width=\"7\" height=\"22\" fill=\"#8a5636\"/><rect x=\"22\" y=\"-10\" width=\"7\" height=\"22\" fill=\"#8a5636\"/><path d=\"M32,-28 L52,-44 L56,-32 L40,-20Z\" fill=\"#8a5636\"/><path d=\"M-36,-26 Q-50,-20 -46,-6\" stroke=\"#5a3522\" stroke-width=\"5\" fill=\"none\"/></g><g transform=\"translate(165 118) scale(0.9)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#6b3f22\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><path d=\"M-4,-32 Q0,-29 4,-32\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#4f8cff\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g><path d=\"M147,72 L183,72 L178,66 L174,56 L156,56 L152,66Z\" fill=\"#a0522d\"/></svg>", "cartoon": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#ffe9b8\"/><rect x=\"60\" y=\"20\" width=\"200\" height=\"130\" rx=\"16\" fill=\"#2b2b3a\"/><rect x=\"72\" y=\"32\" width=\"176\" height=\"106\" rx=\"8\" fill=\"#9be3ff\"/><g transform=\"translate(160 88)\"><circle r=\"30\" fill=\"#ffb84d\"/><path d=\"M-26,-16 L-30,-42 L-10,-26Z M26,-16 L30,-42 L10,-26Z\" fill=\"#ffb84d\"/><circle cx=\"-10\" cy=\"-6\" r=\"7\" fill=\"#fff\"/><circle cx=\"10\" cy=\"-6\" r=\"7\" fill=\"#fff\"/><circle cx=\"-9\" cy=\"-5\" r=\"3.5\" fill=\"#1d1b3a\"/><circle cx=\"11\" cy=\"-5\" r=\"3.5\" fill=\"#1d1b3a\"/><path d=\"M-10,10 Q0,20 10,10\" stroke=\"#1d1b3a\" stroke-width=\"2.5\" fill=\"none\"/><path d=\"M-30,6 L-46,2 M-30,12 L-46,14 M30,6 L46,2 M30,12 L46,14\" stroke=\"#1d1b3a\" stroke-width=\"2\"/></g><rect x=\"140\" y=\"150\" width=\"40\" height=\"14\" fill=\"#2b2b3a\"/><rect x=\"110\" y=\"164\" width=\"100\" height=\"8\" rx=\"4\" fill=\"#2b2b3a\"/></svg>", "historical": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#bfe3ff\"/><rect y=\"140\" width=\"320\" height=\"40\" fill=\"#7fbf5a\"/><g transform=\"translate(160 140)\" fill=\"#b9b3a8\"><rect x=\"-60\" y=\"-70\" width=\"120\" height=\"70\"/><rect x=\"-80\" y=\"-100\" width=\"30\" height=\"100\"/><rect x=\"50\" y=\"-100\" width=\"30\" height=\"100\"/><path d=\"M-84,-100 L-65,-126 L-46,-100Z M46,-100 L65,-126 L84,-100Z\" fill=\"#c0392b\"/><rect x=\"-14\" y=\"-36\" width=\"28\" height=\"36\" rx=\"14\" fill=\"#6b4a2a\"/><path d=\"M-60,-70 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10\"/></g><g transform=\"translate(250 150) scale(1)\"><circle cx=\"0\" cy=\"-38\" r=\"13\" fill=\"#f6c9a0\"/><path d=\"M-13,-40 Q-12,-56 0,-55 Q12,-56 13,-40 Q8,-48 0,-46 Q-8,-48 -13,-40Z\" fill=\"#e8b74a\"/><circle cx=\"-4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><circle cx=\"4\" cy=\"-38\" r=\"1.6\" fill=\"#1d1b3a\"/><path d=\"M-4,-32 Q0,-29 4,-32\" stroke=\"#1d1b3a\" stroke-width=\"1.5\" fill=\"none\"/><rect x=\"-11\" y=\"-25\" width=\"22\" height=\"26\" rx=\"6\" fill=\"#9b5de5\"/><rect x=\"-9\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/><rect x=\"2\" y=\"1\" width=\"7\" height=\"18\" fill=\"#3a4a8a\"/></g><path d=\"M240,95 L243,84 L247,92 L250,82 L253,92 L257,84 L260,95Z\" fill=\"#ffc23d\"/></svg>", "comedy": "<svg viewBox=\"0 0 320 180\" width=\"300\" xmlns=\"http://www.w3.org/2000/svg\" style=\"max-width:100%;border-radius:14px\"><rect width=\"320\" height=\"180\" fill=\"#ffeef6\"/><g transform=\"translate(110 90)\"><circle r=\"40\" fill=\"#ffd23d\"/><path d=\"M-20,-12 Q-12,-20 -4,-12 M4,-12 Q12,-20 20,-12\" stroke=\"#1d1b3a\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-24,6 Q0,40 24,6Z\" fill=\"#1d1b3a\"/><path d=\"M-14,20 Q0,30 14,20\" fill=\"#e5484d\"/><path d=\"M-30,-4 q-6,8 0,12 M30,-4 q6,8 0,12\" fill=\"#7bdff2\"/></g><g transform=\"translate(220 95)\"><circle r=\"34\" fill=\"#ffd23d\"/><path d=\"M-16,-10 Q-10,-16 -4,-10 M4,-10 Q10,-16 16,-10\" stroke=\"#1d1b3a\" stroke-width=\"3\" fill=\"none\"/><path d=\"M-20,4 Q0,34 20,4Z\" fill=\"#1d1b3a\"/></g><text x=\"40\" y=\"40\" font-size=\"22\" font-weight=\"800\" fill=\"#e5484d\" font-family=\"sans-serif\">HA HA</text><text x=\"230\" y=\"40\" font-size=\"20\" font-weight=\"800\" fill=\"#e5484d\" font-family=\"sans-serif\">HA!</text></svg>"};
function bankQ(sk,used){
  const now=dayNum();const cands=sk.bank.map((q,i)=>({q,id:sk.id+'/'+(q.id||('i'+i))}));
  let pool=cands.filter(c=>!used.has(c.id));if(!pool.length)pool=cands;
  const score=c=>{const r=S.qs[c.id];if(!r)return -1+Math.random()*0.5;return (r[3]?1:0)+r[1]/r[0]-Math.min(1,(now-r[2])*0.08)+Math.random()*0.4};
  const sc=pool.map(c=>[score(c),c]).sort((a,b)=>a[0]-b[0]);const {q,id}=sc[0][1];
  const tipo=String(q.tipo||'mc').toLowerCase();const text=rich(q.p||'');const ex=q.x?rich(q.x):'';
  let out;const S_=x=>String(x);
  if(tipo==='vf'){const ans=/^(v|verdadero|true|si|sí)$/i.test(S_(q.r).trim())?'Verdadero':'Falso';out=mcQ(text,ans,['Verdadero','Falso'],ex||`Es ${ans.toLowerCase()}.`);out.t='vf'}
  else if(tipo==='num'){const a=parseFloat(S_(q.r).replace(',','.'));out=numQ(text,a,ex||`La respuesta es ${fmt(a)}.`,{unit:q.u||'',keys:{neg:!!q.neg||a<0,dec:!Number.isInteger(a)}});out.t='num'}
  else if(tipo==='texto'||tipo==='escritura'){const alts=[q.r].concat(q.alt||[]).map(S_);out={kind:'text',text,answer:alts[0],alts,strict:!!q.estricto,explain:ex||`La respuesta es «${esc(alts[0])}».`,t:'texto'}}
  else if(tipo==='relacionar'){out={kind:'match',text:text||'Relaciona cada elemento con su pareja.',pairs:(q.pares||[]).map(p=>[S_(p[0]),S_(p[1])]),explain:ex,t:'match'}}
  else if(tipo==='ordenar'){out={kind:'order',text:text||'Ordena:',items:(q.items||[]).map(S_),explain:ex,t:'order'}}
  else if(tipo==='huecos'){out={kind:'blanks',text:q.p?text:'Completa los huecos:',parts:parseBlanks(S_(q.texto||'')),bank:(q.banco||[]).map(S_),write:!!q.escribir,strict:!!q.estricto,explain:ex,t:'blanks'}}
  else if(tipo==='clasificar'){const g=q.grupos||{};const cats=Object.keys(g);out={kind:'classify',text:text||'Clasifica cada elemento:',cats,items:shuffle(cats.flatMap(c=>(g[c]||[]).map(t=>({t:S_(t),c})))),explain:ex,t:'classify'}}
  else if(tipo==='dictado'){const say=S_(q.texto||q.r||'');out={kind:'dictation',text:q.p?text:'Escucha y escribe lo que oyes:',say,answer:say,alts:[say].concat((q.alt||[]).map(S_)),strict:q.estricto!==false,lang:q.idioma||(sk.tema&&sk.tema.idioma)||'es',explain:ex,t:'dictation'}}
  else if(tipo==='tocar'){const raw=S_(q.texto||'').split(' ');const toks=[],tg=[];raw.forEach((w,i)=>{const mm=w.match(/^(.*)\[([^\]]+)\](.*)$/);if(mm){tg.push(i);toks.push({w:mm[1]+mm[2]+mm[3]})}else toks.push({w})});out={kind:'select',text:text||'Toca las palabras correctas:',tokens:toks,target:tg,single:!!q.una,explain:ex||`La respuesta: <b>${esc(tg.map(i=>toks[i].w).join(', '))}</b>.`,showAnswer:tg.map(i=>toks[i].w.replace(/[.,!?]/g,'')).join(', '),t:'select'}}
  else if(tipo==='abierta'){out={kind:'open',text,model:S_(q.r||''),criteria:S_(q.criterios||''),explain:ex,t:'open'}}
  else{const o=(q.o||[]).map(S_);if(!o.includes(S_(q.r)))o.push(S_(q.r));out=mcQ(text,S_(q.r),shuffle(o),ex||`La respuesta es: ${esc(q.r)}.`,{wide:o.some(x=>x.length>24)});out.t='mc'}
  if(q.svg&&/^\s*<svg/i.test(q.svg))out.vis=cleanSvg(q.svg);
  if(q.dib&&DIB[q.dib])out.vis=DIB[q.dib];
  if(!out.lang)out.lang=q.idioma||(sk.tema&&sk.tema.idioma)||undefined;if(q.decir)out.say=String(q.decir);
  Object.assign(out,{skill:sk.id,level:0,qid:id,plain:(tipo==='dictado'?'Dictado: '+out.say:tipo==='huecos'?String(q.texto||'').replace(/\[([^\]|]+)[^\]]*\]/g,'___'):String(q.p||'')).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()});
  return out;
}
function parseBlanks(s){const out=[];let last=0;s.replace(/\[([^\]]+)\]/g,(m0,inner,idx)=>{if(idx>last)out.push(s.slice(last,idx));out.push({a:inner.split('|').map(x=>x.trim())});last=idx+m0.length;return m0});if(last<s.length)out.push(s.slice(last));return out}
function makeAny(id,used){const sk=SKM[id];if(sk&&sk.bank)return bankQ(sk,used);const q=makeQ(id,levelOf(st(id)));if(!q.t)q.t=q.kind==='mc'?(q.cmp?'cmp':'mc'):q.kind==='text'?'texto':q.kind;return q}

/* ===================== selección de preguntas ===================== */
const focusOf=gid=>(S.focus&&S.focus[gid])||'on';
function weighted(ids){const w=ids.map(id=>1.15-mastery(st(id)));const t=w.reduce((a,b)=>a+b,0);let r=Math.random()*t;for(let i=0;i<ids.length;i++){r-=w[i];if(r<=0)return ids[i]}return ids[0]}
function spread(a){a=shuffle(a);for(let k=0;k<20;k++){let ok=true;for(let i=1;i<a.length;i++){if(a[i]===a[i-1]){const j=(i+1+R(0,a.length-2))%a.length;[a[i],a[j]]=[a[j],a[i]];ok=false}}if(ok)break}return a}
function buildMissionNoSrs(n,subject){
  const ex=nextExam(subject);if(!ex||n<4)return buildMissionBase(n,subject);
  const near=pendingExams().filter(e=>daysTo(e)<=daysTo(ex)+2);const ids=[...new Set(near.flatMap(e=>examSkills(e,subject)))].filter(id=>focusOf(SKM[id].group)!=='off');if(!ids.length)return buildMissionBase(n,subject);
  const k=Math.round(n*(daysTo(ex)<=3?0.6:0.4));const cap=Math.max(2,Math.ceil(k/ids.length));const out=[],cnt={};let g=0;while(out.length<k&&g++<300){const id=weighted(ids);if((cnt[id]||0)<cap){out.push(id);cnt[id]=(cnt[id]||0)+1}}
  return spread(out.concat(buildMissionBase(n-out.length,subject)));
}
function buildMissionBase(n,subject){
  let cand=ALL.filter(s=>focusOf(s.group)!=='off'&&(!subject||s.subject===subject));
  if(!cand.length)cand=ALL.filter(s=>!subject||s.subject===subject);
  const ids=cand.map(s=>s.id);const seen=ids.filter(id=>st(id).n>0);
  const lists=[ORDER,ORDER_LEN].map(o=>o.filter(id=>ids.includes(id)&&st(id).n===0));
  lists.push(cand.filter(s=>s.bank&&st(s.id).n===0).sort((a,b)=>(b.tema.creado||0)-(a.tema.creado||0)).map(s=>s.id));
  const unseen=[];while(lists.some(l=>l.length)){for(const l of lists)if(l.length)unseen.push(l.shift())}
  const prio=ids.filter(id=>focusOf(SKM[id].group)==='prio');
  const out=[],cnt={};const add=id=>{out.push(id);cnt[id]=(cnt[id]||0)+1};
  if(prio.length){const k=Math.ceil(n/2);let g=0;while(out.length<k&&g++<200){const id=weighted(prio);if((cnt[id]||0)<Math.max(2,Math.ceil(k/prio.length)))add(id)}}
  if(!seen.length){for(const id of unseen.slice(0,4)){if(out.length>=n)break;add(id);if(out.length<n)add(id)}}
  else{
    const nNew=Math.min(2,unseen.length);unseen.slice(0,nNew).forEach(id=>{if(out.length<n){add(id);if(out.length<n)add(id)}});
    const due=seen.filter(id=>isDue(st(id))).sort((a,b)=>mastery(st(a))-mastery(st(b)));
    for(const id of due){if(out.length>=n)break;if((cnt[id]||0)>=2)continue;add(id);if(mastery(st(id))<0.6&&out.length<n)add(id)}
    let g=0;while(out.length<n&&g++<200){const id=weighted(seen);if((cnt[id]||0)<(seen.length<4?3:2))add(id)}
  }
  while(out.length<n)add(pick(ids));
  return spread(out.slice(0,n));
}
function buildGroup(gid,n){const ids=ALL.filter(s=>s.group===gid).map(s=>s.id);const out=[];for(let i=0;i<n;i++)out.push(i<ids.length?ids[i]:weighted(ids));return spread(out)}

/* ===================== retos diarios, logros, tienda ===================== */
function seeded(str){let h=2166136261>>>0;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return ()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return (h%100000)/100000}}
function quests(){
  const r=seeded('q'+S.day.d);const d=S.day;
  const act=GROUPS.filter(g=>focusOf(g.id)!=='off');const tg=act.length?act[Math.floor(r()*act.length)]:null;
  const pool=[
    {id:'xp',make:()=>{const x=[30,50,80][Math.floor(r()*3)];return {text:`Gana ${x} XP`,target:x,prog:d.xp}}},
    {id:'mis',make:()=>{const x=[2,3][Math.floor(r()*2)];return {text:`Completa ${x} misiones`,target:x,prog:d.missions}}},
    {id:'ans',make:()=>{const x=[15,20,30][Math.floor(r()*3)];return {text:`Responde ${x} preguntas`,target:x,prog:d.answered}}},
    {id:'combo',make:()=>{const x=[5,7][Math.floor(r()*2)];return {text:`Consigue ${x} aciertos seguidos`,target:x,prog:d.bestCombo}}},
    {id:'perf',make:()=>({text:'Haz una misión perfecta',target:1,prog:d.perfect})},
  ];
  if(tg)pool.push({id:'grp',make:()=>({text:`Practica ${subj(tg.subject)&&subj(tg.subject).builtin?'en '+tg.name:'«'+tg.name+'»'}`,target:1,prog:d.groups.includes(tg.id)?1:0,gid:tg.id})});
  const order=pool.map(p=>[r(),p]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,3);
  return order.map((p,i)=>{const q=p.make();q.id=p.id;q.reward=[10,15,20][i];q.prog=Math.min(q.prog,q.target);q.done=q.prog>=q.target;q.claimed=d.claimed.includes(p.id);return q});
}
function claimQuests(){const out=[];for(const q of quests()){if(q.done&&!S.day.claimed.includes(q.id)){S.day.claimed.push(q.id);S.gems+=q.reward;out.push(q)}}return out}
const ACH=[
  {id:'racha',name:'Racha imparable',icon:'🔥',tiers:[3,7,14,30,60,100],val:()=>S.streak.best||0,unit:'días seguidos'},
  {id:'misiones',name:'Exploradora incansable',icon:'🚀',tiers:[1,10,25,50,100,250],val:()=>S.missions,unit:'misiones'},
  {id:'perfectas',name:'Puntería perfecta',icon:'🎯',tiers:[1,5,15,30,60],val:()=>S.perfects||0,unit:'misiones perfectas'},
  {id:'sabia',name:'Sabia del espacio',icon:'🧠',tiers:[1,5,10,20,30],val:()=>ALL.filter(s=>starsOf(st(s.id))===3).length,unit:'conceptos dominados'},
  {id:'aciertos',name:'Cerebro a tope',icon:'💡',tiers:[50,200,500,1000,2500],val:()=>S.answered||0,unit:'respuestas correctas'},
  {id:'xp',name:'Estrella fugaz',icon:'⭐',tiers:[100,500,1500,3000,6000],val:()=>S.xp,unit:'XP'},
  {id:'cromos',name:'Coleccionista',icon:'📒',tiers:[5,15,25,36],val:()=>Object.keys(S.stickers).length,unit:'cromos distintos'},
  {id:'asig',name:'Todoterreno',icon:'🌍',tiers:[2,3,4,6],val:()=>new Set(ALL.filter(s=>st(s.id).n>0).map(s=>s.subject)).size,unit:'asignaturas practicadas'},
];
function checkAch(){const out=[];for(const a of ACH){const v=a.val();let t=S.ach[a.id]||0;while(t<a.tiers.length&&v>=a.tiers[t]){t++;S.gems+=10*t;out.push({a,tier:t,reward:10*t})}S.ach[a.id]=t}return out}
const SHOP=[
  {id:'freeze',cat:'Potenciadores',name:'Protector de racha',desc:'Si un día no juegas, tu racha no se pierde. Puedes tener 2.',price:50,icon:'🧊'},
  {id:'boost',cat:'Potenciadores',name:'Doble XP',desc:'Durante 15 minutos cada acierto vale el doble.',price:40,icon:'⚡'},
  {id:'t_oceano',cat:'Fondos',name:'Océano profundo',price:80,theme:['#04263f','#0a5a7a','#0b6f8f','#0d3a5c']},
  {id:'t_atardecer',cat:'Fondos',name:'Atardecer',price:80,theme:['#2a0f2e','#8a3a3a','#c0553a','#6e1f4a']},
  {id:'t_bosque',cat:'Fondos',name:'Bosque mágico',price:80,theme:['#0b2419','#1f5b3f','#2f8a5a','#164a3a']},
  {id:'t_aurora',cat:'Fondos',name:'Aurora boreal',price:150,theme:['#0a1530','#123e5a','#2ac39a','#5a2a8f']},
];
const SHOPM=Object.fromEntries(SHOP.map(i=>[i.id,i]));
function applyTheme(){const t=S&&S.equip.theme&&SHOPM[S.equip.theme];const r=document.documentElement.style;
  if(t){r.setProperty('--bg1',t.theme[0]);r.setProperty('--bg2',t.theme[1]);r.setProperty('--glow1',t.theme[2]);r.setProperty('--glow2',t.theme[3])}else{['--bg1','--bg2','--glow1','--glow2'].forEach(k=>r.removeProperty(k))}}

/* ===================== sonido ===================== */
let AC=null;
function beep(kind){if(!S||!S.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const notes=kind===true?[660,880,1175]:kind==='win'?[523,659,784,1047]:[300,220];notes.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=kind===false?'sine':'triangle';o.frequency.value=f;const t0=AC.currentTime+i*0.09;g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(0.18,t0+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+0.22);o.connect(g).connect(AC.destination);o.start(t0);o.stop(t0+0.25)})}catch(e){}}

/* ===================== UI básica ===================== */
const $app=document.getElementById('app');
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2600)}
function starsHTML(n,max=3){let s='';for(let i=0;i<max;i++)s+=i<n?'★':'<span class="off">★</span>';return '<span class="stars">'+s+'</span>'}
function mascot(sz=84,eq){eq=eq||(S&&S.equip)||{};const body=(eq.color&&SHOPM[eq.color])?SHOPM[eq.color].color:'#fff';const hat=eq.hat&&SHOPM[eq.hat]?SHOPM[eq.hat].hat:null;
  const H={
    fiesta:'<polygon points="36,26 64,26 50,-4" fill="#ff7ab6" stroke="#d94d8f" stroke-width="2"/><circle cx="50" cy="-4" r="5" fill="#ffc23d"/><circle cx="45" cy="16" r="2.5" fill="#fff"/><circle cx="54" cy="9" r="2.5" fill="#fff"/>',
    corona:'<path d="M30 26 L33 6 L42 16 L50 0 L58 16 L67 6 L70 26 Z" fill="#ffc23d" stroke="#d99400" stroke-width="2"/><circle cx="50" cy="12" r="3" fill="#ff5fa2"/>',
    auris:'<path d="M17 52 A33 33 0 0 1 83 52" stroke="#2a2266" stroke-width="6" fill="none"/><rect x="6" y="44" width="15" height="24" rx="7" fill="#ff5fa2"/><rect x="79" y="44" width="15" height="24" rx="7" fill="#ff5fa2"/>',
    gafas:'<rect x="29" y="45" width="19" height="14" rx="5" fill="#111"/><rect x="52" y="45" width="19" height="14" rx="5" fill="#111"/><line x1="47" y1="51" x2="53" y2="51" stroke="#111" stroke-width="3"/><line x1="33" y1="48" x2="38" y2="48" stroke="#fff6" stroke-width="2"/>',
    lazo:'<polygon points="66,22 80,12 80,32" fill="#ff5fa2"/><polygon points="66,22 52,12 52,32" fill="#ff5fa2"/><circle cx="66" cy="22" r="4.5" fill="#d94d8f"/>',
    casco:'<circle cx="50" cy="54" r="45" fill="#bfe3ff26" stroke="#bfe3ff" stroke-width="4"/><path d="M22 34 A34 34 0 0 1 44 16" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>'
  };
  const ant=(hat==='fiesta'||hat==='corona')?'':'<line x1="50" y1="20" x2="50" y2="8" stroke="#c9bfff" stroke-width="4"/><circle cx="50" cy="7" r="6" fill="#ff7ab6"/>';
  return `<svg width="${sz}" height="${sz}" viewBox="0 -8 100 108">${ant}<circle cx="50" cy="54" r="34" fill="${body}" stroke="#c9bfff" stroke-width="4"/><rect x="26" y="38" width="48" height="30" rx="15" fill="#2a2266"/><circle cx="40" cy="53" r="6" fill="#7ef3d0"/><circle cx="60" cy="53" r="6" fill="#7ef3d0"/><circle cx="42" cy="51" r="2" fill="#fff"/><circle cx="62" cy="51" r="2" fill="#fff"/><path d="M44 62 Q50 66 56 62" stroke="#7ef3d0" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="16" cy="56" r="7" fill="#ffc23d"/><circle cx="84" cy="56" r="7" fill="#ffc23d"/>${hat?H[hat]:''}</svg>`}
function header(title){return `<div class="row" style="margin-bottom:10px"><button class="xbtn" id="back">‹</button><h2 style="font-size:28px;flex:1">${title}</h2><span class="pill">💎 ${S.gems}</span></div>`}
function ring(p,sz=74){const r=(sz-12)/2,c=2*Math.PI*r;return `<svg width="${sz}" height="${sz}"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" stroke="#ffffff22" stroke-width="10" fill="none"/><circle cx="${sz/2}" cy="${sz/2}" r="${r}" stroke="${p>=1?'#4fe3b0':'#ffc23d'}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.min(1,p))}" transform="rotate(-90 ${sz/2} ${sz/2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="Baloo 2" font-weight="800" font-size="${p>=1?22:18}">${p>=1?'✓':Math.round(p*100)+'%'}</text></svg>`}

function cloudBanner(){if(window.OFFLINE)return `<div class="notice" style="background:#4fd19b33;border-color:#4fd19b"><b>✈️ Sin internet:</b> todo se guarda en este dispositivo. ${window.OFFLINE_AUTO?'Cuando vuelva a haber internet, abre la app y el progreso se pasa solo.':'Al volver, pasa el progreso a la app desde la Zona de adultos.'}</div>`;const w=Store.why||'';const ext=w==='noclaude'||w==='null';
  return `<div class="notice" style="background:#ffb34733;border-color:#ffb347"><b>${ext?'Esta ventana no tiene acceso a la nube de Claude.':'No se ha podido conectar con la nube.'}</b> Lo que se haga aquí no se guarda ni cuenta para las estadísticas. ${ext?'Pasa si la app se abre en una ventana aparte o fuera de claude.ai (por ejemplo, desde la app de escritorio). Ábrela en el navegador con tu sesión iniciada:':'Recarga la página o ábrela de nuevo:'} <a href="${'https://claude.ai/artifact/ByPRQ4txGg2kHfndkYvBVW'}" target="_blank" rel="noopener" style="color:#fff;font-weight:800">abrir la app en claude.ai</a> <span style="opacity:.6;font-size:11px">(${esc(w||'local')})</span></div>`}
/* ===================== portada ===================== */
let streakNote=null;
function home(){
  ensureDay();
  const r=rank(S.xp),pct=Math.min(100,(S.xp-r.from)/(r.to-r.from)*100);
  const qs=quests();const allDone=qs.every(q=>q.claimed);
  const wd=(new Date().getDay()+6)%7,mon=dayNum()-wd;const DL=['L','M','X','J','V','S','D'];
  const week=DL.map((l,i)=>{const d=dateOfNum(mon+i);const cls=S.days.includes(d)?'on':S.iceDays.includes(d)?'ice':'';return `<span class="${cls} ${i===wd?'today':''}">${cls==='ice'?'🧊':l}</span>`}).join('');
  const gp=S.day.xp/S.goal;
  $app.innerHTML=`
  ${Store.mode!=='db'?cloudBanner():''}
  ${streakNote==='freeze'?`<div class="notice">🧊 ¡Tu protector de racha la ha salvado!</div>`:''}
  <div class="hero"><button id="avb" class="avbtn">${avatar(96)}</button><div style="flex:1"><h1>¡Hola, ${esc(S.name)}!</h1>
    <div class="row" style="margin-top:6px;flex-wrap:wrap;gap:8px"><span class="pill">🏅 ${r.name}</span><span class="pill">🔥 ${S.streak.n}</span><span class="pill">💎 ${S.gems}</span>${S.freezes?`<span class="pill">🧊 ${S.freezes}</span>`:''}${boostOn()?`<span class="boost">⚡ Doble XP</span>`:''}</div>
    <div class="lvlbar"><i style="width:${pct}%"></i></div><div style="font-size:12px;font-weight:800;opacity:.75;margin-top:4px">${S.xp} XP · ${r.to-S.xp} para el siguiente rango</div></div></div>
  <div class="goal">${ring(gp)}<div style="flex:1"><h3>${gp>=1?'¡Meta diaria cumplida!':'Meta diaria'}</h3><div style="font-weight:800;opacity:.85;font-size:14px">${S.day.xp} / ${S.goal} XP hoy · ${S.day.missions} ${S.day.missions===1?'misión':'misiones'}</div><div class="week">${week}</div></div></div>
  ${newsCard()}${srsCard()}${tipCard()}${petCard()}${progressCard()}${homeExamCard()}
  <div class="mission">
    <h2>${S.day.missions?'¡Otra misión!':'Nueva misión'}</h2>
    <div class="msel">${[{id:'mix',name:'🎲 Variado'}].concat(SUBJECTS).map(s=>`<button data-ms="${s.id}" class="${(S.msub||'mix')===s.id?'on':''}">${esc(s.name)}</button>`).join('')}</div>
    <p>${S.perMission} preguntas${(S.msub||'mix')==='mix'?' mezcladas':' de '+esc((subj(S.msub)||{name:''}).name)} · unos ${Math.round(S.perMission*0.5)} min · puedes hacer todas las que quieras</p>
    <button class="btn big" id="go">¡Despegar! 🚀</button>
  </div>
  <div class="quests"><div class="row"><h3 style="font-size:21px;flex:1">Retos de hoy</h3><span class="muted" style="font-size:13px;font-weight:800">se renuevan cada día</span></div>
    ${qs.map(q=>`<div class="quest ${q.done?'done':''}"><div class="qb"><div class="qt">${q.done?'✓ ':''}${esc(q.text)}</div><div class="qbar"><i style="width:${q.prog/q.target*100}%"></i></div></div><span class="gemtag">${q.prog}/${q.target} · 💎${q.reward}</span></div>`).join('')}
    ${allDone&&!S.day.chest?`<div class="chest"><span style="font-size:38px">🎁</span><div style="flex:1;font-weight:800">¡Has completado todos los retos!</div><button class="btn sm green" id="chest">Abrir cofre</button></div>`:S.day.chest?`<div class="chest" style="background:#e3f8ef"><span style="font-size:30px">✅</span><div style="font-weight:800">Cofre abierto. ¡Mañana habrá retos nuevos!</div></div>`:`<div class="chest"><span style="font-size:30px;filter:grayscale(1);opacity:.6">🎁</span><div style="font-weight:800;color:var(--muted)">Completa los 3 retos para abrir el cofre</div></div>`}
  </div>
  <div class="tiles4">
    <button class="tile" id="sb">Asignaturas<small>${SUBJECTS.length} ${SUBJECTS.length===1?'asignatura':'asignaturas'} · ${ALL.reduce((a,k)=>a+starsOf(st(k.id)),0)} ★</small></button>
    <button class="tile" id="sh">Mi personaje<small>Tienda · 💎 ${S.gems} gemas</small></button>
    <button class="tile" id="lg">Logros<small>${Object.values(S.ach).reduce((a,b)=>a+b,0)} medallas</small></button>
    <button class="tile" id="al">Mi álbum<small>${Object.keys(S.stickers).length} de ${STICKERS.length} cromos</small></button>
  </div>
  <div style="text-align:center;margin-top:22px;display:flex;gap:18px;justify-content:center;flex-wrap:wrap"><button class="link" id="pa">Zona de adultos</button>${window.OFFLINE?'':'<button class="link" id="dl">Preparar sin internet</button>'}${isAdult()?'<button class="link" id="sw">Cambiar de alumna</button><button class="link" id="lo">Salir</button>':''}</div>`;
  streakNote=null;
  $app.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>{S.msub=b.dataset.ms;Store.saveState(S);home()});
  if(S.msub&&S.msub!=='mix'&&!subj(S.msub))S.msub='mix';
  document.getElementById('go').onclick=()=>startQuiz(buildMission(S.perMission,S.msub&&S.msub!=='mix'?S.msub:null),'mision');
  document.getElementById('sb').onclick=subjects;document.getElementById('sh').onclick=shop;document.getElementById('avb').onclick=shop;document.getElementById('lg').onclick=achievements;document.getElementById('al').onclick=album;document.getElementById('pa').onclick=pinGate;{const dl=document.getElementById('dl');if(dl)dl.onclick=prepareOffline;const sw=document.getElementById('sw');if(sw)sw.onclick=pickStudent;const lo=document.getElementById('lo');if(lo)lo.onclick=logout;}
  const ch=document.getElementById('chest');if(ch)ch.onclick=openChest;bindExamBtns();bindNews();bindTip();bindProgress();bindPet();{const sg=document.getElementById('srsgo');if(sg)sg.onclick=()=>{const d=srsDue(null);startQuiz(Array.from({length:Math.max(6,Math.min(8,d.length*2))},(_,i)=>d[i%d.length]),'repaso:all')}}
}
function openChest(){
  const g=R(20,45),s=pickSticker();S.gems+=g+(s?0:15);if(s)S.stickers[s]=(S.stickers[s]||0)+1;S.day.chest=true;Store.saveState(S);beep('win');
  const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card result"><div style="font-size:70px" class="sticker-new">🎁</div><h3 style="font-size:28px">¡Cofre abierto!</h3><div class="reward" style="justify-content:center;font-size:20px">💎 +${g} gemas</div><div class="reward" style="justify-content:center">${s?stickerArt(s,56)+' ¡'+stickerName(s)+' para tu álbum!':'¡Colección de temporada completa! +15 💎'}</div><button class="btn" style="margin-top:14px;width:100%" id="ok">¡Genial!</button></div>`;
  document.body.appendChild(m);m.querySelector('#ok').onclick=()=>{m.remove();home()};
}

/* ===================== asignaturas y planetas ===================== */
function subjects(){
  $app.innerHTML=header('Asignaturas')+`<div class="subjects">${SUBJECTS.map(s=>{const ks=ALL.filter(k=>k.subject===s.id);const got=ks.reduce((a,k)=>a+starsOf(st(k.id)),0);
    return `<button class="subject" data-s="${s.id}" style="background:linear-gradient(135deg,${s.hex},${s.hex}bb)">${esc(s.name)}<small>${s.builtin?GROUPS.filter(g=>g.subject===s.id).length+' planetas':ks.length+(ks.length===1?' tema':' temas')} · ★ ${got}/${ks.length*3}</small></button>`}).join('')}</div>
    ${SUBJECTS.length===1?`<div class="notice" style="margin-top:16px">Aquí irán apareciendo más asignaturas a medida que se carguen fichas y temas nuevos.</div>`:''}`;
  document.getElementById('back').onclick=home;
  $app.querySelectorAll('.subject').forEach(b=>b.onclick=()=>subj(b.dataset.s).builtin?planets(b.dataset.s):subjectView(b.dataset.s));
}
let CURSUB='mat';
function planets(sid){if(sid)CURSUB=sid;sid=CURSUB;const sb=subj(sid);
  $app.innerHTML=header(esc(sb.name))+`<div class="planets">${GROUPS.filter(g=>g.subject===sid).map(p=>{const ks=ALL.filter(s=>s.group===p.id);const got=ks.reduce((a,k)=>a+starsOf(st(k.id)),0);
    return `<button class="planet" data-p="${p.id}"><div class="orb" style="--c:${p.hex};background:radial-gradient(circle at 35% 30%,#fff8,${p.hex} 45%,${p.hex})"></div><h3>${p.name}</h3><div class="stars" style="font-size:14px">★ ${got}/${ks.length*3}</div>${focusOf(p.id)==='prio'?'<span class="badge-prio">prioridad</span>':''}</button>`}).join('')}</div>
    <div style="margin-top:18px"><button class="btn big" id="all" style="background:${sb.hex};box-shadow:0 6px 0 #0004">Misión de ${esc(sb.name)}</button></div>`;
  document.getElementById('back').onclick=subjects;
  document.getElementById('all').onclick=()=>startQuiz(buildMission(S.perMission,sid),'asig:'+sid);
  $app.querySelectorAll('.planet').forEach(b=>b.onclick=()=>planet(b.dataset.p));
}
function skillRows(ks,hex){return `<div class="skill-list">${ks.map(k=>{const s=st(k.id);return `<div class="skill-row"><div style="flex:1"><b>${esc(k.name)}</b>${focusOf(k.group)==='prio'?'<span class="badge-prio">prioridad</span>':''}<div>${starsHTML(starsOf(s))}${s.n?'':' <span class="muted" style="font-size:13px;font-weight:700">· nuevo</span>'}${k.bank?` <span class="muted" style="font-size:13px;font-weight:700">· ${k.bank.length} preguntas</span>`:''}</div></div><button class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" data-learn="${k.id}">💡</button><button class="btn sm" style="background:${hex};box-shadow:0 4px 0 #0003" data-k="${k.id}">Practicar</button></div>`}).join('')}</div>`}
function bindPractice(){$app.querySelectorAll('[data-learn]').forEach(b=>b.onclick=()=>{let q;try{q=makeAny(b.dataset.learn,new Set())}catch(e){return}openHelp(q,null)});$app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=SKM[b.dataset.k];const n=k.bank?Math.min(S.perMission,Math.max(4,k.bank.length)):Math.min(6,S.perMission);startQuiz(Array(n).fill(k.id),'concepto:'+k.id)})}
function planet(pid){
  const p=grp(pid);const ks=ALL.filter(s=>s.group===pid);
  $app.innerHTML=header(p.name)+skillRows(ks,p.hex)+`<div style="margin-top:18px"><button class="btn big" id="all" style="background:${p.hex};box-shadow:0 6px 0 #0003">Misión en ${p.name}</button></div>`;
  document.getElementById('back').onclick=()=>planets();
  document.getElementById('all').onclick=()=>startQuiz(buildGroup(pid,S.perMission),'grupo:'+pid);
  bindPractice();
}
function subjectView(sid){
  const s=subj(sid);const ks=ALL.filter(k=>k.subject===sid);
  $app.innerHTML=header(esc(s.name))+skillRows(ks,s.hex)+`<div style="margin-top:18px"><button class="btn big" id="all" style="background:${s.hex};box-shadow:0 6px 0 #0003">Misión de ${esc(s.name)}</button></div>`;
  document.getElementById('back').onclick=subjects;
  document.getElementById('all').onclick=()=>startQuiz(buildMission(S.perMission,sid),'asig:'+sid);
  bindPractice();
}

/* ===================== álbum, tienda, logros ===================== */
function albumOld(){
  const got=Object.keys(S.stickers).length;
  $app.innerHTML=header('Mi álbum')+`<p style="font-weight:700;opacity:.85;margin:0">Monstruitos de la galaxia: ${got} de ${STICKERS.length}. Cada misión te regala uno, las perfectas dos, y los cofres uno más. Los ✦ brillantes son muy difíciles de conseguir.</p><div class="album">${STICKERS.map((s,i)=>S.stickers[s]?`<div class="stk ${i>=RARE_FROM?'rare':''}">${monster(i,62)}<span class="mn">${MON_NAMES[i]}</span>${S.stickers[s]>1?`<span class="cnt">×${S.stickers[s]}</span>`:''}</div>`:`<div class="stk miss ${i>=RARE_FROM?'rare':''}">${i>=RARE_FROM?'✦':'?'}</div>`).join('')}</div>`;
  document.getElementById('back').onclick=home;
}

let SHOPCAT='Ropa',TRY=null;
const SHOP_CATS=['Ropa','Cabeza','Cara','En la mano','En la espalda','Mascota','Peinado','Color de pelo','Piel','Fondos','Potenciadores'];
const owns=it=>it.price===0||S.owned.includes(it.id);
function shop(){
  const prev=Object.assign({},S.av);if(TRY&&TRY.slot)prev[TRY.slot]=TRY.val;
  let items='';
  if(SHOPCAT==='Fondos'||SHOPCAT==='Potenciadores'){
    const list=SHOP.filter(i=>SHOPCAT==='Fondos'?i.theme:(i.id==='freeze'||i.id==='boost'));
    items=list.map(i=>{let btn;
      if(i.id==='freeze')btn=S.freezes>=2?`<button class="btn sm ghost" style="background:#eee;color:#888;box-shadow:none" disabled>Tienes 2</button>`:`<button class="btn sm" data-buy="${i.id}">💎 ${i.price}</button>`;
      else if(i.id==='boost')btn=boostOn()?`<button class="btn sm ghost" style="background:#ffe9a8;color:#7a5500;box-shadow:none" disabled>Activo ${Math.ceil((S.boost-Date.now())/60000)} min</button>`:`<button class="btn sm" data-buy="${i.id}">💎 ${i.price}</button>`;
      else btn=S.owned.includes(i.id)?(S.equip.theme===i.id?`<button class="btn sm green" data-eqt="${i.id}">Puesto ✓</button>`:`<button class="btn sm ghost hb2" data-eqt="${i.id}">Ponerlo</button>`):`<button class="btn sm" data-buy="${i.id}" ${S.gems<i.price?'style="opacity:.45"':''}>💎 ${i.price}</button>`;
      const ic=i.icon?`<span style="font-size:42px">${i.icon}</span>`:`<div style="width:100px;height:64px;border-radius:12px;background:linear-gradient(135deg,${i.theme[0]},${i.theme[2]})"></div>`;
      return `<div class="item"><div class="ic">${ic}</div><b>${i.name}</b>${i.desc?`<p>${i.desc}</p>`:''}${btn}</div>`}).join('');
  }else{
    const list=AV_ITEMS.filter(i=>i.cat===SHOPCAT);const optional=OPTIONAL_SLOTS.includes(list[0].slot);
    items=(optional?[{id:'none',slot:list[0].slot,val:null,name:'Nada',price:0}]:[]).concat(list).map(i=>{const on=(S.av[i.slot]||null)===i.val;const own=owns(i);
      const ic=i.sw?`<div class="swatch" style="background:${i.sw.startsWith('url')?'linear-gradient(90deg,#ff5fa2,#ffc23d,#4fd19b,#4f8cff)':i.sw}"></div>`:avatar(92,Object.assign({},S.av,{[i.slot]:i.val}));
      const btn=on?`<button class="btn sm green" disabled style="opacity:1">Puesto ✓</button>`:own?`<button class="btn sm ghost hb2" data-eq="${i.id}">Ponérmelo</button>`:`<button class="btn sm" data-buy="${i.id}" ${S.gems<i.price?'style="opacity:.45"':''}>💎 ${i.price}</button>`;
      return `<div class="item ${TRY&&TRY.id===i.id?'trying':''}" data-try="${i.id}"><div class="ic av">${ic}</div><b>${i.name}</b>${btn}</div>`}).join('');
  }
  $app.innerHTML=header('Mi personaje')+`<div class="stage">${avatar(190,prev)}<div><div class="baloo" style="font-size:26px">${esc(S.name)}</div><p style="font-weight:700;opacity:.85;margin:4px 0 0;font-size:14px">${TRY?`Probándote: <b>${esc(TRY.name)}</b>`:'Toca cualquier cosa para probártela antes de comprarla.'}</p><p style="font-weight:700;opacity:.7;margin:6px 0 0;font-size:13px">Las gemas se ganan con misiones, retos, cofres y logros.</p></div></div>
  <div class="tabs" style="margin-top:12px">${SHOP_CATS.map(c=>`<button class="${SHOPCAT===c?'on':''}" data-cat="${c}">${c}</button>`).join('')}</div><div class="shopgrid">${items}</div>`;
  document.getElementById('back').onclick=()=>{TRY=null;home()};
  $app.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{SHOPCAT=b.dataset.cat;TRY=null;shop()});
  $app.querySelectorAll('[data-try]').forEach(c=>c.onclick=e=>{if(e.target.closest('button'))return;const id=c.dataset.try;TRY=id==='none'?{slot:AV_ITEMS.find(x=>x.cat===SHOPCAT).slot,val:null,name:'Nada',id:'none'}:AVM[id];shop()});
  $app.querySelectorAll('[data-eq]').forEach(b=>b.onclick=()=>{const id=b.dataset.eq;if(id==='none'){const sl=AV_ITEMS.find(x=>x.cat===SHOPCAT).slot;S.av[sl]=null}else{const it=AVM[id];S.av[it.slot]=it.val}TRY=null;Store.saveState(S);shop()});
  $app.querySelectorAll('[data-eqt]').forEach(b=>b.onclick=()=>{const i=SHOPM[b.dataset.eqt];S.equip.theme=S.equip.theme===i.id?null:i.id;applyTheme();Store.saveState(S);shop()});
  $app.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const id=b.dataset.buy;const it=AVM[id]||SHOPM[id];if(S.gems<it.price){toast(`Te faltan ${it.price-S.gems} gemas`);return}
    S.gems-=it.price;if(id==='freeze')S.freezes++;else if(id==='boost')S.boost=Date.now()+15*60000;else{S.owned.push(id);if(AVM[id])S.av[it.slot]=it.val;else{S.equip.theme=id;applyTheme()}}
    TRY=null;beep('win');Store.saveState(S);toast('¡Conseguido!');shop()});
}
function achievements(){
  $app.innerHTML=header('Logros')+`<div class="achs">${ACH.map(a=>{const t=S.ach[a.id]||0,v=a.val(),next=a.tiers[t];const prev=t?a.tiers[t-1]:0;const p=next?Math.min(1,(v-prev)/(next-prev)):1;
    return `<div class="ach"><div class="ai" style="${t?'':'filter:grayscale(1);opacity:.55'}">${a.icon}${t?`<small>${t}</small>`:''}</div><div style="flex:1"><b style="font-family:'Baloo 2';font-size:19px">${a.name}</b><div class="muted" style="font-size:13px;font-weight:700">${next?`${Math.min(v,next)} / ${next} ${a.unit}`:`¡Completado! ${v} ${a.unit}`}</div><div class="qbar"><i style="width:${p*100}%"></i></div></div><span class="gemtag">${next?'💎'+10*(t+1):'🏆'}</span></div>`}).join('')}</div>`;
  document.getElementById('back').onclick=home;
}

/* ===================== cuestionario ===================== */
const TYPE_LABEL={accent:'Poner la tilde',select:'Seleccionar en el texto',clock:'Poner la hora',mc:'Opción múltiple',cmp:'Comparar (<, >, =)',vf:'Verdadero / falso',num:'Respuesta numérica',texto:'Escritura',match:'Relacionar',order:'Ordenar',blanks:'Completar huecos',classify:'Clasificar',dictation:'Dictado',open:'Respuesta abierta'};
const PAIRC=['#4f8cff','#ff8a3d','#22b996','#a66bff','#ff5fa2','#f2b31b','#00b8d9','#e5484d'];
const sNorm=s=>String(s).toLowerCase().replace(/^[\s.,;:!?¡¿"«»]+|[\s.,;:!?¡¿"«»]+$/g,'').replace(/\s+/g,' ').trim();
const eqText=(a,b,strict)=>strict?sNorm(a)===sNorm(b):norm(a)===norm(b);
let Z=null;
function startQuiz(list,mode){ensureDay();Z={list:list.slice(),mode,i:0,items:[],combo:0,maxCombo:0,xp:0,start:Date.now(),retries:0,used:new Set()};nextQ()}
function nextQ(){
  if(Z.i>=Z.list.length)return finish();
  const id=Z.list[Z.i];let q;try{q=makeAny(id,Z.used)}catch(e){console.error(e);Z.i++;return nextQ()}
  if(q.qid)Z.used.add(q.qid);Z.q=q;Z.t0=Date.now();Z.input='';Z.answered=false;
  const sk=SKM[id],g=grp(sk.group),sub=subj(sk.subject);
  const canRead=TTS.ok()&&q.kind!=='dictation';
  $app.innerHTML=`<div class="qtop"><button class="xbtn" id="quit">✕</button><div class="prog"><i style="width:${Z.i/Z.list.length*100}%"></i></div><div class="combo">${Z.combo>=2?'×'+Z.combo+' 🔥':''}</div></div>
  <div class="card qcard" id="qc"><div class="row" style="gap:8px;align-items:flex-start"><div style="flex:1"><span class="qtag" style="background:${g?g.hex:sub.hex}">${sk.subject==='mat'?'':esc(sub.name)+' · '}${esc(sk.name)}</span>${boostOn()?' <span class="boost">⚡ x2</span>':''}</div>${canRead?'<button class="spk" id="read" title="Leer en voz alta">🔊</button>':''}</div>
    <div class="qtext">${q.text}</div>${q.vis?`<div class="qvis">${q.vis}</div>`:''}
    <div class="answer" id="ans"></div><div id="fb"></div></div>`;
  document.getElementById('quit').onclick=confirmQuit;
  const rd=document.getElementById('read');if(rd)rd.onclick=()=>TTS.say(readable(q),q.lang||'es');
  const ans=document.getElementById('ans');
  ({accent:renderAccent,select:renderSelect,clock:renderClock,num:renderNum,text:renderText,match:renderMatch,order:renderOrder,classify:renderClassify,blanks:renderBlanks,dictation:renderDictation,open:renderOpen}[q.kind]||renderMC)(q,ans);afterQ(q,sk);
}
function readable(q){if(q.say)return q.say;let t=q.plain||'';if(q.kind==='mc'&&!q.cmp)t+='. Opciones: '+q.options.join('; ');return t.replace(/×/g,' por ').replace(/−/g,' menos ').replace(/:/g,' entre ')}
function chkBtn(dis){return `<button class="btn green" id="chk" style="width:100%;margin-top:14px;${dis?'opacity:.45;pointer-events:none':''}">Comprobar</button>`}
/* --- simples --- */
function renderMC(q,el){const cls=q.cmp?'opt cmp':'opt';const one=q.wide||q.options.some(o=>o.length>26);
  el.innerHTML=`<div class="opts ${one?'one':''}" style="${q.cmp&&q.options.length===3?'grid-template-columns:repeat(3,1fr)':''}">${q.options.map(o=>`<button class="${cls}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(Z.answered)return;const given=b.dataset.o,ok=given===q.answer;
    el.querySelectorAll('.opt').forEach(x=>{if(x.dataset.o===q.answer)x.classList.add('right');else if(x.dataset.o===given)x.classList.add('wrong')});resolve(ok,given,q.answer)})}
function renderNum(q,el){
  el.innerHTML=`<div class="display" id="disp"></div><div class="keypad">${['7','8','9','⌫','4','5','6',q.keys&&q.keys.neg?'−':'','1','2','3',q.keys&&q.keys.dec?',':'','0'].map(k=>k===''?'<span></span>':`<button class="key" data-k="${k}">${k}</button>`).join('')}<button class="key ok" data-k="ok" style="grid-column:span 3">Comprobar</button></div>`;
  el.querySelectorAll('.key').forEach(b=>b.onclick=()=>press(b.dataset.k));renderDisp();
}
function renderDisp(){const d=document.getElementById('disp');if(!d)return;d.innerHTML=(Z.input?`<span>${esc(Z.input)}</span>`:'<span class="ph">?</span>')+(Z.q.unit?`<span class="unit">${esc(Z.q.unit)}</span>`:'')}
function press(k){if(Z.answered){if(k==='ok')advance();return}
  if(k==='⌫')Z.input=Z.input.slice(0,-1);
  else if(k==='ok'){if(Z.input&&Z.input!=='−')submitNum(Z.input);return}
  else if(k==='−'){Z.input=Z.input.startsWith('−')?Z.input.slice(1):'−'+Z.input}
  else if(k===','){if(!Z.input.includes(','))Z.input=(Z.input===''||Z.input==='−'?Z.input+'0':Z.input)+','}
  else if(Z.input.replace(/[−,]/g,'').length<9)Z.input+=k;
  renderDisp();
}
function submitNum(given){const q=Z.q;const v=parseFloat(given.replace('−','-').replace(',','.'));const ok=Math.abs(v-q.answer)<1e-6;
  const d=document.getElementById('disp');d.style.background=ok?'#e3f8ef':'#fde8e8';d.style.color=ok?'#0d6b4a':'#b03434';
  if(!ok)document.querySelector('.keypad').style.display='none';
  resolve(ok,given,fmt(q.answer)+(q.unit?' '+q.unit:''))}
function textInput(ph){return `<input class="tinput" id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${ph||'Escribe tu respuesta'}">`}
function bindText(el,onGo){const tin=document.getElementById('tin');setTimeout(()=>tin.focus(),50);const go=()=>{if(Z.answered){advance();return}if(tin.value.trim())onGo(tin.value.trim(),tin)};document.getElementById('chk').onclick=go;tin.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}}}
function markInput(tin,ok){tin.readOnly=true;tin.style.background=ok?'#e3f8ef':'#fde8e8';tin.style.borderColor=ok?'var(--ok)':'var(--ko)';const c=document.getElementById('chk');if(c)c.style.display='none'}
function renderText(q,el){el.innerHTML=textInput()+chkBtn();bindText(el,(v,tin)=>{const ok=q.alts.some(a=>eqText(a,v,q.strict));markInput(tin,ok);resolve(ok,v,q.answer)})}
function renderDictation(q,el){
  el.innerHTML=`<div style="text-align:center;margin:6px 0 14px"><button class="btn" id="say" style="font-size:22px">🔊 Escuchar</button> <button class="btn sm ghost" id="slow" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff">🐢 Despacio</button></div>`+textInput('Escribe lo que oyes')+chkBtn();
  const play=slow=>TTS.say(q.say,q.lang,slow?0.7:0.95);
  document.getElementById('say').onclick=()=>play(false);document.getElementById('slow').onclick=()=>play(true);
  if(!TTS.ok())el.insertAdjacentHTML('afterbegin','<div class="notice" style="color:var(--ink);background:#fff7e0">El audio no está disponible aquí: pide a un adulto que te lo lea.</div>');
  bindText(el,(v,tin)=>{const ok=q.alts.some(a=>eqText(a,v,q.strict));markInput(tin,ok);resolve(ok,v,q.answer)})}
/* --- poner la tilde --- */
function renderAccent(q,el){let sel=null;const L=[...q.bare],V='aeiou',A='áéíóú';
  const draw=()=>{el.innerHTML=`<div class="acc">${L.map((c,i)=>V.includes(c)?`<button class="al ${sel===i?'on':''}" data-i="${i}">${sel===i?A[V.indexOf(c)]:c}</button>`:`<span class="al cons">${esc(c)}</span>`).join('')}</div><div style="text-align:center;margin-top:12px"><button class="btn sm ${sel==='none'?'':'ghost hb2'}" id="nt">No lleva tilde</button></div>`+chkBtn(sel===null);
    el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{if(Z.answered)return;const i=+b.dataset.i;sel=sel===i?null:i;draw()});
    document.getElementById('nt').onclick=()=>{if(Z.answered)return;sel=sel==='none'?null:'none';draw()};
    const c=document.getElementById('chk');if(c)c.onclick=()=>{if(Z.answered)return;const given=sel==='none'?q.bare:L.map((ch,i)=>i===sel?A[V.indexOf(ch)]:ch).join('');const ok=given===q.word;
      el.querySelector('.acc').classList.add(ok?'right':'wrong');el.querySelectorAll('button').forEach(b=>b.disabled=true);c.style.display='none';
      if(!ok)el.insertAdjacentHTML('beforeend',`<div class="acc good">${[...q.word].map(ch=>`<span class="al ${A.includes(ch)?'tl':''}">${esc(ch)}</span>`).join('')}</div>`);
      resolve(ok,sel==='none'?q.bare+' (sin tilde)':given,q.word)}};
  draw();
}
/* --- seleccionar palabras --- */
function renderSelect(q,el){const sel=new Set();
  const draw=()=>{el.innerHTML=`<div class="seltext ${q.syll?'syl':''}">${q.tokens.map((t,i)=>`<button class="sw ${sel.has(i)?'on':''}" data-w="${i}">${esc(t.w)}</button>`).join(q.syll?'<span class="sdash">-</span>':' ')}</div>`+chkBtn(sel.size===0);
    el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{if(Z.answered)return;const i=+b.dataset.w;if(q.single){const had=sel.has(i);sel.clear();if(!had)sel.add(i)}else{sel.has(i)?sel.delete(i):sel.add(i)}draw()});
    const c=document.getElementById('chk');if(c)c.onclick=()=>{if(Z.answered)return;const T=new Set(q.target);let good=0;q.tokens.forEach((_,i)=>{if(sel.has(i)===T.has(i))good++});const ok=good===q.tokens.length;
      el.querySelectorAll('[data-w]').forEach(b=>{const i=+b.dataset.w;b.disabled=true;if(q.tokens[i].fix&&T.has(i))b.textContent=q.tokens[i].fix;if(sel.has(i)&&T.has(i))b.classList.add('right');else if(sel.has(i))b.classList.add('wrong');else if(T.has(i))b.classList.add('miss')});c.style.display='none';
      const hits=q.target.filter(i=>sel.has(i)).length,fp=[...sel].filter(i=>!T.has(i)).length;
      resolve(ok,[...sel].sort((a,b)=>a-b).map(i=>q.tokens[i].w).join(' ')||'—',q.showAnswer||q.target.map(i=>q.tokens[i].w).join(' '),{part:Math.max(0,(hits-fp))/Math.max(1,q.target.length)})}};
  draw();
}
/* --- reloj interactivo --- */
function renderClock(q,el){let t=q.start?((q.start.h%12)*60+q.start.m):0;
  const draw=()=>{const hh=Math.floor(t/60)%12||12,mm=t%60;el.innerHTML=`<div style="text-align:center">${svgClock(hh,mm,220)}</div><div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px"><button class="btn sm ghost hb2" data-t="-60">−1 h</button><button class="btn sm" data-t="60">+1 h</button><button class="btn sm ghost hb2" data-t="-5">−5 min</button><button class="btn sm" data-t="5">+5 min</button><button class="btn sm" data-t="15">+15 min</button></div>`+chkBtn();
    el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(Z.answered)return;t=((t+ +b.dataset.t)%720+720)%720;draw()});
    document.getElementById('chk').onclick=()=>{if(Z.answered)return;const hh2=Math.floor(t/60)%12||12,mm2=t%60;const th=q.target.h%12||12;const ok=hh2===th&&mm2===q.target.m;document.getElementById('chk').style.display='none';el.querySelectorAll('[data-t]').forEach(b=>b.disabled=true);resolve(ok,h12(hh2,mm2),h12(th,q.target.m))}};
  draw();
}
/* --- relacionar --- */
function renderMatch(q,el){
  const L=q.pairs.map(p=>p[0]);let order=shuffle(q.pairs.map((_,i)=>i));if(q.pairs.length>1&&order.every((v,i)=>v===i))order=order.reverse();
  const Rt=order.map(i=>q.pairs[i][1]);const asg={};let sel=null;
  const draw=()=>{
    const colorL=i=>asg[i]!==undefined?PAIRC[i%8]:null;const owner=j=>{const k=Object.keys(asg).find(k=>asg[k]===j);return k===undefined?null:+k};
    el.innerHTML=`<div class="match"><div class="mcol">${L.map((t,i)=>{const c=colorL(i);return `<button class="mi ${sel===i?'sel':''}" data-l="${i}" ${c?`style="border-color:${c};background:${c}22"`:''}>${esc(t)}</button>`}).join('')}</div><div class="mcol">${Rt.map((t,j)=>{const o=owner(j);const c=o!==null?PAIRC[o%8]:null;return `<button class="mi" data-r="${j}" ${c?`style="border-color:${c};background:${c}22"`:''}>${esc(t)}</button>`}).join('')}</div></div>
    <p class="muted" style="font-size:13px;font-weight:700;text-align:center;margin:8px 0 0">Toca un elemento de la izquierda y luego su pareja de la derecha.</p>`+chkBtn(Object.keys(asg).length<L.length);
    el.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const i=+b.dataset.l;if(asg[i]!==undefined)delete asg[i];sel=i;draw()});
    el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const j=+b.dataset.r;const o=owner(j);if(sel===null){if(o!==null){delete asg[o];draw()}return}if(o!==null)delete asg[o];asg[sel]=j;sel=null;const nx=L.findIndex((_,i)=>asg[i]===undefined);if(nx>=0)sel=nx;draw()});
    const c=document.getElementById('chk');if(c)c.onclick=check;
  };
  const check=()=>{const res=L.map((_,i)=>Rt[asg[i]]===q.pairs[i][1]);const ok=res.every(Boolean);
    el.querySelectorAll('[data-l]').forEach(b=>{const i=+b.dataset.l;b.classList.add(res[i]?'right':'wrong');b.disabled=true});el.querySelectorAll('[data-r]').forEach(b=>b.disabled=true);document.getElementById('chk').style.display='none';
    resolve(ok,L.map((t,i)=>`${t} → ${Rt[asg[i]]}`).join(' · '),q.pairs.map(p=>`${p[0]} → ${p[1]}`).join(' · '),{part:res.filter(Boolean).length/res.length})};
  sel=0;draw();
}
/* --- ordenar --- */
function renderOrder(q,el){
  let pool=shuffle(q.items.map((_,i)=>i));if(pool.length>1&&pool.every((v,i)=>v===i))pool=pool.reverse();const seq=[];
  const draw=()=>{
    el.innerHTML=`<div class="seq">${seq.length?seq.map((i,k)=>`<button class="chip on" data-s="${k}"><small>${k+1}</small>${esc(q.items[i])}</button>`).join(''):'<span class="muted" style="font-weight:700">Toca los elementos en orden</span>'}</div><div class="pool">${pool.map(i=>`<button class="chip" data-p="${i}">${esc(q.items[i])}</button>`).join('')}</div>`+chkBtn(pool.length>0);
    el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const i=+b.dataset.p;pool=pool.filter(x=>x!==i);seq.push(i);draw()});
    el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const k=+b.dataset.s;pool.push(seq[k]);seq.splice(k,1);draw()});
    const c=document.getElementById('chk');if(c)c.onclick=()=>{const res=seq.map((i,k)=>q.items[i]===q.items[k]);const ok=res.every(Boolean);
      el.querySelectorAll('[data-s]').forEach(b=>{b.classList.add(res[+b.dataset.s]?'right':'wrong');b.disabled=true});c.style.display='none';
      resolve(ok,seq.map(i=>q.items[i]).join(' → '),q.items.join(' → '),{part:res.filter(Boolean).length/res.length})};
  };draw();
}
/* --- clasificar --- */
function renderClassify(q,el){
  const ch={};
  const draw=()=>{
    el.innerHTML=`<div class="clsf">${q.items.map((it,i)=>`<div class="crow"><div class="ct">${esc(it.t)}</div><div class="seg2">${q.cats.map((c,k)=>`<button class="${ch[i]===c?'on':''}" data-i="${i}" data-c="${esc(c)}" style="${ch[i]===c?`background:${PAIRC[k%8]};border-color:${PAIRC[k%8]}`:''}">${esc(c)}</button>`).join('')}</div></div>`).join('')}</div>`+chkBtn(Object.keys(ch).length<q.items.length);
    el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ch[+b.dataset.i]=b.dataset.c;draw()});
    const c=document.getElementById('chk');if(c)c.onclick=()=>{const res=q.items.map((it,i)=>ch[i]===it.c);const ok=res.every(Boolean);
      el.querySelectorAll('.crow').forEach((r,i)=>{r.classList.add(res[i]?'right':'wrong');r.querySelectorAll('button').forEach(b=>b.disabled=true)});c.style.display='none';
      resolve(ok,q.items.map((it,i)=>`${it.t}: ${ch[i]}`).join(' · '),q.items.map(it=>`${it.t}: ${it.c}`).join(' · '),{part:res.filter(Boolean).length/res.length})};
  };draw();
}
/* --- huecos --- */
function renderBlanks(q,el){
  const blanks=q.parts.filter(p=>typeof p!=='string');
  const opts=q.write?null:shuffle([...new Set(blanks.map(b=>b.a[0]).concat(q.bank||[]))]);
  let n=0;
  el.innerHTML=`<div class="blanks">${q.parts.map(p=>{if(typeof p==='string')return rich(p);const k=n++;return q.write?`<input class="bl" data-b="${k}" autocomplete="off" spellcheck="false" size="${Math.max(4,p.a[0].length+1)}">`:`<select class="bl" data-b="${k}"><option value="">…</option>${(p.opts?shuffle(p.opts):opts).map(o=>`<option>${esc(o)}</option>`).join('')}</select>`}).join('')}</div>`+chkBtn();
  const ins=[...el.querySelectorAll('.bl')];if(q.write&&ins[0])setTimeout(()=>ins[0].focus(),50);
  ins.forEach((inp,k)=>{if(q.write)inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(ins[k+1])ins[k+1].focus();else document.getElementById('chk').click()}}});
  document.getElementById('chk').onclick=()=>{if(Z.answered){advance();return}const vals=ins.map(i=>i.value.trim());if(vals.some(v=>!v)){toast('Completa todos los huecos');return}
    const res=blanks.map((b,k)=>b.a.some(a=>eqText(a,vals[k],q.strict)));const ok=res.every(Boolean);
    ins.forEach((i,k)=>{i.disabled=true;i.classList.add(res[k]?'right':'wrong')});document.getElementById('chk').style.display='none';
    resolve(ok,vals.join(' / '),blanks.map(b=>b.a[0]).join(' / '),{part:res.filter(Boolean).length/res.length})};
}
/* --- respuesta abierta --- */
function renderOpen(q,el){
  el.innerHTML=`<textarea class="tarea" id="ta" placeholder="Escribe aquí tu respuesta con tus palabras"></textarea>`+chkBtn();
  setTimeout(()=>document.getElementById('ta').focus(),50);
  document.getElementById('chk').onclick=async()=>{const v=document.getElementById('ta').value.trim();if(!v){toast('Escribe tu respuesta');return}
    const c=document.getElementById('chk');c.textContent='Corrigiendo…';c.style.pointerEvents='none';
    const r=await gradeOpen(q,v);document.getElementById('ta').readOnly=true;
    if(r){c.style.display='none';q.explain=`${esc(r.comentario||'')}${q.model?`<div style="margin-top:6px"><b>Respuesta modelo:</b> ${rich(q.model)}</div>`:''}`;resolve(!!r.correcta,v,q.model||'—',{open:true,comment:r.comentario})}
    else{c.style.display='none';el.insertAdjacentHTML('beforeend',`<div class="feedback ok" style="background:#f3f1ff;color:var(--ink)"><b>Compara con la respuesta modelo:</b><div style="margin-top:6px">${rich(q.model||'')}</div><div class="row" style="margin-top:12px;gap:10px"><button class="btn sm green" id="sy">La tenía bien</button><button class="btn sm ghost" style="background:#fde8e8;color:#b03434;box-shadow:0 4px 0 #f3c4c4" id="sn">No del todo</button></div></div>`);
      document.getElementById('sy').onclick=()=>resolve(true,v,q.model,{self:true});document.getElementById('sn').onclick=()=>resolve(false,v,q.model,{self:true})}
  };
}
async function gradeOpen(q,txt){
  if(!AI.fn)return null;
  try{const r=await AI.fn.json(`Eres maestra de 4.º de Primaria y corriges una respuesta corta de una alumna.
Pregunta: ${q.plain}
Respuesta modelo: ${q.model}
${q.criteria?'Criterios de corrección: '+q.criteria+'\n':''}Respuesta de la alumna: """${txt.slice(0,1500)}"""
Dala por buena si recoge las ideas esenciales aunque use otras palabras o tenga faltas de ortografía. Responde solo con JSON: {"correcta": true o false, "comentario": "1-2 frases dirigidas a la niña, cercanas, en español de España, sin emojis, diciendo qué ha hecho bien o qué le falta"}`,{modelTier:'quick',cache:false});
    if(r&&typeof r.correcta==='boolean')return r}catch(e){}
  return null;
}
/* --- resolución común --- */
document.addEventListener('keydown',e=>{if(!Z||!Z.q||!document.getElementById('qc'))return;const tag=(e.target&&e.target.tagName)||'';if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
  if(Z.q.kind==='num'){if(/^[0-9]$/.test(e.key))press(e.key);else if(e.key==='Backspace')press('⌫');else if(e.key==='Enter')press('ok');else if(e.key===','||e.key==='.'){if(Z.q.keys&&Z.q.keys.dec)press(',')}else if(e.key==='-'){if(Z.q.keys&&Z.q.keys.neg)press('−')}}
  else if(e.key==='Enter'&&Z.answered)advance();
});
function resolve(ok,given,shown,opt={}){
  if(Z.answered)return;Z.answered=true;const q=Z.q;
  record(q,ok);const sk=SKM[q.skill];
  if(!S.day.groups.includes(sk.group))S.day.groups.push(sk.group);if(!S.day.subjects.includes(sk.subject))S.day.subjects.push(sk.subject);
  Z.items.push({s:q.skill,l:q.level,t:q.t,q:q.plain,a:String(given).slice(0,400),c:String(shown).slice(0,400),ok,ms:Date.now()-Z.t0,m:q.meta||null,p:opt.part!==undefined?Math.round(opt.part*100)/100:undefined,self:opt.self||undefined});
  if(ok){Z.combo++;Z.maxCombo=Math.max(Z.maxCombo,Z.combo);let g=10+Math.min(10,Math.max(0,Z.combo-2)*2);if(['match','order','classify','blanks','open','select'].includes(q.kind))g+=5;if(boostOn())g*=2;Z.xp+=g;floatXP('+'+g)}
  else{Z.combo=0;if(Z.mode==='mision'&&Z.retries<2&&!Z.list.slice(Z.i+1).includes(q.skill)){Z.list.push(q.skill);Z.retries++}}
  beep(ok);document.getElementById('qc').classList.add(ok?'pop':'shake');
  const praise=pick(['¡Genial!','¡Muy bien!','¡Bravo!','¡Perfecto!','¡Así se hace!','¡Toma ya!']);
  const complex=['match','order','classify','blanks','open','select','accent'].includes(q.kind);
  const fb=document.getElementById('fb');
  if(ok)fb.innerHTML=`<div class="feedback ok"><b>${praise}</b>${Z.combo>=3?` <span>${Z.combo} seguidas</span>`:''}${opt.open&&opt.comment?`<div style="margin-top:6px">${esc(opt.comment)}</div>`:''}</div>${complex?'<div style="margin-top:14px"><button class="btn green" id="nx" style="width:100%">Seguir</button></div>':''}`;
  else fb.innerHTML=`<div class="feedback ko"><b>${opt.part>0?`Casi: ${Math.round(opt.part*100)}% bien.`:'Casi.'} ${opt.open?'':'La respuesta correcta es:'}</b>${opt.open?'':`<div style="margin-top:4px;font-weight:800">${esc(shown)}</div>`}${q.explain?`<div style="margin-top:6px">${q.explain}</div>`:''}</div><div class="row" style="margin-top:14px;gap:10px">${hasHelp(q)?'<button class="btn" id="hlp" style="flex:1;background:#ffc23d;color:#5a3d00;box-shadow:0 6px 0 #d99a00">💡 Ver cómo se hace</button>':''}<button class="btn green" id="nx" style="flex:1">Seguir</button></div>`;
  const hl=document.getElementById('hlp');if(hl)hl.onclick=()=>openHelp(q,given);
  const nx=document.getElementById('nx');if(nx){nx.onclick=advance;setTimeout(()=>nx.focus(),30)}
  else setTimeout(()=>{if(Z&&Z.q===q)advance()},1000);
}
function advance(){if(!Z)return;Z.i++;nextQ()}
function floatXP(t){const d=document.createElement('div');d.className='floatxp';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),1000)}
function confirmQuit(){
  const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card" style="text-align:center"><h3 style="font-size:26px">¿Salir de la misión?</h3><p class="muted" style="font-weight:700">Lo que has respondido se guarda, pero no ganarás el cromo.</p><div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm ghost" style="color:var(--ink);background:#eee" id="no">Seguir jugando</button><button class="btn sm" id="si">Salir</button></div></div>`;
  document.body.appendChild(m);m.querySelector('#no').onclick=()=>m.remove();
  m.querySelector('#si').onclick=async()=>{m.remove();if(Z.items.length)await saveSession(false);Z=null;home()};
}
function bumpStreak(){const t=today();if(!S.days.includes(t)){S.days.push(t);S.days=S.days.slice(-120)}if(S.streak.last!==t){const y=today(Date.now()-DAY);S.streak.n=(S.streak.last===y)?S.streak.n+1:1;S.streak.last=t;S.streak.best=Math.max(S.streak.best||0,S.streak.n)}}
async function saveSession(complete){
  ensureDay();const ok=Z.items.filter(x=>x.ok).length;
  const sess={id:Date.now()+'-'+Math.random().toString(36).slice(2,7),ts:Date.now(),day:today(),mode:Z.mode,complete,n:Z.items.length,ok,ms:Date.now()-Z.start,xp:Z.xp,items:JSON.parse(JSON.stringify(Z.items))};
  S.xp+=Z.xp;S.day.xp+=Z.xp;S.week.xp+=Z.xp;S.day.answered+=Z.items.length;S.answered=(S.answered||0)+ok;S.day.bestCombo=Math.max(S.day.bestCombo,Z.maxCombo);
  if(complete||Z.items.length>=3)bumpStreak();
  if(complete){S.missions++;S.day.missions++}
  Store.saveState(S);await Store.addSession(sess);return sess;
}
async function finish(){
  const n=Z.items.length,ok=Z.items.filter(x=>x.ok).length,pct=ok/n;const stars=pct>=0.9?3:pct>=0.7?2:1;const perfect=ok===n;
  if(perfect){Z.xp+=boostOn()?40:20;S.perfects=(S.perfects||0)+1;S.day.perfect++}
  const rBefore=rank(S.xp).i,goalBefore=S.day.xp>=S.goal;
  const got=[];let fullBonus=0;for(let i=0;i<(perfect?2:1);i++){const s=pickSticker();if(!s){fullBonus+=15;continue}got.push(s);S.stickers[s]=(S.stickers[s]||0)+1}
  let gems=5+(perfect?5:0)+fullBonus;
  await saveSession(true);
  const rAfter=rank(S.xp);if(rAfter.i>rBefore)gems+=20;
  const goalNow=!goalBefore&&S.day.xp>=S.goal;if(goalNow)gems+=10;
  S.gems+=gems;
  const qd=claimQuests();const ach=checkAch();
  Store.saveState(S);
  const mins=Math.max(1,Math.round((Date.now()-Z.start)/60000));
  const xpGot=Z.xp,mode=Z.mode;Z=null;
  $app.innerHTML=`<div class="card result">
    <h2 style="font-size:34px">${perfect?'¡Misión perfecta!':stars===2?'¡Muy buena misión!':'¡Misión cumplida!'}</h2>
    <div class="bigstars">${[0,1,2].map(i=>`<span style="animation-delay:${i*0.25}s" class="${i<stars?'':'off'}">★</span>`).join('')}</div>
    <div class="stats3"><div><b>${ok}/${n}</b>aciertos</div><div><b>+${xpGot}</b>XP</div><div><b>+${gems}</b>gemas</div></div>
    ${rAfter.i>rBefore?`<div class="reward">🏅 ¡Nuevo rango: ${rAfter.name}! <span class="gemtag" style="margin-left:auto">💎20</span></div>`:''}
    ${goalNow?`<div class="reward">🎯 ¡Meta diaria cumplida! <span class="gemtag" style="margin-left:auto">💎10</span></div>`:''}
    ${qd.map(q=>`<div class="reward">✅ Reto: ${esc(q.text)} <span class="gemtag" style="margin-left:auto">💎${q.reward}</span></div>`).join('')}
    ${ach.map(x=>`<div class="reward">${x.a.icon} Logro: ${x.a.name} (nivel ${x.tier}) <span class="gemtag" style="margin-left:auto">💎${x.reward}</span></div>`).join('')}
    <div style="font-weight:800;color:var(--muted);margin-top:10px">${!got.length?'¡Ya tienes todos los bebés de la temporada! +'+fullBonus+' 💎 de premio':got.length>1?'Nuevos bebés para tu álbum':'Nuevo bebé para tu álbum'}</div>
    <div>${got.map((s,i)=>`<span class="sticker-new" style="animation-delay:${0.8+i*0.3}s">${stickerArt(s,84)}<small>${stickerName(s)}${isRareStk(s)?' ✦':''}</small></span>`).join(' ')}</div>
    <div style="font-size:13px;font-weight:700;color:var(--muted)">${mins} min · llevas ${S.day.missions} ${S.day.missions===1?'misión':'misiones'} hoy</div>
    <div class="row" style="margin-top:16px;gap:10px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="h">A la base</button><button class="btn" style="flex:1" id="a">Otra misión</button></div></div>`;
  beep('win');petMission();Store.saveState(S);setTimeout(showMastery,900);
  document.getElementById('h').onclick=home;
  document.getElementById('a').onclick=()=>{
    if(mode.startsWith('repaso:'))startQuiz(weakQuiz(mode.slice(7)),mode);
    else if(mode.startsWith('grupo:'))startQuiz(buildGroup(mode.slice(6),S.perMission),mode);
    else if(mode.startsWith('asig:'))startQuiz(buildMission(S.perMission,mode.slice(5)),mode);
    else startQuiz(buildMission(S.perMission,S.msub&&S.msub!=='mix'?S.msub:null),'mision')};
}

/* ===================== ayudas visuales ===================== */
function nums(s){s=String(s||'').replace(/[  ]/g,' ');let p;do{p=s;s=s.replace(/(\d) (\d{3})(?!\d)/g,'$1$2')}while(s!==p);
  return (s.match(/−?\d+(?:,\d+)?/g)||[]).map(x=>parseFloat(x.replace('−','-').replace(',','.')))}
const COLN=['unidades','decenas','centenas','unidades de millar','decenas de millar','centenas de millar','unidades de millón'];
const box=(inner,extra='')=>`<div class="hbox" ${extra}>${inner}</div>`;
const stepBtns='<div class="row" style="gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-act="next">Siguiente paso ▶</button><button class="btn sm ghost hb2" data-act="all">Ver todo</button><button class="btn sm ghost hb2" data-act="reset">Empezar</button></div>';

/* --- sumas y restas en columna, paso a paso --- */
function colSteps(a,b,op){
  const A=String(a).split('').reverse().map(Number),B=String(b).split('').reverse().map(Number);const n=Math.max(A.length,B.length);
  const res=[],carries=[],texts=[];let c=0;
  for(let i=0;i<n;i++){const x=A[i]||0,y=B[i]||0;
    if(op==='+'){const s=x+y+c;const txt=`<b>${cap(COLN[i])}:</b> ${x} + ${y}${c?' + 1 que me llevaba':''} = ${s}.`+(s>=10?` Escribo ${s%10} y me llevo 1.`:` Escribo ${s}.`);res.push(s%10);c=s>=10?1:0;carries.push(c);texts.push(txt)}
    else{const yy=y+c;let txt;if(x>=yy){txt=`<b>${cap(COLN[i])}:</b> ${c?`${y} + 1 que me llevaba = ${yy}. `:''}${x} − ${yy} = ${x-yy}. Escribo ${x-yy}.`;res.push(x-yy);c=0}else{txt=`<b>${cap(COLN[i])}:</b> ${c?`${y} + 1 que me llevaba = ${yy}. `:''}No puedo quitar ${yy} a ${x}, así que lo convierto en ${x+10}: ${x+10} − ${yy} = ${x+10-yy}. Escribo ${x+10-yy} y me llevo 1 (se suma a la cifra de abajo siguiente).`;res.push(x+10-yy);c=1}carries.push(c);texts.push(txt)}
  }
  if(op==='+'&&c){res.push(1);texts.push('<b>Final:</b> bajo el 1 que me llevaba.')}
  return {A,B,res,carries,texts,n:Math.max(n,res.length)};
}
function colStepper(a,b,op){
  const d=colSteps(a,b,op);const W=d.n+1;
  const html=box(`<div class="colgrid" id="cg"></div><div class="steptxt" id="stx"></div>`+stepBtns)+`<p class="hint">${op==='+'?'Siempre se empieza por las unidades, a la derecha. Si una columna suma 10 o más, «me llevo 1» a la siguiente.':'Se empieza por las unidades. Si la cifra de arriba es menor, le sumo 10 y «me llevo 1», que se suma a la cifra de abajo de la columna siguiente.'}</p>`;
  const init=root=>{let k=0;const max=d.texts.length;
    const draw=()=>{const cell=(v,cls='')=>`<span class="cc ${cls}">${v===undefined||v===null?'':v}</span>`;
      const carryRow=[];for(let i=W-1;i>=0;i--){const show=i>0&&i-1<k&&d.carries[i-1];carryRow.push(cell(show?(op==='+'?'+1':'+1'):'','car'))}
      const rowA=[],rowB=[],rowR=[];for(let i=W-1;i>=0;i--){rowA.push(cell(d.A[i],i===k?'hl':''));rowB.push(cell(i===W-1?op:d.B[i],i===k?'hl':''));rowR.push(cell(i<k?d.res[i]:'',i===k-1?'new':''))}
      root.querySelector('#cg').innerHTML=`<div class="cr">${carryRow.join('')}</div><div class="cr">${rowA.join('')}</div><div class="cr">${rowB.join('')}</div><div class="cline"></div><div class="cr">${rowR.join('')}</div>`;
      root.querySelector('#stx').innerHTML=k===0?'Pulsa «Siguiente paso» para empezar por las unidades.':d.texts.slice(0,k).map((t,i)=>`<div class="${i===k-1?'cur':''}">${t}</div>`).join('')+(k>=max?`<div class="cur" style="color:#0d6b4a"><b>Resultado: ${fmt(op==='+'?a+b:a-b)}</b></div>`:'')};
    root.querySelectorAll('[data-act]').forEach(btn=>btn.onclick=()=>{const a2=btn.dataset.act;k=a2==='next'?Math.min(max,k+1):a2==='all'?max:0;draw()});draw()};
  return {html,init};
}
/* --- tablas: matriz de puntos interactiva --- */
const TRICK={2:'Multiplicar por 2 es hacer el doble.',3:'La tabla del 3 va de 3 en 3: 3, 6, 9, 12…',4:'Por 4 es el doble del doble: 4 × 7 = doble de 14 = 28.',5:'Los resultados del 5 siempre acaban en 0 o en 5.',6:'Por 6 es por 5 y uno más: 6 × 7 = 35 + 7 = 42.',7:'Truco: 7 × 8 = 56 (5, 6, 7, 8 van en orden).',8:'Por 8 es el doble del doble del doble.',9:'Por 9 es por 10 menos una vez: 9 × 6 = 60 − 6 = 54. Y las cifras del resultado suman 9.',10:'Por 10 basta con añadir un cero.',11:'Por 11 con una cifra se repite: 11 × 4 = 44.',12:'Por 12 es por 10 más el doble: 12 × 5 = 50 + 10 = 60.'};
function dotsLesson(a,b){
  const html=box(`<div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap"><button class="btn sm ghost hb2" data-d="-1">−</button><b class="baloo" style="font-size:30px" id="dl"></b><button class="btn sm ghost hb2" data-d="1">+</button></div><div id="dd" style="text-align:center;margin-top:8px"></div><div id="sk" class="steptxt" style="text-align:center"></div>`)+`<p class="hint">${TRICK[a]||TRICK[b]||'Multiplicar es sumar el mismo número varias veces.'} Cambia el segundo número con − y + para ver cómo crece.</p>`;
  const init=root=>{let k=b;const draw=()=>{root.querySelector('#dl').textContent=`${a} × ${k} = ${a*k}`;
    let g='';const s=Math.min(22,240/Math.max(k,1));for(let r=0;r<a;r++)for(let c=0;c<k;c++)g+=`<circle cx="${10+c*s+s/2}" cy="${10+r*s+s/2}" r="${s*0.36}" fill="${PAIRC[r%8]}"/>`;
    root.querySelector('#dd').innerHTML=`<svg viewBox="0 0 ${20+k*s} ${20+a*s}" width="${Math.min(300,20+k*s)}">${g}</svg><div class="muted" style="font-weight:700">${a} filas de ${k}</div>`;
    root.querySelector('#sk').innerHTML='Contando de '+k+' en '+k+': '+Array.from({length:a},(_,i)=>k*(i+1)).join(', ')};
    root.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{k=Math.max(1,Math.min(12,k+ +x.dataset.d));draw()});draw()};
  return {html,init};
}
/* --- multiplicar descomponiendo --- */
function multLesson(a,b){
  if(String(a).endsWith('0')||String(b).endsWith('0')){const za=(String(a).match(/0+$/)||[''])[0].length,zb=(String(b).match(/0+$/)||[''])[0].length;const x=a/Math.pow(10,za),y=b/Math.pow(10,zb);
    return {html:box(`<div class="steptxt"><div>1. Quito los ceros: <b>${x} × ${y} = ${x*y}</b></div><div>2. Cuento los ceros que he quitado: <b>${za+zb}</b></div><div>3. Se los pongo al final: <b>${fmt(a*b)}</b></div></div>`)};}
  const ds=String(a).split('').map((d,i,arr)=>+d*Math.pow(10,arr.length-1-i)).filter(v=>v>0);
  return {html:box(`<div class="steptxt"><div>Descompongo <b>${fmt(a)}</b> = ${ds.map(fmt).join(' + ')}</div>${ds.map(v=>`<div>${fmt(v)} × ${b} = <b>${fmt(v*b)}</b></div>`).join('')}<div>Sumo: ${ds.map(v=>fmt(v*b)).join(' + ')} = <b style="color:#0d6b4a">${fmt(a*b)}</b></div></div><div class="arearow">${ds.map((v,i)=>`<div style="flex:${Math.max(1,String(v).length)};background:${PAIRC[i%8]}33;border-color:${PAIRC[i%8]}"><b>${fmt(v)} × ${b}</b><br>${fmt(v*b)}</div>`).join('')}</div>`)+'<p class="hint">En la operación en columna se hace lo mismo: primero las unidades y me llevo, luego decenas…</p>'};
}
/* --- dividir: reparto interactivo --- */
function divLesson(n,d){
  const q=n/d;const html=box(`<div id="grp" class="groups"></div><div class="steptxt" id="dt" style="text-align:center"></div><div class="row" style="gap:8px;justify-content:center;margin-top:8px"><button class="btn sm" id="rd">Repartir una vuelta ▶</button><button class="btn sm ghost hb2" id="ra">Todo</button></div>`)+`<p class="hint">Dividir ${n} entre ${d} es repartir ${n} en ${d} grupos iguales. Comprueba multiplicando: ${q} × ${d} = ${n}.</p>`;
  const init=root=>{let r=0;const draw=()=>{root.querySelector('#grp').innerHTML=Array.from({length:d},(_,i)=>`<div class="grpc"><div>${Array.from({length:r},()=>'<i></i>').join('')}</div><small>${r}</small></div>`).join('');
    root.querySelector('#dt').innerHTML=r<q?`Quedan por repartir <b>${n-r*d}</b>`:`¡Repartido! Cada grupo tiene <b>${q}</b>: ${n} : ${d} = ${q}`};
    root.querySelector('#rd').onclick=()=>{if(r<q)r++;draw()};root.querySelector('#ra').onclick=()=>{r=q;draw()};draw()};
  return {html,init};
}
/* --- valor posicional y letras --- */
function placeTable(n,hiPos){const s=String(n);const L=s.length;const heads=['U. millón','C. millar','D. millar','U. millar','C','D','U'].slice(7-L);
  return `<table class="ptab"><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr><tr>${s.split('').map((c,i)=>`<td class="${L-1-i===hiPos?'hl':''}">${c}</td>`).join('')}</tr></table>`}
function valorLesson(q){const ns=nums(q.plain);
  if(/cifra/.test(q.plain)){const d=ns[0],n=ns[1];const s=String(n);const p=s.length-1-s.indexOf(String(d));
    return {html:box(placeTable(n,p)+`<div class="steptxt" style="text-align:center">El <b>${d}</b> está en la columna de las <b>${COLN[p]}</b>.<br>Vale ${d} ${p?'× '+fmt(Math.pow(10,p))+' = ':''}<b>${fmt(d*Math.pow(10,p))}</b></div>`)+'<p class="hint">Cada columna vale 10 veces más que la de su derecha.</p>'}}
  const total=ns.reduce((a,b)=>a+b,0);return {html:box(placeTable(total,-1)+`<div class="steptxt">${ns.sort((a,b)=>b-a).map(v=>`<div>${fmt(v)} → un ${String(v)[0]} en las ${COLN[String(v).length-1]}</div>`).join('')}<div>Las columnas vacías llevan <b>0</b>: <b>${fmt(total)}</b></div></div>`)};
}
function letrasLesson(q){const n=nums(q.plain)[0]||nums(q.answer)[0];if(!n||String(q.answer).match(/[a-z]/i)&&!nums(q.plain)[0])return null;
  const m=Math.floor(n/1e6),k=Math.floor(n/1000)%1000,r=n%1000;const parts=[];if(m)parts.push([m,m===1?'un millón':apoc(w999(m))+' millones','millones']);if(k)parts.push([k,k===1?'mil':apoc(w999(k))+' mil','miles']);if(r)parts.push([r,w999(r),'unidades']);
  return {html:box(`<div class="arearow">${parts.map((p,i)=>`<div style="background:${PAIRC[i]}22;border-color:${PAIRC[i]}"><small>${p[2]}</small><br><b style="font-size:22px">${String(p[0]).padStart(i?3:1,'0')}</b><br>${p[1]}</div>`).join('')}</div><div class="steptxt" style="text-align:center"><b>${fmt(n)}</b> → ${words(n)}</div>`)+'<p class="hint">Separa el número en grupos de 3 cifras desde la derecha y lee cada grupo con su apellido: millones, mil y nada.</p>'}}
/* --- comparar --- */
function compareLesson(q){const ns=nums(q.plain);
  if(/\?/.test(q.plain)&&ns.length===2){const [x,y]=ns;const X=String(x),Y=String(y);let html;
    if(X.length!==Y.length)html=`<div class="steptxt">${fmt(x)} tiene <b>${X.length}</b> cifras y ${fmt(y)} tiene <b>${Y.length}</b>. El que tiene más cifras es mayor.</div>`;
    else{let i=0;while(i<X.length&&X[i]===Y[i])i++;html=`<div class="cmpgrid">${[X,Y].map(s=>`<div>${s.split('').map((c,j)=>`<span class="${j<i?'same':j===i?'diff':''}">${c}</span>`).join('')}</div>`).join('')}</div><div class="steptxt">${i>=X.length?'Son iguales.':`Miro de izquierda a derecha. Son iguales hasta que en las ${COLN[X.length-1-i]} hay un <b>${X[i]}</b> y un <b>${Y[i]}</b>. Como ${X[i]} ${X[i]>Y[i]?'>':'<'} ${Y[i]}, entonces ${fmt(x)} ${x>y?'>':'<'} ${fmt(y)}.`}</div>`}
    return {html:box(html)+`<p class="hint">Truco del cocodrilo: la boca abierta (<b>&gt;</b> o <b>&lt;</b>) siempre se come al número mayor.</p>`}}
  if(/\?/.test(q.plain)){const sides=q.plain.split('?');return {html:box(`<div class="steptxt"><div>Calculo cada lado primero:</div><div><b>${sides[0].trim()}</b> = ${fmt(evalE(sides[0].trim().replace(/ /g,'')))}</div><div><b>${sides[1].trim()}</b> = ${fmt(evalE(sides[1].trim().replace(/ /g,'')))}</div><div>Y luego comparo los dos resultados.</div></div>`)+`<p class="hint">La boca del signo &lt; &gt; se come al mayor. Si son iguales, =.</p>`}}
  if(/número/.test(q.plain)&&/(Mayor|Menor)/.test(q.plain)){const ds=nums(q.plain.split('con')[1]);const may=/Mayor/.test(q.plain);const so=ds.slice().sort((a,b)=>may?b-a:a-b);
    return {html:box(`<div class="pool">${ds.map(d=>`<span class="chip">${d}</span>`).join('')}</div><div style="text-align:center;font-size:26px">⬇</div><div class="pool">${so.map(d=>`<span class="chip on">${d}</span>`).join('')}</div><div class="steptxt" style="text-align:center">Para el ${may?'mayor':'menor'}, pongo las cifras de ${may?'mayor a menor':'menor a mayor'}: <b>${so.join('')}</b></div>`)}}
  return null;
}
/* --- recta numérica --- */
function numberLine(points,jumps,min,max){const W=320,x=v=>20+(v-min)/(max-min)*(W-40);let g=`<line x1="10" y1="60" x2="${W-10}" y2="60" stroke="#1d1b3a" stroke-width="3"/>`;
  const step=(max-min)<=20?1:(max-min)<=60?5:(max-min)<=200?10:100;for(let v=Math.ceil(min/step)*step;v<=max;v+=step){g+=`<line x1="${x(v)}" x2="${x(v)}" y1="54" y2="66" stroke="#1d1b3a" stroke-width="${v===0?3:1.5}"/>`;if((v/step)%(step===1&&max-min>12?2:1)===0)g+=`<text x="${x(v)}" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="${v<0?'#3a62c9':v===0?'#1d1b3a':'#b03434'}">${v<0?'−'+(-v):v}</text>`}
  jumps.forEach(([a,b],i)=>{const xa=x(a),xb=x(b),mid=(xa+xb)/2;g+=`<path d="M${xa},52 Q${mid},${10+i*6} ${xb},52" fill="none" stroke="${PAIRC[i%8]}" stroke-width="3" marker-end="url(#ar)"/><text x="${mid}" y="${22+i*6}" text-anchor="middle" font-size="12" font-weight="800" fill="${PAIRC[i%8]}">${b>a?'+':'−'}${fmt(Math.abs(b-a))}</text>`});
  points.forEach(([v,c])=>{g+=`<circle cx="${x(v)}" cy="60" r="7" fill="${c}"/>`});
  return `<svg viewBox="0 0 ${W} 95" width="100%" style="max-width:420px"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#1d1b3a"/></marker></defs>${g}</svg>`}
function negLesson(q){const ns=nums(q.plain);
  if(/Termómetro/.test(q.plain)||ns.length<2){return {html:box(numberLine([[0,'#1d1b3a']],[],-10,10)+'<div class="steptxt">A la izquierda del 0 están los números negativos (bajo cero, en azul). Cuanto más a la izquierda, más pequeño: −8 es más frío que −2.</div>')}}
  let v=ns[0];const jumps=[];const ops=q.plain.replace(/^−?\d+/,'').match(/[+−]\s*\d+/g)||[];ops.forEach(o=>{const k=parseFloat(o.replace(/\s/g,'').replace('−','-'));jumps.push([v,v+k]);v+=k});
  const all=[ns[0],v,0].concat(jumps.flat());const mn=Math.min(...all),mx=Math.max(...all);const pad=Math.max(2,Math.round((mx-mn)*0.1));
  return {html:box(numberLine([[ns[0],'#a66bff'],[v,'#22b07d']],jumps,mn-pad,mx+pad)+`<div class="steptxt">Empiezo en <b>${fmt(ns[0])}</b> (morado). ${jumps.map(([a,b])=>b>a?`Sumar ${fmt(b-a)}: salto a la derecha hasta ${fmt(b)}.`:`Restar ${fmt(a-b)}: salto a la izquierda hasta ${fmt(b)}.`).join(' ')} Termino en <b>${fmt(v)}</b> (verde).</div>`)}}
function seriesLesson(q){const ns=nums(q.plain);if(ns.length<3)return null;const step=Math.abs(ns[1]-ns[0])||Math.abs(ns[2]-ns[1]);const asc=ns[1]>ns[0];
  return {html:box(`<div class="series">${ns.map((v,i)=>`<span>${fmt(v)}</span>${i<ns.length-1?`<em style="color:${asc?'#22b07d':'#b03434'};font-weight:800;align-self:center">${asc?'+':'−'}${fmt(step)}</em>`:''}`).join('')}</div><div class="steptxt" style="text-align:center">Mira cuánto cambia de un número al siguiente: siempre <b>${asc?'suma':'resta'} ${fmt(step)}</b>. Haz lo mismo en el hueco.</div>`)}}
/* --- romanos y ordinales --- */
function romanLesson(q){const n=nums(q.plain)[0]||(()=>{const m=q.plain.match(/^([IVXLC]+)/);return m?[...m[1]].reduce((a,c,i,arr)=>{const V={I:1,V:5,X:10,L:50,C:100};const v=V[c],nx=V[arr[i+1]]||0;return a+(v<nx?-v:v)},0):null})();
  return {html:box(`<div class="romgrid">${[['I',1],['V',5],['X',10],['L',50],['C',100]].map(([r,v])=>`<div><b>${r}</b><small>${v}</small></div>`).join('')}</div>${n?`<div class="steptxt" style="text-align:center"><b>${n}</b> = ${explRoman(n)} → <b>${roman(n)}</b></div>`:''}`)+'<p class="hint">Una letra pequeña delante de una grande resta: IV = 4, IX = 9, XL = 40, XC = 90. Nunca se repite una letra más de 3 veces.</p>'}}
function ordLesson(){return {html:box(`<div class="ordgrid">${ORD.slice(1).map((o,i)=>`<div><b>${i+1}.º</b> ${o}</div>`).join('')}</div>`)+'<p class="hint">Del 13 al 19 se dice «decimo-» + tercero, cuarto…; del 21 al 29, «vigesimo-» + primero, segundo…</p>'}}
/* --- valor de n: balanza --- */
function balanceLesson(q){const p=q.plain;const ns=nums(p);let left,right,sol,txt;
  if(/n\s*=\s*$|=\s*n/.test(p)&&!/[+−×]\s*n|n\s*[+−×]/.test(p)){return {html:box(`<div class="steptxt">Aquí <b>n</b> es el resultado: solo hay que hacer la operación <b>${p.split('=')[0]}</b>.</div>`)}}
  const [a,c]=ns;if(/\+/.test(p)){sol=c-a;txt=`Si ${a} + n = ${c}, n es lo que le falta a ${a} para llegar a ${c}: <b>${c} − ${a} = ${sol}</b>.`}
  else if(/−/.test(p)){sol=a-c;txt=`Si a ${a} le quito n y quedan ${c}, he quitado <b>${a} − ${c} = ${sol}</b>.`}
  else{sol=c/a;txt=`¿Qué número por ${a} da ${c}? Lo contrario de multiplicar es dividir: <b>${c} : ${a} = ${sol}</b>.`}
  left=p.split('=')[0].trim();right=p.split('=')[1].trim();
  return {html:box(`<svg viewBox="0 0 300 150" width="300"><polygon points="150,140 135,110 165,110" fill="#7b5cff"/><line x1="40" y1="100" x2="260" y2="100" stroke="#1d1b3a" stroke-width="5"/><rect x="30" y="62" width="100" height="36" rx="8" fill="#ffd6e8" stroke="#ff5fa2" stroke-width="3"/><text x="80" y="87" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="20">${esc(left)}</text><rect x="170" y="62" width="100" height="36" rx="8" fill="#d9f6ec" stroke="#22b996" stroke-width="3"/><text x="220" y="87" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="20">${esc(right)}</text></svg><div class="steptxt">La balanza está equilibrada: los dos lados valen lo mismo. ${txt}</div><div class="steptxt">Compruebo: ${esc(left.replace('n',String(sol)))} = ${esc(right)} ✓</div>`)}}
/* --- tiempo y reloj --- */
function clockInteractive(h,m,note){
  const html=box(`<div id="ck" style="text-align:center"></div><div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px"><button class="btn sm ghost hb2" data-t="-60">−1 h</button><button class="btn sm ghost hb2" data-t="-5">−5 min</button><button class="btn sm" data-t="5">+5 min</button><button class="btn sm" data-t="15">+15 min</button><button class="btn sm" data-t="60">+1 h</button></div><div class="steptxt" id="cw" style="text-align:center"></div>`)+`<p class="hint">${note||'La aguja corta marca la hora y la larga los minutos. Cada número del reloj son 5 minutos: el 1 son 5, el 3 son 15 (y cuarto), el 6 son 30 (y media), el 9 son 45 (menos cuarto).'}</p>`;
  const init=root=>{let t=h*60+m;const draw=()=>{const hh=Math.floor(((t%720)+720)%720/60),mm=((t%60)+60)%60;root.querySelector('#ck').innerHTML=svgClock(hh||12,mm,190);root.querySelector('#cw').innerHTML=`<b style="font-size:26px">${h12(hh||12,mm)}</b><br>${timeWords(hh||12,mm)}`};
    root.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{t+=+b.dataset.t;draw()});draw()};
  return {html,init};
}
function durAddLesson(a,b,op){const A=[Math.floor(a/60),a%60],B=[Math.floor(b/60),b%60];
  if(op==='+'){const mm=A[1]+B[1],hh=A[0]+B[0];return {html:box(`<table class="ptab"><tr><th></th><th>h</th><th>min</th></tr><tr><td></td><td>${A[0]}</td><td>${A[1]}</td></tr><tr><td>+</td><td>${B[0]}</td><td>${B[1]}</td></tr><tr class="tot"><td>=</td><td>${hh}</td><td>${mm}</td></tr>${mm>=60?`<tr class="tot2"><td></td><td>${hh+1}</td><td>${mm-60}</td></tr>`:''}</table><div class="steptxt">Sumo horas con horas (${A[0]} + ${B[0]} = ${hh}) y minutos con minutos (${A[1]} + ${B[1]} = ${mm}).${mm>=60?` Como ${mm} min es más de 60, quito 60 min y los cambio por 1 hora: <b>${hh+1} h y ${mm-60} min</b>.`:` Resultado: <b>${dur(a+b)}</b>.`}</div>`)+'<p class="hint">Recuerda: 60 minutos = 1 hora. Media hora = 30 min. Un cuarto = 15 min.</p>'}}
  const d=a-b;return {html:box(`<div class="steptxt"><div>${dur(a)} − ${dur(b)}</div>${A[1]<B[1]?`<div>No puedo quitar ${B[1]} min a ${A[1]} min: cambio 1 hora por 60 min → ${A[0]-1} h y ${A[1]+60} min.</div>`:''}<div>Resultado: <b>${dur(d)}</b></div></div>`)}}
function timeLesson(q){const m=q.meta||{};
  if(m.start!==undefined&&m.dur!==undefined){const st=m.start,d=m.dur;const H=Math.floor(d/60),M=d%60;const mid=st+H*60;
    const l=clockInteractive(Math.floor(st/60)%12||12,st%60,`Empieza en ${hm(st)}. Pulsa +1 h ${H} ${H===1?'vez':'veces'} y luego suma ${M} min con los botones de minutos: llegarás a ${hm(st+d)}.`);
    l.html=box(`<div class="tline"><span>${hm(st)}</span>${H?`<em>+${H} h</em><span>${hm(mid)}</span>`:''}${M?`<em>+${M} min</em><span class="end">${hm(st+d)}</span>`:''}</div>`)+l.html;return l}
  if(m.start!==undefined&&m.end!==undefined){const st=m.start,en=m.end;const nextH=Math.ceil(st/60)*60;const a1=nextH-st,a2=en-nextH;
    return {html:box(`<div class="tline"><span>${hm(st)}</span><em>+${a1} min</em><span>${hm(nextH)}</span><em>+${dur(a2)}</em><span class="end">${hm(en)}</span></div><div class="steptxt">Primero voy hasta la hora en punto (${a1} min) y luego hasta el final (${dur(a2)}). Total: ${a1} min + ${dur(a2)} = <b>${dur(en-st)}</b>.</div>`)}}
  if(m.a!==undefined&&m.b!==undefined)return durAddLesson(m.a,m.b,m.op);
  if(m.min!==undefined){const H=Math.floor(m.min/60),M=m.min%60;return {html:box(`<div class="hbar">${Array.from({length:H},()=>'<div class="hseg">60 min<br><b>1 h</b></div>').join('')}${M?`<div class="hseg part" style="flex:${M/60}">${M} min</div>`:''}</div><div class="steptxt" style="text-align:center">${m.min} min = ${H} × 60 + ${M} = <b>${H} h y ${M} min</b></div>`)+'<p class="hint">Cada barra completa son 60 minutos, es decir, 1 hora.</p>'}}
  if(m.h!==undefined)return clockInteractive(m.h,m.m);
  return clockInteractive(4,0);
}
/* --- fracciones interactivas --- */
function fracLesson(q){
  const ns=nums(q.plain);let d=4,k=1;const mm=q.plain.match(/(\d+)\/(\d+)/);if(mm){k=+mm[1];d=+mm[2]}
  const html=box(`<div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap">${[2,3,4,6,8].map(x=>`<button class="btn sm ghost hb2" data-den="${x}">${x} partes</button>`).join('')}</div><div id="pz" style="text-align:center;margin-top:8px"></div><div class="steptxt" id="ft" style="text-align:center"></div>`)+'<p class="hint">Toca los trozos para colorearlos. El número de abajo (denominador) dice en cuántas partes iguales se corta; el de arriba (numerador), cuántas coges.</p>';
  const init=root=>{const on=new Set(Array.from({length:k},(_,i)=>i));const draw=()=>{const cx=100,cy=100,r=85;let s='';for(let i=0;i<d;i++){const a0=-Math.PI/2+i*2*Math.PI/d,a1=a0+2*Math.PI/d;s+=`<path data-i="${i}" style="cursor:pointer" d="M${cx},${cy} L${cx+r*Math.cos(a0)},${cy+r*Math.sin(a0)} A${r},${r} 0 0 1 ${cx+r*Math.cos(a1)},${cy+r*Math.sin(a1)} Z" fill="${on.has(i)?'#ffb347':'#fff4e0'}" stroke="#c46a00" stroke-width="4"/>`}
    root.querySelector('#pz').innerHTML=`<svg viewBox="0 0 200 200" width="190">${s}</svg>`;root.querySelector('#ft').innerHTML=`<span class="frac"><b>${on.size}</b><i></i><b>${d}</b></span> ${on.size} de ${d} partes${on.size*2===d?' = la mitad':on.size*4===d?' = un cuarto':on.size===d?' = la pizza entera':''}`;
    root.querySelectorAll('[data-i]').forEach(p=>p.onclick=()=>{const i=+p.dataset.i;on.has(i)?on.delete(i):on.add(i);draw()})};
    root.querySelectorAll('[data-den]').forEach(b=>b.onclick=()=>{d=+b.dataset.den;on.clear();draw()});draw()};
  return {html,init};
}
/* --- dinero --- */
function moneyLesson(q){const ns=nums(q.plain);
  if(/cts/.test(q.plain)&&!/€ y/.test(q.plain)){const c=ns[0];return {html:box(`<div class="coins">${Array.from({length:Math.floor(c/100)},()=>'<span class="coin e">1 €</span>').join('')}${c%100?`<span class="coin c">${c%100} cts</span>`:''}</div><div class="steptxt" style="text-align:center">100 céntimos = 1 euro. ${c} cts = ${Math.floor(c/100)} € y ${c%100} cts = <b>${fmt(c/100)} €</b></div>`)+'<p class="hint">Para pasar de céntimos a euros, divide entre 100 (la coma se mueve dos lugares a la izquierda).</p>'}}
  if(ns.length>=2&&(/[+−]/.test(q.plain)||/Cambio/.test(q.plain))){const plus=/\+/.test(q.plain);const [x,y]=/Cambio/.test(q.plain)?[ns[0],ns[1]]:[ns[0],ns[1]];const r=Math.round((plus?x+y:x-y)*100)/100;
    const f=v=>{const [i,dd='']=String(v).split('.');return [i,(dd+'00').slice(0,2)]};const X=f(x),Y=f(y),Z=f(r);const w=Math.max(X[0].length,Y[0].length,Z[0].length);
    return {html:box(`<div class="dec">${[[X,''],[Y,plus?'+':'−']].map(([v,o])=>`<div><span class="op">${o}</span>${v[0].padStart(w,' ').replace(/ /g,'&nbsp;')}<b class="cm">,</b>${v[1]}</div>`).join('')}<div class="cline"></div><div><span class="op"></span>${Z[0].padStart(w,' ').replace(/ /g,'&nbsp;')}<b class="cm">,</b>${Z[1]}</div></div><div class="steptxt">Pongo las comas una debajo de otra (en rojo) y opero como siempre, empezando por la derecha. La coma baja en el mismo sitio.</div>`)}}
  return null;
}
/* --- medidas --- */
function unitsLesson(){
  const L=['km','hm','dam','m','dm','cm','mm'];
  const html=box(`<div class="stairs">${L.map((u,i)=>`<div style="margin-left:${i*14}px">${u}</div>`).join('')}</div><div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center;margin-top:10px;font-weight:800"><input id="uv" type="number" value="3" style="width:80px"> <select id="uf">${L.map(u=>`<option ${u==='m'?'selected':''}>${u}</option>`).join('')}</select> → <select id="ut">${L.map(u=>`<option ${u==='cm'?'selected':''}>${u}</option>`).join('')}</select></div><div class="steptxt" id="ur" style="text-align:center"></div>`)+`<div class="mag"><div><b>Longitud</b><br>km · m · cm · mm<br><small>regla, cinta métrica</small></div><div><b>Masa</b><br>kg · g<br><small>báscula, balanza</small></div><div><b>Capacidad</b><br>l · cl · ml<br><small>jarra medidora</small></div></div><p class="hint">Bajar un escalón es multiplicar por 10; subir es dividir entre 10. Igual con kg → g (×1000) o l → ml (×1000).</p>`;
  const init=root=>{const go=()=>{const v=parseFloat(root.querySelector('#uv').value)||0,a=L.indexOf(root.querySelector('#uf').value),b=L.indexOf(root.querySelector('#ut').value);const k=b-a;const r=v*Math.pow(10,k);root.querySelector('#ur').innerHTML=`${fmt(v)} ${L[a]} = <b>${fmt(Math.round(r*1000)/1000)} ${L[b]}</b><br><small>${k===0?'mismo escalón':k>0?`bajo ${k} escalón${k>1?'es':''}: × ${fmt(Math.pow(10,k))}`:`subo ${-k} escalón${-k>1?'es':''}: : ${fmt(Math.pow(10,-k))}`}</small>`};root.querySelectorAll('#uv,#uf,#ut').forEach(e=>e.oninput=go);go()};
  return {html,init};
}
function areaLesson(q){const ns=nums(q.plain);let w=ns[0]||4,h=ns[1]||3;if(w>10||h>8){w=4;h=3}
  const html=box(`<div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap;font-weight:800">Largo <button class="btn sm ghost hb2" data-w="-1">−</button><button class="btn sm ghost hb2" data-w="1">+</button> Ancho <button class="btn sm ghost hb2" data-h="-1">−</button><button class="btn sm ghost hb2" data-h="1">+</button></div><div id="ag" style="text-align:center;margin-top:8px"></div><div class="steptxt" id="at" style="text-align:center"></div>`)+'<p class="hint"><b>Área</b> = los cuadraditos de dentro = largo × ancho. <b>Perímetro</b> = lo que mide todo el borde = sumar los 4 lados.</p>';
  const init=root=>{const draw=()=>{root.querySelector('#ag').innerHTML=svgRect(w,h,true,'');root.querySelector('#at').innerHTML=`Área: ${w} × ${h} = <b>${w*h}</b> cuadraditos · Perímetro: ${w} + ${h} + ${w} + ${h} = <b>${2*(w+h)}</b>`};
    root.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{w=Math.max(1,Math.min(9,w+ +b.dataset.w));draw()});root.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{h=Math.max(1,Math.min(7,h+ +b.dataset.h));draw()});draw()};
  return {html,init};
}
/* --- geometría --- */
function angleLesson(q){
  if(/Rectas/.test(q.plain)||/rectas/.test(q.plain)){return {html:box(`<div class="geo3">${['paralelas','perpendiculares','oblicuas'].map(k=>`<div>${svgLines(k).replace('width="260"','width="150"')}<b>${cap(k)}</b><small>${{paralelas:'Nunca se cortan',perpendiculares:'Se cortan formando 4 ángulos rectos',oblicuas:'Se cortan sin ángulos rectos'}[k]}</small></div>`).join('')}</div>`)}}
  const deg=nums(q.plain)[0]||60;
  const html=box(`<div id="av" style="text-align:center"></div><input type="range" min="5" max="180" value="${deg}" id="as" style="width:100%"><div class="steptxt" id="an" style="text-align:center"></div>`)+'<p class="hint">Mueve la barra. Recto = 90° (como la esquina de un folio). Más cerrado que el recto: agudo. Más abierto: obtuso. Una línea recta: llano (180°).</p>';
  const init=root=>{const s=root.querySelector('#as');const draw=()=>{const v=+s.value;const k=v<90?'agudo':v===90?'recto':v<180?'obtuso':'llano';root.querySelector('#av').innerHTML=svgAngleFixed(v);root.querySelector('#an').innerHTML=`<b style="font-size:24px">${v}°</b> → ángulo <b>${k}</b>`};s.oninput=draw;draw()};
  return {html,init};
}
function svgAngleFixed(deg){const cx=130,cy=150,L=100,a1=deg*Math.PI/180;const x1=cx+L*Math.cos(a1),y1=cy-L*Math.sin(a1);const r=30,sx=cx+r,sy=cy,ex=cx+r*Math.cos(a1),ey=cy-r*Math.sin(a1);
  const arc=deg===90?`<path d="M${cx+20},${cy} L${cx+20},${cy-20} L${cx},${cy-20}" fill="#ffe7a3" stroke="#e09a00" stroke-width="3"/>`:`<path d="M${cx},${cy} L${sx},${sy} A${r},${r} 0 0 0 ${ex},${ey} Z" fill="#ffe7a3" stroke="#e09a00" stroke-width="3"/>`;
  return `<svg viewBox="0 0 260 170" width="240">${arc}<line x1="${cx}" y1="${cy}" x2="${cx+L}" y2="${cy}" stroke="#4b33b8" stroke-width="6" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${x1}" y2="${y1}" stroke="#4b33b8" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="#ff5fa2"/></svg>`}
function triLesson(){return {html:box(`<div class="geo3">${[['equilátero',[6,6,6],'3 lados iguales'],['isósceles',[7,7,4],'2 lados iguales'],['escaleno',[5,7,9],'3 lados distintos']].map(([n,s,t])=>`<div>${svgTri(...s).replace('width="260"','width="150"')}<b>${cap(n)}</b><small>${t}</small></div>`).join('')}</div>`)+'<p class="hint">Fíjate solo en cuántos lados miden lo mismo.</p>'}}
function quadLesson(){const P={'cuadrado':'4 lados iguales y 4 ángulos rectos','rectángulo':'lados iguales dos a dos y 4 ángulos rectos','rombo':'4 lados iguales, sin ángulos rectos','romboide':'lados iguales y paralelos dos a dos, sin ángulos rectos','trapecio':'solo 2 lados paralelos','trapezoide':'ningún lado paralelo'};
  return {html:box(`<div class="geo3">${Object.keys(P).map(k=>`<div>${svgQuad(k).replace('width="270"','width="140"')}<b>${cap(k)}</b><small>${P[k]}</small></div>`).join('')}</div>`)+'<p class="hint">Paralelogramos (lados paralelos dos a dos): cuadrado, rectángulo, rombo y romboide.</p>'}}
function dataLesson(){return {html:box(`<div class="steptxt"><div><b>1.</b> Busca la barra de lo que te preguntan.</div><div><b>2.</b> Sube hasta arriba de la barra y sigue la línea hacia la izquierda: el número del eje es su valor.</div><div><b>3.</b> ¿El total? Suma todas las barras. ¿Cuántos más? Resta las dos barras.</div><div><b>4.</b> La barra más alta es la más elegida; la más baja, la menos.</div></div>`)+'<p class="hint">Si los números del eje van de 2 en 2, una barra entre dos líneas vale el número de en medio.</p>'}}
function problemLesson(q){const t=esc(q.plain).replace(/(\d[\d.,]*)/g,'<mark>$1</mark>');
  const keys=[['doble','× 2'],['triple','× 3'],['más que','sumar'],['quedan','restar'],['falta','restar'],['repartir','dividir'],['cada','multiplicar'],['docena','12'],['par','2'],['ida y vuelta','× 2'],['cuartos','× 4']].filter(([k])=>q.plain.toLowerCase().includes(k));
  return {html:box(`<div class="pstep"><b>1. Leo y busco los datos</b><div class="ptext">${t}</div></div><div class="pstep"><b>2. ¿Qué me preguntan?</b><div>${esc((q.plain.match(/¿[^?]+\?/)||[''])[0])}</div></div><div class="pstep"><b>3. ¿Qué operación hago?</b><div>${keys.length?keys.map(([k,v])=>`«${k}» → ${v}`).join(' · '):'Piensa si junto (sumo), quito (resto), repito (multiplico) o reparto (divido).'}</div></div><div class="pstep"><b>4. Resuelvo y compruebo</b><div><button class="btn sm" id="sol">Ver la solución</button><div id="solt" style="margin-top:6px"></div></div></div>`),init:root=>{root.querySelector('#sol').onclick=()=>{root.querySelector('#solt').innerHTML=q.explain||''}}}}

const HELP={
  sumas:q=>{const n=nums(q.plain);return n.length>=2?colStepper(n[0],n[1],'+'):null},
  restas:q=>{const n=nums(q.plain);return n.length>=2?colStepper(n[0],n[1],'-'):null},
  tablas:q=>{const m=q.meta;if(m&&m.a)return dotsLesson(m.a,m.b);const n=nums(q.plain);return dotsLesson(n[0]||6,n[1]||7)},
  multiplicar:q=>{const n=nums(q.plain);return n.length>=2?multLesson(n[0],n[1]):null},
  dividir:q=>{const n=nums(q.plain);if(n.length<2)return {html:box('<div class="steptxt"><div><b>Repartir</b>: damos lo mismo a cada uno (sé cuántos grupos hay).</div><div><b>Agrupar</b>: hacemos montones de un tamaño (sé cuántos van en cada grupo).</div><div>Las dos cosas se resuelven dividiendo.</div></div>')};return n[0]%n[1]===0&&n[0]/n[1]<=12?divLesson(n[0],n[1]):multLesson(n[0]/n[1],n[1])},
  valor:valorLesson,letras:letrasLesson,comparar:compareLesson,series:seriesLesson,romanos:romanLesson,ordinales:ordLesson,negativos:negLesson,
  valorn:balanceLesson,problemas:problemLesson,dinero:moneyLesson,fracciones:fracLesson,tiempo:timeLesson,reloj:timeLesson,unidades:unitsLesson,area:areaLesson,
  angulos:angleLesson,triangulos:triLesson,cuadrilateros:quadLesson,datos:dataLesson
};
/* --- ayudas de Lengua --- */
function colorSentence(toks,mode){return `<div class="csent">${toks.map(([w,role,tag])=>{let cls='';if(mode==='role')cls=role==='S'?'cs-s':'cs-p';if(mode==='tag')cls=tag==='s'?'ct-s':tag==='a'?'ct-a':tag==='v'?'ct-v':'';return `<span class="${cls} ${tag==='v'?'cv':''}">${esc(w)}</span>`}).join(' ')}</div>`}
function sujetoLesson(q){const m=q.meta||{};
  if(m.omit)return {html:box(`<div class="steptxt"><div>En <b>«${esc(m.s)}»</b> no aparece quién hace la acción.</div><div>Pero el verbo <b>${esc(m.f)}</b> acaba en <b>-mos</b>: eso significa <b>nosotros</b>.</div><div>Cuando el sujeto no está escrito pero se sabe por el verbo, se llama <b>sujeto omitido</b>.</div></div>`)};
  if(!m.toks)return null;const c=conj(m.inf);const other=c[m.tense||'pres'][m.num==='sg'?1:0];
  return {html:box(colorSentence(m.toks,'role')+`<div class="legend"><span class="cs-s">Sujeto</span><span class="cs-p">Predicado</span><span class="cv">verbo</span></div><div class="steptxt"><div><b>1.</b> Busca el verbo (la acción): <b>${esc(m.verb)}</b>.</div><div><b>2.</b> Pregunta: <i>¿Quién ${esc(m.verb)}?</i> → <b>${esc(m.subj)}</b>. Ese es el <b>sujeto</b>.</div><div><b>3.</b> Todo lo demás es el <b>predicado</b>: <i>${esc(m.pred)}</i>. El verbo siempre está en el predicado.</div><div><b>Truco:</b> si el sujeto cambia de uno a varios, el verbo también cambia: ${m.num==='sg'?`«${esc(m.verb)}» → «${esc(other)}»`:`«${esc(m.verb)}» → «${esc(other)}»`}.</div></div>`)}}
function verboLesson(q){const m=q.meta||{};if(!m.inf)return {html:box('<div class="steptxt"><div>El <b>verbo</b> dice la acción. Cambia según <b>cuándo</b> pasa:</div><div>Ayer → <b>pasado</b> (saltó) · Hoy → <b>presente</b> (salta) · Mañana → <b>futuro</b> (saltará)</div><div>El futuro suele acabar en <b>-rá / -rán</b>; el pasado en <b>-ó / -aron / -ieron</b>.</div></div>')};
  const c=conj(m.inf);const ni=m.num==='pl'?1:0;
  const html=box(`${m.toks?colorSentence(m.toks,'tag'):''}<div class="row" style="gap:6px;justify-content:center;margin-top:8px"><button class="btn sm ghost hb2" data-tn="past">Ayer</button><button class="btn sm ghost hb2" data-tn="pres">Hoy</button><button class="btn sm ghost hb2" data-tn="fut">Mañana</button></div><div class="steptxt" id="vt" style="text-align:center"></div>`)+`<p class="hint">El infinitivo es el «nombre» del verbo: <b>${m.inf}</b>. Acaba en -ar, -er o -ir.</p>`;
  const init=root=>{const show=k=>{root.querySelector('#vt').innerHTML=`${{past:'Ayer',pres:'Hoy',fut:'Mañana'}[k]} → <b style="font-size:24px;color:#e5484d">${c[k][ni]}</b> (${TENSE_NAME[k]})`};root.querySelectorAll('[data-tn]').forEach(b=>b.onclick=()=>show(b.dataset.tn));show(m.tense||'pres')};
  return {html,init}}
function tiposLesson(q){const m=q.meta||{};return {html:box(`${m.toks?colorSentence(m.toks,'tag')+'<div class="legend"><span class="ct-s">sustantivo</span><span class="ct-a">adjetivo</span><span class="ct-v">verbo</span></div>':''}<div class="geo3"><div><b class="ct-s">Sustantivo</b><small>Nombra personas, animales, cosas o lugares: Lucía, perro, mesa, río.</small></div><div><b class="ct-a">Adjetivo</b><small>Dice cómo es el sustantivo: grande, azul, alegre.</small></div><div><b class="ct-v">Verbo</b><small>Expresa una acción: corre, salta, leía.</small></div></div>`)+'<p class="hint">Truco: si puedes poner «el» o «la» delante, es sustantivo (el perro). Si puedes decir «es muy…», es adjetivo (es muy alegre).</p>'}}
function tildeLesson(q){const W=q.meta&&q.meta.w;const ex=W?`<div class="sylrow">${W.sy.map((s,i)=>`<span class="${i===W.k?'ton':''}">${s}</span>`).join('')}</div><div class="steptxt" style="text-align:center">«${W.word}» es <b>${W.type}</b>. ${W.tilde?TILDE_RULE[W.type]+': lleva tilde.':'No le toca tilde.'}</div>`:'';
  return {html:box(ex+`<table class="rtab"><tr><th>Tipo</th><th>Dónde suena fuerte</th><th>¿Cuándo lleva tilde?</th></tr><tr><td><b>Aguda</b></td><td>última sílaba<br><small>ra-<u>tón</u>, re-<u>loj</u></small></td><td>si acaba en <b>n, s o vocal</b></td></tr><tr><td><b>Llana</b></td><td>penúltima<br><small><u>ár</u>-bol, <u>me</u>-sa</small></td><td>si <b>no</b> acaba en n, s ni vocal</td></tr><tr><td><b>Esdrújula</b></td><td>antepenúltima<br><small><u>pá</u>-ja-ro</small></td><td><b>siempre</b></td></tr></table>`)+'<p class="hint">Primero separa en sílabas y di la palabra en voz alta para notar dónde suena más fuerte.</p>'}}
function silabaLesson(q){const W=q.meta&&q.meta.w;if(!W)return tildeLesson(q);
  const html=box(`<div class="sylrow" id="sr">${W.sy.map((s,i)=>`<span data-s="${i}">${s}</span>`).join('')}</div><div style="text-align:center;margin-top:8px"><button class="btn sm" id="clap">👏 Dar una palmada</button></div><div class="steptxt" id="sc" style="text-align:center"></div>`)+`<p class="hint">Cada golpe de voz es una sílaba. La que suena más fuerte es la <b>sílaba tónica</b>: en «${W.word}» es «${W.sy[W.k]}».</p>`;
  const init=root=>{let k=0;root.querySelector('#clap').onclick=()=>{root.querySelectorAll('[data-s]').forEach(x=>x.classList.remove('on'));const sp=root.querySelector(`[data-s="${k}"]`);sp.classList.add('on');TTS.say(W.sy[k]);k++;root.querySelector('#sc').textContent=`${k} ${k===1?'sílaba':'sílabas'}`;if(k>=W.sy.length){root.querySelector('#sc').textContent=`${W.sy.length} sílabas: ${W.sy.join(' - ')}`;k=0}}};
  return {html,init}}
function letrasLLesson(){return {html:box(`<div class="steptxt"><div><b>m antes de p y b:</b> campo, también, hombro.</div><div><b>b delante de l y r:</b> blanco, brazo.</div><div><b>-aba con b:</b> cantaba, jugaba, saltaba.</div><div><b>-bir con b:</b> escribir, subir (menos hervir, servir, vivir).</div><div><b>rr entre vocales</b> si suena fuerte: perro, carro. Si suena suave, una r: pera.</div><div><b>Mayúscula:</b> al empezar, después de punto y en nombres propios (Lucía, Ávila, Toby). Los días y los meses van en minúscula.</div></div>`)+'<p class="hint">Hay palabras sin regla (vaca, llave, playa, jirafa): esas se aprenden leyendo y fijándose mucho.</p>'}}
function lecturaLesson(){return {html:box(`<div class="steptxt"><div><b>1.</b> Lee la pregunta antes de volver al texto.</div><div><b>2.</b> Busca en el texto las palabras importantes de la pregunta (un nombre, un lugar, un color…).</div><div><b>3.</b> Lee despacio la frase donde aparecen: casi siempre la respuesta está ahí o justo al lado.</div><div><b>4.</b> En verdadero o falso, comprueba cada parte de la frase: si una sola parte no es así, es falso.</div></div>`)}}
function vocabLesson(){return {html:box(`<div class="geo3"><div><b>Sinónimos</b><small>Significan lo mismo: contento = alegre, andar = caminar.</small></div><div><b>Antónimos</b><small>Significan lo contrario: frío ↔ caliente, subir ↔ bajar.</small></div><div><b>Familia de palabras</b><small>Comparten una parte y el significado: pan → panadero, panadería. «Pantalón» empieza igual pero no tiene que ver con el pan.</small></div></div>`)}}
/* --- por qué lleva (o no) tilde, aplicado a SU palabra --- */
function accDiag(W,given){if(given==null)return '';const g=String(given).replace(' (sin tilde)','').toLowerCase().trim();
  if(/^(sí|no)$/i.test(g)){return g==='sí'?(W.tilde?'':`Has dicho que lleva tilde, pero aplicando la regla sale que no. Revisa los pasos 3 y 4.`):(W.tilde?`Has dicho que no lleva tilde. Mira bien qué sílaba suena fuerte (paso 2): suele ser ahí donde está el lío.`:'')}
  if(noTilde(g)!==noTilde(W.word)){const ty=g.toLowerCase();return ['aguda','llana','esdrújula'].includes(ty)&&ty!==W.type?`Has dicho ${ty}, pero la sílaba que suena fuerte es «${W.sy[W.k]}», la ${POSN[W.sy.length-1-W.k]}.`:''}
  const ai=[...g].findIndex(c=>'áéíóú'.includes(c));
  if(ai<0&&W.tilde)return `Has dejado la palabra sin tilde. Tú te sabes la regla: el truco está en encontrar bien la sílaba fuerte y la última letra.`;
  if(ai>=0&&!W.tilde){let acc=0,which=0;W.sy.forEach((s,i)=>{if(ai>=acc&&ai<acc+s.length)which=i;acc+=s.length});return which===W.k?`Has acertado la sílaba que suena fuerte («${W.sy[W.k]}»), pero esta palabra no necesita tilde: mira el paso 4.`:`Has puesto la tilde en «${W.sy[which]}», pero la sílaba que suena fuerte es «${W.sy[W.k]}». Dila en voz alta despacio.`}
  if(ai>=0&&W.tilde){const right=[...W.word].findIndex(c=>'áéíóú'.includes(c));if(ai!==right)return `La tilde va en otra vocal: has marcado una sílaba que no es la fuerte. La fuerte es «${W.sy[W.k]}».`}
  return ''}
function whyLesson(W,given){const n=W.sy.length,pos=n-1-W.k;const last=W.word.slice(-1);const diag=accDiag(W,given);
  const steps=[`<b>1.</b> Sílabas: ${W.sy.join(' - ')}`,`<b>2.</b> Suena fuerte: <b>${W.sy[W.k]}</b> <button class="spk sm2" data-say="1">🔊</button>`,`<b>3.</b> Es la ${POSN[pos]} → <b>${W.type}</b>`,W.type==='esdrújula'?'<b>4.</b> Es esdrújula: da igual cómo termine.':`<b>4.</b> Termina en «<b>${noTilde(last)}</b>» → ${endsNSV(W)?'n, s o vocal':'ni n, ni s, ni vocal'}`,`<b>5.</b> ${cap(W.type)}${W.type==='esdrújula'?'':endsNSV(W)?' acabada en n, s o vocal':' acabada en otra letra'} → <b style="color:${W.tilde?'#b03434':'#0d6b4a'}">${W.tilde?'lleva tilde':'sin tilde'}</b>: <span class="bigw">${W.word}</span>`];
  const html=(diag?`<div class="diag">${diag}</div>`:'')+box(`<div class="sylrow" id="wr"></div><div class="steptxt" id="ws"></div>`+stepBtns);
  const init=root=>{let k=diag&&/sílaba que suena fuerte|sílaba fuerte|que no es la fuerte/.test(diag)?1:0;
    const draw=()=>{root.querySelector('#wr').innerHTML=W.sy.map((s,i)=>{let inner=esc(s);if(k>=4&&i===n-1&&W.type!=='esdrújula')inner=esc(s.slice(0,-1))+`<b class="endl">${esc(s.slice(-1))}</b>`;return `<span class="${k>=2&&i===W.k?'ton':''}">${inner}${k>=3?`<small>${['últ.','penúlt.','antepen.','ante.'][n-1-i]}</small>`:''}</span>`}).join('');
      root.querySelector('#ws').innerHTML=steps.slice(0,k).map((s,i)=>`<div class="${i===k-1?'cur':''}">${s}</div>`).join('')||'Pulsa «Siguiente paso» y vamos a aplicar tus reglas a esta palabra.';
      const sb=root.querySelector('[data-say]');if(sb)sb.onclick=()=>TTS.say(W.word)};
    root.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const a=b.dataset.act;k=a==='next'?Math.min(steps.length,k+1):a==='all'?steps.length:0;draw()});draw()};
  return {html,init}}
function accentListLesson(words){const ws=(words||[]).map(findW).filter(Boolean);if(!ws.length)return null;return {html:box(`<div class="steptxt">${ws.map(W=>`<div>${whyShort(W)}</div>`).join('')}</div>`)}}
function acentosLesson(q,given){const m=q.meta||{};if(m.w)return whyLesson(m.w,given);if(m.words)return accentListLesson(m.words);if(m.diac)return {html:box(`<table class="rtab"><tr><th>Con tilde</th><th>Sin tilde</th></tr><tr><td><b>él</b> (persona): él vive aquí</td><td><b>el</b> (+ nombre): el perro</td></tr><tr><td><b>tú</b> (persona): tú eres</td><td><b>tu</b> (de quién): tu mochila</td></tr><tr><td><b>mí</b>: para mí</td><td><b>mi</b>: mi casa</td></tr><tr><td><b>sí</b> (afirmar): sí, voy</td><td><b>si</b> (condición): si llueve…</td></tr><tr><td><b>té</b> (bebida)</td><td><b>te</b>: te quiero</td></tr><tr><td><b>más</b> (cantidad)</td><td></td></tr></table>`)+'<p class="hint">Truco: si puedes cambiarla por «ella» o «usted», lleva tilde (él, tú). Si va delante de un nombre (el perro, tu mochila), no.</p>'};return null}
Object.assign(HELP,{sujeto:sujetoLesson,verbo:verboLesson,tipospal:tiposLesson,tildes:acentosLesson,acentos:acentosLesson,tonica:acentosLesson,diacrit:acentosLesson,silabas:silabaLesson,letras_l:letrasLLesson,lectura:lecturaLesson,vocab:vocabLesson});

function lessonFor(q,given){
  const sk=SKM[q.skill];
  if(sk&&sk.bank){const raw=(sk.bank.find(x=>q.qid&&q.qid.endsWith('/'+(x.id||'')))||{});let html='';if(raw.ayuda)html+=box(rich(raw.ayuda));if(raw.ayuda_svg&&/^\s*<svg/i.test(raw.ayuda_svg))html+=box(`<div style="text-align:center">${cleanSvg(raw.ayuda_svg)}</div>`);if(sk.tema&&sk.tema.resumen)html+=box('<b>Recuerda</b><div style="margin-top:4px">'+rich(sk.tema.resumen)+'</div>');return html?{html}:null}
  try{const f=HELP[q.skill];return f?f(q,given):null}catch(e){console.error(e);return null}
}
function openHelp(q,given){
  const sk=SKM[q.skill];const l=lessonFor(q,given);
  if(Z&&Z.items.length&&Z.q===q)Z.items[Z.items.length-1].h=1;
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card helpcard"><div class="row"><span style="font-size:30px">💡</span><h3 style="flex:1;font-size:24px">Cómo se hace</h3><button class="xbtn" id="hx" style="background:#efeaff;color:var(--ink)">✕</button></div><div class="muted" style="font-weight:800;font-size:13px;margin:2px 0 8px">${esc(sk?sk.name:'')}${given!=null?` · tu respuesta: ${esc(given)}`:''}</div>
    <div id="hb">${l?l.html:''}</div>
    ${AI.fn?`<div class="hbox" style="background:#f6f3ff"><button class="btn sm" id="hai">🤖 ${l?'Explícamelo de otra forma':'Explícamelo con un ejemplo'}</button><div id="hait" class="steptxt"></div></div>`:''}
    ${!l&&!AI.fn?`<div class="hbox">${q.explain||'Repasa la explicación y vuelve a intentarlo en la próxima pregunta.'}</div>`:''}
    <button class="btn green" id="hok" style="width:100%;margin-top:12px">¡Entendido!</button></div>`;
  document.body.appendChild(m);if(l&&l.init)l.init(m.querySelector('#hb'));
  const close=()=>m.remove();m.querySelector('#hx').onclick=close;m.querySelector('#hok').onclick=close;m.onclick=e=>{if(e.target===m)close()};
  const hb=m.querySelector('#hai');if(hb)hb.onclick=async()=>{hb.disabled=true;hb.textContent='Pensando…';const out=m.querySelector('#hait');
    try{const shown=q.kind==='num'?fmt(q.answer):q.answer;const r=await AI.fn(`Eres una maestra paciente de 4.º de Primaria. Explica a una niña de 9 años cómo se resuelve esta pregunta, paso a paso, y pon un ejemplo parecido con otros números o datos. Máximo 130 palabras, frases cortas, tono cariñoso, sin emojis, en español de España. No uses markdown salvo saltos de línea.\nTema: ${sk?sk.name:''}\nPregunta: ${q.plain}\n${given!=null?'Ella respondió: '+given+'\n':''}${shown!==undefined?'Respuesta correcta: '+shown+'\n':''}`,{modelTier:'quick'});
      out.innerHTML=esc(r.text).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');hb.style.display='none'}
    catch(e){out.textContent='Ahora no puedo explicarlo. Prueba en un rato.';hb.disabled=false;hb.textContent='🤖 Explícamelo'}};
}
function hasHelp(q){return !!(AI.fn||lessonFor(q))}

/* ===================== zona de adultos ===================== */
function pinGate(){if(isAdult())return parent();
  const creating=!S.pin;let pin='',first='';
  const draw=(msg)=>{$app.innerHTML=header('Zona de adultos')+`<div class="pinpad"><p style="text-align:center;font-weight:800;font-size:18px">${msg}</p><div class="pindots">${[0,1,2,3].map(i=>`<i class="${i<pin.length?'on':''}"></i>`).join('')}</div><div class="keypad">${['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?`<button class="key" data-k="${k}">${k}</button>`:'<span></span>').join('')}</div></div>`;
    document.getElementById('back').onclick=home;
    $app.querySelectorAll('.key').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='⌫')pin=pin.slice(0,-1);else if(pin.length<4)pin+=k;
      if(pin.length===4){if(creating){if(!first){first=pin;pin='';return draw('Repite el PIN')}if(pin===first){S.pin=pin;Store.saveState(S);return parent()}first='';pin='';return draw('No coincide. Crea un PIN de 4 cifras')}
        if(pin===S.pin)return parent();pin='';return draw('PIN incorrecto. Prueba otra vez')}
      draw(msg)})};
  draw(creating?'Crea un PIN de 4 cifras para esta zona':'Introduce el PIN');
}
function lab(m,n){if(!n)return ['Sin empezar','#eee','#888'];if(n<3)return ['Empezando','#eef3ff','#3a62c9'];if(m>=0.9&&n>=8)return ['Dominado','#e3f8ef','#0d6b4a'];if(m>=0.75)return ['Casi','#fff7e0','#8a6400'];if(m>=0.5)return ['Aprendiendo','#fff1e6','#8a4210'];return ['A reforzar','#fde8e8','#b03434']}
function rel(t){if(!t)return '—';const d=dayNum()-dayNum(t);return d<=0?'hoy':d===1?'ayer':'hace '+d+' d'}
const itemType=i=>i.t||(SKM[i.s]&&SKM[i.s].bank?'mc':'num');
const inScope=(i,scope)=>scope==='all'||(SKM[i.s]&&SKM[i.s].subject===scope);
let PITEMS=[],PSCOPE='all';
function typeStats(items){const m={};items.forEach(i=>{const t=itemType(i);m[t]=m[t]||{n:0,ok:0,ms:0};m[t].n++;if(i.ok)m[t].ok++;m[t].ms+=i.ms||0});return m}
function aiPayloadFull(items,scope){
  const skills=ALL.filter(s=>scope==='all'||s.subject===scope);
  const conceptos=skills.filter(s=>st(s.id).n>0).map(s=>{const x=st(s.id);const its=items.filter(i=>i.s===s.id);
    return {id:s.id,asignatura:subj(s.subject).name,bloque:grp(s.group)?grp(s.group).name:'',concepto:s.name,respuestas:x.n,aciertos:x.ok,dominio_pct:Math.round(mastery(x)*100),ultimas_respuestas:x.hist.slice(-12).replace(/1/g,'✓').replace(/0/g,'✗'),tiempo_medio_s:its.length?Math.round(its.reduce((a,b)=>a+b.ms,0)/its.length/1000):null,ultima_practica:rel(x.last),prioridad_marcada:focusOf(s.group)==='prio'}});
  const fallos=items.filter(i=>!i.ok).slice(0,70).map(i=>({fecha:today(i.ts),concepto:skName(i.s),tipo:TYPE_LABEL[itemType(i)]||itemType(i),pregunta:i.q,respondio:i.a,correcta:i.c,parcial:i.p,miro_ayuda:!!i.h}));
  const aciertos=items.filter(i=>i.ok).slice(0,25).map(i=>({concepto:skName(i.s),tipo:TYPE_LABEL[itemType(i)],pregunta:i.q}));
  const act=[];for(let k=13;k>=0;k--){const d=today(Date.now()-k*DAY);const it=items.filter(x=>today(x.ts)===d);act.push({dia:d,preguntas:it.length,aciertos:it.filter(x=>x.ok).length})}
  const ts=typeStats(items);const tipos=Object.entries(ts).map(([t,v])=>({tipo:TYPE_LABEL[t]||t,respuestas:v.n,acierto_pct:Math.round(v.ok/v.n*100),tiempo_medio_s:Math.round(v.ms/v.n/1000)}));
  const out={alumna:S.name,curso:'4.º de Primaria',ambito:scope==='all'?'todas las asignaturas':subj(scope).name,hoy:today(),racha_dias:S.streak.n,misiones_totales:S.missions,conceptos_trabajados:conceptos,conceptos_sin_empezar:skills.filter(s=>!st(s.id).n).map(s=>s.name),acierto_por_tipo_de_ejercicio:tipos,fallos_recientes:fallos,aciertos_recientes:aciertos,actividad_14_dias:act};
  if(scope==='all'||scope==='mat'){const tb={};items.filter(i=>i.s==='tablas'&&i.m).forEach(i=>[i.m.a,i.m.b].forEach(f=>{tb['x'+f]=tb['x'+f]||{n:0,ok:0};tb['x'+f].n++;if(i.ok)tb['x'+f].ok++}));out.tablas_multiplicar=tb}
  return out;
}
async function runAI(btn,scope){
  const out=document.getElementById('aiout');if(!AI.fn){out.innerHTML='<p class="muted">El informe con IA no está disponible en esta vista.</p>';return}
  const items=PITEMS.filter(i=>inScope(i,scope));
  if(!items.length&&!ALL.some(s=>(scope==='all'||s.subject===scope)&&st(s.id).n>0)){out.innerHTML='<p class="muted">Todavía no hay respuestas que analizar aquí.</p>';return}
  btn.disabled=true;btn.textContent='Analizando…';out.innerHTML='<p class="muted" style="font-weight:700">Pensando… puede tardar hasta un minuto.</p>';
  const data=aiPayload(items,scope);const amb=scope==='all'?'de forma global (todas las asignaturas)':'solo en la asignatura de '+subj(scope).name;
  const prompt=`Eres un orientador educativo de Primaria. Analiza ${amb} los datos de práctica de ${S.name} (4.º de Primaria) en una app de repaso y escribe un informe para su padre. Usa solo estos datos, no inventes nada.

DATOS (JSON):
${JSON.stringify(data)}

Notas: "dominio_pct" pondera las últimas 10 respuestas. En "ultimas_respuestas", ✓ es acierto y ✗ fallo (de más antigua a más reciente). "fallos_recientes" muestra el tipo de ejercicio, lo que respondió y la respuesta correcta ("parcial" = fracción bien en ejercicios de relacionar, ordenar, clasificar o huecos): úsalo para detectar patrones concretos (olvida llevarse, confunde agudo y obtuso, falla una tabla concreta, faltas de ortografía en dictados, no lee bien el enunciado, coloca mal la coma, confunde unidades...). Fíjate también en si algún tipo de ejercicio le cuesta más (por ejemplo, escribir frente a elegir).

Responde SOLO con un objeto JSON con esta forma exacta:
{"resumen":"UN solo párrafo de 3 a 5 frases para su padre: cómo va en general, qué le falla en concreto (con el patrón de error principal y un ejemplo real) y la recomendación más útil para esta semana","conceptos":{"<id del concepto>":"máximo 10 palabras sobre cómo lo lleva"}}

Reglas: español de España, directo, sin emojis, sin listas ni títulos. Incluye en "conceptos" los ids de conceptos_trabajados. Si hay pocos datos, dilo en una frase.`;
  try{
    const res=await AI.fn.json(prompt,{modelTier:'default',cache:false});
    if(!res||typeof res!=='object'||!(res.resumen||res.global))throw {code:'invalid_json'};
    S.aiBy[scope]={ts:Date.now(),n:items.length,data:res};Store.saveState(S);parent(scope);
  }catch(e){
    const msg={not_granted:'No se ha dado permiso para usar Claude desde la app.',rate_limited:'Demasiadas peticiones ahora mismo. Prueba en un rato.',sampling_disabled:'Claude no está disponible para esta cuenta.',invalid_json:'La respuesta no ha llegado bien. Prueba otra vez.',session_expired:'Hay que volver a iniciar sesión.'}[e&&e.code]||(e&&e.message?esc(e.message):'No se ha podido generar el informe. Prueba otra vez.');
    out.innerHTML=`<p style="color:#b03434;font-weight:700">${msg}</p>`;btn.disabled=false;btn.textContent='Generar informe con IA';
  }
}
function aiHTML(scope){
  const r=S.aiBy[scope];if(!r||!r.data)return '';const d=r.data;
  return `<p class="muted" style="font-size:12.5px;font-weight:700;margin:0 0 6px">Generado ${new Date(r.ts).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} con ${r.n} respuestas</p><p style="font-weight:600;line-height:1.55;margin:0">${esc(d.resumen||d.global||'')}</p>`;
}
async function parent(scope){
  if(scope)PSCOPE=scope;scope=PSCOPE;if(scope!=='all'&&!subj(scope))scope=PSCOPE='all';
  if(!PITEMS.loaded){
    $app.innerHTML=header('Progreso de '+esc(S.name))+`<div class="notice">Cargando sesiones…</div>`;document.getElementById('back').onclick=home;
    const ses=await Store.listSessions();PITEMS=(ses||[]).flatMap(s=>(s.items||[]).map(it=>Object.assign({ts:s.ts},it)));PITEMS.loaded=true;PITEMS.failed=ses===null;
  }
  const items=PITEMS.filter(i=>inScope(i,scope));
  const skills=ALL.filter(s=>scope==='all'||s.subject===scope);const subs=SUBJECTS.filter(s=>scope==='all'||s.id===scope);
  const now=Date.now(),last7=items.filter(i=>now-i.ts<7*DAY),prev7=items.filter(i=>now-i.ts>=7*DAY&&now-i.ts<14*DAY);
  const acc=a=>a.length?Math.round(a.filter(x=>x.ok).length/a.length*100):null;
  const mins7=Math.round(last7.reduce((a,i)=>a+(i.ms||0),0)/60000);
  const days7=new Set(last7.map(i=>today(i.ts))).size;
  const a7=acc(last7),ap=acc(prev7);
  const days=[];for(let i=13;i>=0;i--){const d=today(now-i*DAY);const it=items.filter(x=>today(x.ts)===d);days.push({d,n:it.length,ok:it.filter(x=>x.ok).length})}
  const maxN=Math.max(10,...days.map(d=>d.n));
  const act=`<svg viewBox="0 0 560 170" width="100%">${days.map((d,i)=>{const x=10+i*39,h=d.n/maxN*120,ho=d.ok/maxN*120;return `<rect x="${x}" y="${140-h}" width="28" height="${h}" rx="4" fill="#f6c7c7"/><rect x="${x}" y="${140-ho}" width="28" height="${ho}" rx="4" fill="#22b07d"/>${d.n?`<text x="${x+14}" y="${134-h}" text-anchor="middle" font-size="11" font-weight="800" fill="#1d1b3a">${d.n}</text>`:''}<text x="${x+14}" y="158" text-anchor="middle" font-size="10" font-weight="700" fill="#6b6890">${+d.d.slice(8)}/${+d.d.slice(5,7)}</text>`}).join('')}</svg>`;
  const ai=S.aiBy[scope];const notes=Object.assign({},(S.aiBy.all&&S.aiBy.all.data&&S.aiBy.all.data.conceptos)||{},(ai&&ai.data&&ai.data.conceptos)||{});
  const rowOf=k=>{const s=st(k.id),m=mastery(s);const [L,bg,fg]=lab(m,s.n);
    const its=PITEMS.filter(i=>i.s===k.id);const r5=its.slice(0,5),p5=its.slice(5,10);let tr='';if(r5.length>=3&&p5.length>=3){const dlt=acc(r5)-acc(p5);tr=dlt>=15?'<span style="color:#0d6b4a">▲</span>':dlt<=-15?'<span style="color:#b03434">▼</span>':'<span class="muted">=</span>'}
    const avg=its.length?Math.round(its.reduce((a,b)=>a+b.ms,0)/its.length/1000):null;
    return `<tr><td><b>${esc(k.name)}</b>${notes[k.id]?`<div class="ai-note">${esc(notes[k.id])}</div>`:''}</td><td style="width:20%"><div class="mbar"><i style="width:${s.n?Math.round(m*100):0}%;background:${fg}"></i></div></td><td><span class="tagl" style="background:${bg};color:${fg}">${L}</span> ${tr}</td><td class="hide-sm">${s.n?s.ok+'/'+s.n:'—'}</td><td class="hide-sm">${avg!==null?avg+' s':'—'}</td><td>${rel(s.last)}</td></tr>`};
  const rows=subs.map(sb=>{const gs=GROUPS.filter(g=>g.subject===sb.id);
    return (scope==='all'?`<tr class="grp"><td colspan="6" style="color:${sb.hex};font-size:18px">${esc(sb.name)}</td></tr>`:'')+(sb.builtin?gs.map(g=>`<tr><td colspan="6" style="font-weight:800;color:${g.hex};font-size:13px;padding-top:10px">${g.name}</td></tr>`+ALL.filter(k=>k.group===g.id).map(rowOf).join('')).join(''):ALL.filter(k=>k.subject===sb.id).map(rowOf).join(''))}).join('');
  // tarjetas por asignatura (solo global)
  const subCards=scope==='all'&&SUBJECTS.length>1?`<div class="section"><div class="pgrid">${SUBJECTS.map(sb=>{const its=PITEMS.filter(i=>inScope(i,sb.id));const l7=its.filter(i=>now-i.ts<7*DAY);const ks=ALL.filter(k=>k.subject===sb.id);const dom=ks.filter(k=>starsOf(st(k.id))===3).length;
    return `<button class="kpi" data-tab="${sb.id}" style="text-align:left;border-left:6px solid ${sb.hex};cursor:pointer"><span>${esc(sb.name)}</span><b>${acc(l7)===null?'—':acc(l7)+'%'}</b><span>acierto 7 d · ${l7.length} preg. · ${dom}/${ks.length} dominados</span></button>`}).join('')}</div></div>`:'';
  // tipos de ejercicio
  const ts=typeStats(items);const tsHTML=Object.keys(ts).length?Object.entries(ts).sort((a,b)=>b[1].n-a[1].n).map(([t,v])=>{const p=Math.round(v.ok/v.n*100);const col=p>=85?'#22b07d':p>=65?'#f2b31b':'#ef5a5a';return `<div class="focus-row"><div style="flex:1">${TYPE_LABEL[t]||t}<div class="muted" style="font-size:12px">${v.n} respuestas · ${Math.round(v.ms/v.n/1000)} s de media</div></div><div style="width:40%"><div class="mbar"><i style="width:${p}%;background:${col}"></i></div></div><b style="width:46px;text-align:right">${p}%</b></div>`}).join(''):'<p class="muted">Sin datos todavía.</p>';
  const weak=skills.filter(k=>st(k.id).n>=3).sort((a,b)=>mastery(st(a.id))-mastery(st(b.id))).slice(0,3).filter(k=>mastery(st(k.id))<0.75);
  const tb={};items.filter(i=>i.s==='tablas'&&i.m).forEach(i=>{[i.m.a,i.m.b].forEach(f=>{if(f>=2&&f<=12){tb[f]=tb[f]||{n:0,ok:0};tb[f].n++;if(i.ok)tb[f].ok++}})});
  const tbHTML=[2,3,4,5,6,7,8,9,10,11,12].map(f=>{const x=tb[f];const p=x?x.ok/x.n:null;const col=p===null?'#eee':p>=0.9?'#22b07d':p>=0.7?'#f2b31b':'#ef5a5a';return `<div style="text-align:center"><div style="height:46px;border-radius:10px;background:${col};color:#fff;display:flex;align-items:center;justify-content:center;font-family:'Baloo 2';font-weight:800;font-size:18px">×${f}</div><div style="font-size:11px;font-weight:700;color:#6b6890;margin-top:3px">${x?Math.round(p*100)+'% · '+x.n:'—'}</div></div>`}).join('');
  const errs=items.filter(i=>!i.ok).slice(0,25);
  const seg=gid=>{const f=focusOf(gid);return `<span class="seg" data-g="${gid}"><button class="${f==='prio'?'on p':''}" data-f="prio">Prioridad</button><button class="${f==='on'?'on':''}" data-f="on">Normal</button><button class="${f==='off'?'on o':''}" data-f="off">Pausado</button></span>`};
  const focusHTML=subs.map(sb=>(scope==='all'?`<div style="font-family:'Baloo 2';font-weight:800;font-size:18px;color:${sb.hex};margin-top:10px">${esc(sb.name)}</div>`:'')+GROUPS.filter(g=>g.subject===sb.id).map(g=>{let info='';if(g.tema){const tc={};g.tema.preguntas.forEach(p=>{const t=String(p.tipo||'mc');tc[t]=(tc[t]||0)+1});info=`<div class="muted" style="font-size:12px">${g.tema.preguntas.length} preguntas (${Object.entries(tc).map(([t,n])=>n+' '+t).join(', ')})${g.tema.creado?' · cargado '+new Date(g.tema.creado).toLocaleDateString('es-ES',{day:'numeric',month:'short'}):''}${g.tema.fuente?' · '+esc(g.tema.fuente):''}</div>`}return `<div class="focus-row"><div style="flex:1">${esc(g.name)}${info}</div>${seg(g.id)}</div>`}).join('')).join('');
  const tabs=`<div class="tabs"><button class="${scope==='all'?'on':''}" data-tab="all">Global</button>${SUBJECTS.map(s=>`<button class="${scope===s.id?'on':''}" data-tab="${s.id}" style="${scope===s.id?`background:${s.hex};border-color:${s.hex}`:''}">${esc(s.name)}</button>`).join('')}</div>`;
  $app.innerHTML=header('Progreso de '+esc(S.name))+tabs+`
  ${Store.mode!=='db'?cloudBanner():''}
  ${PITEMS.failed?'<div class="notice">No se han podido cargar las sesiones ahora mismo; el dominio por concepto sí está al día.</div>':''}
  <div class="pgrid">
    ${scope==='all'?`<div class="kpi"><span>Racha</span><b>${S.streak.n} días</b><span>récord ${S.streak.best||0} · ${S.missions} misiones</span></div>`:`<div class="kpi"><span>Respuestas totales</span><b>${skills.reduce((a,k)=>a+st(k.id).n,0)}</b><span>${skills.reduce((a,k)=>a+st(k.id).ok,0)} aciertos</span></div>`}
    <div class="kpi"><span>Últimos 7 días</span><b>${days7}/7 días</b><span>${mins7} min · ${last7.length} preguntas</span></div>
    <div class="kpi"><span>Acierto 7 días</span><b>${a7===null?'—':a7+'%'}</b><span>${ap===null?'sin semana previa':'semana anterior: '+ap+'%'}</span></div>
    <div class="kpi"><span>${scope==='all'||scope==='mat'?'Conceptos':'Temas'} dominados</span><b>${skills.filter(k=>starsOf(st(k.id))===3).length}/${skills.length}</b><span>${skills.filter(k=>st(k.id).n>0).length} trabajados</span></div>
  </div>
  ${subCards}
  ${scope==='all'?examParentSection(PITEMS):''}
  <div class="section card ai-box"><div class="row"><h3 style="flex:1;margin:0">Informe con IA${scope==='all'?' (global)':' · '+esc(subj(scope).name)}</h3><button class="btn sm" id="aib">${ai?'Actualizar informe':'Generar informe con IA'}</button></div>
    <div id="aiout" style="margin-top:10px">${aiHTML(scope)||`<p class="muted" style="font-weight:700;margin:0">Claude analiza ${scope==='all'?'todas sus respuestas':'sus respuestas de esta asignatura'} y te dice qué le falla, por qué y qué hacer en casa. El informe queda guardado aquí.</p>`}</div></div>
  ${weak.length?`<div class="section card"><h3>Para reforzar</h3>${weak.map(k=>`<div style="font-weight:700;margin:4px 0">• ${esc(k.name)} <span class="muted">(${Math.round(mastery(st(k.id))*100)}% en las últimas respuestas)</span></div>`).join('')}<p class="muted" style="font-size:13px;margin:8px 0 0">Las misiones ya priorizan estos conceptos automáticamente.</p></div>`:''}
  <div class="section card"><h3>Actividad (14 días)</h3><div class="muted" style="font-size:13px;font-weight:700">Preguntas por día · <span style="color:#22b07d">verde = aciertos</span></div>${act}</div>
  <div class="section card"><h3>Cómo se sabe cada cosa</h3><p class="muted" style="font-size:13px;margin:0 0 8px">Dominio ponderado por las últimas 10 respuestas. ▲▼ = tendencia de las 5 últimas frente a las 5 anteriores.${Object.keys(notes).length?' En morado, la nota de la IA.':''}</p>
    <div style="overflow-x:auto"><table class="ptable"><tr><th>Concepto</th><th>Dominio</th><th>Estado</th><th class="hide-sm">Aciertos</th><th class="hide-sm">T. medio</th><th>Última</th></tr>${rows}</table></div></div>
  <div class="section card"><h3>Por tipo de ejercicio</h3>${tsHTML}</div>
  ${scope==='all'||scope==='mat'?`<div class="section card"><h3>Tablas de multiplicar</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:8px">${tbHTML}</div></div>`:''}
  <div class="section card"><h3>Últimos fallos</h3>${errs.length?`<div class="errlist">${errs.map(e=>`<div class="err" style="background:#faf9ff"><span class="when">${new Date(e.ts).toLocaleDateString('es-ES',{day:'numeric',month:'short'})} · ${esc(skName(e.s))} · ${TYPE_LABEL[itemType(e)]||''}${e.p!==undefined?' · '+Math.round(e.p*100)+'% bien':''}${e.h?' · miró la ayuda':''}</span><div><b>${esc(e.q)}</b></div><div>Respondió <b style="color:#b03434">${esc(e.a)}</b></div><div>Correcta <b style="color:#0d6b4a">${esc(e.c)}</b></div></div>`).join('')}</div>`:'<p class="muted">Ningún fallo registrado todavía.</p>'}</div>
  <div class="section card"><h3>Temas y prioridades</h3><p class="muted" style="font-size:13px;margin:0">Marca «Prioridad» si tiene examen pronto: la mitad de cada misión saldrá de ahí. «Pausado» lo saca de las misiones.</p>${focusHTML}</div>
  ${scope==='all'?tripSection():''}
  ${scope==='all'?`<div class="section card"><h3>Ajustes</h3>
    <div class="row" style="flex-wrap:wrap;gap:14px;font-weight:700">
      <label>Nombre <input type="text" id="nm" value="${esc(S.name)}" style="width:130px"></label>
      <label>Preguntas por misión <select id="pm">${[5,6,8,10,12].map(n=>`<option ${n===S.perMission?'selected':''}>${n}</option>`).join('')}</select></label>
      <label>Meta diaria <select id="gl">${[30,50,80,120,160].map(n=>`<option value="${n}" ${n===S.goal?'selected':''}>${n} XP</option>`).join('')}</select></label>
      <label><input type="checkbox" id="snd" ${S.sound?'checked':''}> Sonido</label>
    </div>
    <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:14px">
      <button class="btn sm" id="sv">Guardar ajustes</button>
      <button class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" id="cp">Copiar resumen</button>
      <button class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" id="np">Cambiar PIN</button>
      <button class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" id="lo2">Cerrar sesión en este dispositivo</button>
      <button class="btn sm ghost" style="background:#fde8e8;color:#b03434;box-shadow:0 4px 0 #f3c4c4" id="rs">Borrar progreso</button>
    </div></div>`:''}`;
  document.getElementById('back').onclick=()=>{PITEMS=[];home()};
  $app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{parent(b.dataset.tab);window.scrollTo(0,0)});
  document.getElementById('aib').onclick=e=>runAI(e.currentTarget,scope);autoReport(scope);
  $app.querySelectorAll('.seg').forEach(sg=>sg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const g=sg.dataset.g,f=b.dataset.f;if(f==='on')delete S.focus[g];else S.focus[g]=f;Store.saveState(S);sg.querySelectorAll('button').forEach(x=>{x.className=x.dataset.f===f?('on'+(f==='prio'?' p':f==='off'?' o':'')):''})}));
  if(scope!=='all')return;
  bindExamParent();bindTrip();
  document.getElementById('sv').onclick=()=>{S.name=document.getElementById('nm').value.trim()||S.name;S.perMission=+document.getElementById('pm').value;S.goal=+document.getElementById('gl').value;S.sound=document.getElementById('snd').checked;Store.saveState(S);toast('Ajustes guardados')};
  document.getElementById('np').onclick=()=>{S.pin='';pinGate()};
  document.getElementById('cp').onclick=async()=>{try{await navigator.clipboard.writeText(summaryText(PITEMS));toast('Resumen copiado')}catch(e){toast('No se pudo copiar')}};
  {const l2=document.getElementById('lo2');if(l2)l2.onclick=logout;}document.getElementById('rs').onclick=()=>{const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card"><h3 style="font-size:24px">¿Borrar todo el progreso?</h3><p class="muted" style="font-weight:700">Se pierden XP, gemas, cromos, compras, racha, estadísticas, informes y sesiones. Las fichas cargadas se mantienen. No se puede deshacer.</p><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sm ghost" style="background:#eee;color:var(--ink)" id="no">Cancelar</button><button class="btn sm" style="background:var(--ko);box-shadow:0 4px 0 #a33" id="si">Borrar</button></div></div>`;document.body.appendChild(m);m.querySelector('#no').onclick=()=>m.remove();m.querySelector('#si').onclick=async()=>{m.remove();const keep={name:S.name,pin:S.pin,sound:S.sound,perMission:S.perMission,goal:S.goal,focus:S.focus};S=Object.assign(blank(),keep);applyTheme();await Store.saveState(S);await Store.clearAll();PITEMS=[];toast('Progreso borrado');home()}};
}
/* ===================== exámenes ===================== */
let EXAMS=[];
window.EXAM_SEED=[];
function examSkills(e,subject){const out=new Set();for(const p of (e.skills||[])){if(p.startsWith('subj:'))ALL.filter(s=>s.subject===p.slice(5)).forEach(s=>out.add(s.id));else if(p.endsWith('*'))ALL.filter(s=>s.id.startsWith(p.slice(0,-1))).forEach(s=>out.add(s.id));else if(SKM[p])out.add(p)}return [...out].filter(id=>!subject||SKM[id].subject===subject)}
function readiness(e){const ids=examSkills(e);if(!ids.length)return null;let t=0;for(const id of ids){const s=st(id);t+=mastery(s)*Math.min(1,s.n/6)}return t/ids.length}
const daysTo=e=>e.fecha?numOfDate(e.fecha)-dayNum():null;
const fkey=e=>e.fecha||'9999';
function pendingExams(){return EXAMS.filter(e=>!e.hecho&&(daysTo(e)===null||daysTo(e)>=0)).sort((a,b)=>fkey(a)<fkey(b)?-1:fkey(a)>fkey(b)?1:(readiness(a)||0)-(readiness(b)||0))}
function nextExam(subject){return pendingExams().find(e=>daysTo(e)!==null&&daysTo(e)<=10&&examSkills(e,subject).length)||null}
const fdate=(s,o)=>!s?'fecha por confirmar':new Date(s+'T12:00:00').toLocaleDateString('es-ES',o||{weekday:'long',day:'numeric',month:'long'});
const exSub=e=>SUBJECTS.find(s=>s.name===e.asignatura)||subj(slug(e.asignatura))||{hex:'#8a84b8',name:e.asignatura};
function inDays(d){return d===null?'sin fecha':d===0?'¡hoy!':d===1?'mañana':'en '+d+' días'}
function readyLab(r){if(r===null)return ['Sin ejercicios aún','#8a84b8'];if(r>=0.8)return ['¡Lista!','#22b07d'];if(r>=0.6)return ['Casi lista','#4fae5a'];if(r>=0.35)return ['Va por buen camino','#f2b31b'];if(r>0)return ['Hay que repasar','#ff8a3d'];return ['Sin empezar','#ef5a5a']}
function examQuiz(e){const ids=examSkills(e);const n=Math.max(S.perMission,10);const out=[],cnt={};const unseen=ids.filter(id=>st(id).n===0);for(const id of unseen.slice(0,3)){out.push(id,id);cnt[id]=2}
  let g=0;while(out.length<n&&g++<400){const id=weighted(ids);if((cnt[id]||0)<Math.max(2,Math.ceil(n/ids.length)+1)){out.push(id);cnt[id]=(cnt[id]||0)+1}}while(out.length<n)out.push(pick(ids));return spread(out.slice(0,n))}
function examStudy(e){const ids=examSkills(e);if(!ids.length){toast('Aún no hay ejercicios para este examen');return}startQuiz(examQuiz(e),'examen:'+e.id)}
function examCard(e,kid){const sb=exSub(e),d=daysTo(e),r=readiness(e),[L,col]=readyLab(r);const pct=r===null?0:Math.round(r*100);const moved=e.fechaOrig&&e.fechaOrig!==e.fecha;
  return `<div class="excard" style="border-left-color:${sb.hex}"><div class="row" style="align-items:flex-start;gap:10px"><div style="flex:1"><div class="exsub" style="color:${sb.hex}">${esc(e.asignatura)}</div><div class="extit">${esc(e.titulo)}</div>
  <div class="exdate">${e.hecho?'Hecho':cap(fdate(e.fecha))}${moved&&!e.hecho?` <span class="exmoved">antes: ${fdate(e.fechaOrig,{weekday:'short',day:'numeric'})}</span>`:''}</div></div>
  ${e.hecho?(e.res!=null&&e.res!==''?`<div class="exgrade">${esc(e.res)}</div>`:'<div class="exdays">✓</div>'):`<div class="exdays ${d!==null&&d<=2?'hot':''}">${inDays(d)}</div>`}</div>
  ${e.hecho?'':`<div class="exbar"><i style="width:${Math.max(pct,r===null?0:3)}%;background:${col}"></i></div><div class="row" style="justify-content:space-between;font-weight:800;font-size:13px;margin-top:4px"><span style="color:${col}">${L}</span><span class="muted">${r===null?'':pct+'% preparada'}</span></div>`}
  ${e.nota?`<div class="exnota">📖 ${esc(e.nota)}</div>`:''}${e.aviso&&!e.hecho?`<div class="exwarn">✈️ ${esc(e.aviso)}</div>`:''}${!kid&&e.falta?`<div class="exwarn">📚 ${esc(e.falta)}</div>`:''}
  ${kid&&!e.hecho?`<div class="row" style="gap:8px;margin-top:10px">${(e.estudio||[]).length?`<button class="btn sm ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" data-est="${e.id}">📖 Estudiar <small style="opacity:.7">${readOf(e).length}/${e.estudio.length}</small></button>`:''}<button class="btn sm" style="flex:1;background:${sb.hex};box-shadow:0 4px 0 #0003" data-exs="${e.id}">${examSkills(e).length?'✏️ Practicar':'Pronto habrá ejercicios'}</button></div>`:''}</div>`}
function homeExamCard(){const ex=pendingExams()[0];if(!ex)return '';const d=daysTo(ex),r=readiness(ex),[L,col]=readyLab(r);const sb=exSub(ex);const more=pendingExams().length-1;
  return `<div class="exhome" style="border-color:${sb.hex}"><div style="font-size:34px">📝</div><div style="flex:1"><div style="font-weight:800;font-size:13px;opacity:.8">Próximo examen · ${inDays(d)}</div><div style="font-family:'Baloo 2';font-weight:800;font-size:19px;line-height:1.15">${esc(ex.asignatura)}: ${esc(ex.titulo)}</div>
  <div class="exbar" style="background:#ffffff22"><i style="width:${r===null?0:Math.max(3,Math.round(r*100))}%;background:${col}"></i></div><div style="font-size:12px;font-weight:800;margin-top:3px">${L}${r===null?'':' · '+Math.round(r*100)+'%'}${more>0?` · y ${more} más`:''}</div></div>
  <div style="display:flex;flex-direction:column;gap:6px">${examHasStudy(ex)?`<button class="btn sm" data-est="${ex.id}" style="background:#ff7ab6;box-shadow:0 4px 0 #d94f8f">📖 Estudiar</button>`:""}<button class="btn sm green" data-exs="${ex.id}">✏️ Practicar</button><button class="btn sm ghost" id="exall" style="background:#ffffff22;color:#fff;box-shadow:none">Todos los exámenes</button></div></div>`}
function bindExamBtns(){$app.querySelectorAll('[data-est]').forEach(b=>b.onclick=()=>{const e=EXAMS.find(x=>x.id===b.dataset.est);if(e)studyExam(e)});$app.querySelectorAll('[data-exs]').forEach(b=>b.onclick=()=>{const e=EXAMS.find(x=>x.id===b.dataset.exs);if(e)examStudy(e)});const a=document.getElementById('exall');if(a)a.onclick=examsView}
function examsView(){const pend=pendingExams(),done=EXAMS.filter(e=>e.hecho||(daysTo(e)!==null&&daysTo(e)<0)).sort((a,b)=>fkey(a)<fkey(b)?1:-1);
  const byDay={};pend.forEach(e=>{const k=e.fecha||'';(byDay[k]=byDay[k]||[]).push(e)});
  $app.innerHTML=header('Mis exámenes')+`<p style="font-weight:800;opacity:.85;margin:0 0 12px">Cada vez que repasas un examen, su barra sube. ¡Llénalas todas antes de cada fecha!</p>`+
  (pend.length?Object.entries(byDay).map(([f,es])=>`<div class="exday">${f?cap(fdate(f))+' · '+inDays(numOfDate(f)-dayNum()):'Sin fecha todavía'}</div>`+es.map(e=>examCard(e,true)).join('')).join(''):'<div class="notice">No hay exámenes pendientes. ¡A disfrutar!</div>')+
  (done.length?`<div class="exday" style="opacity:.7">Ya hechos</div>`+done.map(e=>examCard(e,true)).join(''):'');
  document.getElementById('back').onclick=home;bindExamBtns()}
function examParentSection(items){if(!EXAMS.length)return '';const now=Date.now();
  const rows=EXAMS.slice().sort((a,b)=>fkey(a)<fkey(b)?-1:1).map(e=>{const ids=new Set(examSkills(e));const its=items.filter(i=>ids.has(i.s));const l7=its.filter(i=>now-i.ts<7*DAY);const acc=l7.length?Math.round(l7.filter(i=>i.ok).length/l7.length*100):null;const r=readiness(e),[L,col]=readyLab(r);const sb=exSub(e);
    const weak=[...ids].filter(id=>st(id).n>=3).sort((a,b)=>mastery(st(a))-mastery(st(b))).slice(0,2).filter(id=>mastery(st(id))<0.7);
    return `<div class="exprow" data-ex="${e.id}"><div class="row" style="gap:10px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:200px"><b style="color:${sb.hex}">${esc(e.asignatura)}</b> · <b>${esc(e.titulo)}</b>
      <div class="muted" style="font-size:12px;font-weight:700">${e.nota?esc(e.nota):''}${e.fechaOrig&&e.fechaOrig!==e.fecha?' · fecha original: '+fdate(e.fechaOrig,{weekday:'short',day:'numeric',month:'short'}):''}</div>
      ${e.falta?`<div style="font-size:12px;font-weight:800;color:#b06a00;margin-top:3px">📚 ${esc(e.falta)}</div>`:''}
      ${weak.length?`<div style="font-size:12px;font-weight:800;color:#b03434;margin-top:3px">Flojo: ${weak.map(id=>esc(skName(id))).join(', ')}</div>`:''}</div>
      <div style="width:150px"><div class="mbar"><i style="width:${r===null?0:Math.round(r*100)}%;background:${col}"></i></div><div style="font-size:12px;font-weight:800;color:${col};margin-top:3px">${L}${r===null?'':' · '+Math.round(r*100)+'%'}</div><div class="muted" style="font-size:12px;font-weight:700">${l7.length} preg. en 7 d${acc===null?'':' · '+acc+'% bien'}</div>${(e.estudio||[]).length?`<div class="muted" style="font-size:12px;font-weight:700">Ha leído ${readOf(e).length}/${e.estudio.length} apartados</div>`:''}</div></div>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px;font-weight:700;font-size:14px"><label>Fecha <input type="date" class="exf" value="${e.fecha||''}"></label><label><input type="checkbox" class="exh" ${e.hecho?'checked':''}> Hecho</label><label>Nota <input type="text" class="exr" value="${esc(e.res==null?'':e.res)}" placeholder="—" style="width:70px"></label><button class="btn sm" data-exsave>Guardar</button></div></div>`}).join('');
  return `<div class="section card"><h3>Exámenes y controles</h3><p class="muted" style="font-size:13px;margin:0 0 8px">«Preparada» combina el dominio y cuántas preguntas ha hecho de cada tema del examen. Hasta el examen, las misiones meten automáticamente preguntas del más cercano (más cuanto más cerca está). Al volver del examen, marca «Hecho» y apunta la nota.</p>${rows}</div>`}
function bindExamParent(){$app.querySelectorAll('[data-exsave]').forEach(b=>b.onclick=async()=>{const row=b.closest('[data-ex]');const e=EXAMS.find(x=>x.id===row.dataset.ex);if(!e)return;const f=row.querySelector('.exf').value;if(f)e.fecha=f;else delete e.fecha;e.hecho=row.querySelector('.exh').checked;const r=row.querySelector('.exr').value.trim();e.res=r||null;if(await Store.saveExam(e)){toast('Examen guardado');parent()}})}

/* ===================== estudiar para el examen ===================== */
const plainOf=h=>String(h||'').replace(/<br\s*\/?>/gi,'. ').replace(/<[^>]+>/g,' ').replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu,'').replace(/\s+/g,' ').trim();
function readOf(e){S.leido=S.leido||{};return S.leido[e.id]||[]}
function studyView(e,i){const L=e.estudio||[];if(!L.length)return;i=Math.max(0,Math.min(i||0,L.length-1));const x=L[i],sb=exSub(e);
  const rd=readOf(e);if(!rd.includes(i)){S.leido[e.id]=rd.concat(i);Store.saveState(S)}
  const n=S.leido[e.id].length;
  let vis='';if(x.dib&&DIB[x.dib])vis=`<div class="qvis">${DIB[x.dib]}</div>`;if(x.svg&&DIB[String(x.svg).toLowerCase()])vis=`<div class="qvis">${DIB[String(x.svg).toLowerCase()]}</div>`;
  if(x.dibs)vis=`<div class="stgrid">${x.dibs.map((d,k)=>`<figure>${DIB[d]||''}<figcaption>${esc(x.dibl[k])}</figcaption></figure>`).join('')}</div>`;
  $app.innerHTML=header('Estudiar')+`<div class="stmeta" style="color:${sb.hex}">${esc(e.asignatura)} · ${esc(e.titulo)}</div>
  <div class="stdots">${L.map((_,k)=>`<button data-go="${k}" class="${k===i?'on':''} ${S.leido[e.id].includes(k)?'ok':''}"></button>`).join('')}</div>
  <div class="stcard" style="border-top-color:${sb.hex}"><div class="row" style="align-items:flex-start;gap:8px"><h3 style="flex:1">${rich(x.t)}</h3><button class="xbtn" id="stsay" title="Escuchar" style="background:#efeaff;color:#5b3fd6">🔊</button></div>
  <div class="sttext">${x.h}</div>${vis}
  ${x.ej?`<div class="stej"><b>Ejemplo</b><div>${x.ej}</div></div>`:''}${x.truco?`<div class="sttruco"><b>Truco</b><div>${x.truco}</div></div>`:''}
  ${x.skill&&SKM[x.skill]?`<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" id="sthelp">Ver cómo se hace</button><button class="btn sm" style="background:${sb.hex};box-shadow:0 4px 0 #0003" id="stprac">Practicar esto</button></div>`:''}</div>
  <div class="row" style="gap:10px;margin-top:14px"><button class="btn sm ghost" style="flex:1;background:#ffffff22;color:#fff;box-shadow:none;${i?'':'visibility:hidden'}" id="stprev">‹ Anterior</button>
  ${i<L.length-1?`<button class="btn sm" style="flex:1" id="stnext">Siguiente ›</button>`:`<button class="btn sm green" style="flex:1" id="stend">¡Ahora a practicar! 🚀</button>`}</div>
  <p style="text-align:center;font-weight:800;opacity:.8;font-size:13px;margin-top:10px">Has leído ${n} de ${L.length} apartados</p>`;
  document.getElementById('back').onclick=examsView;
  $app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>studyView(e,+b.dataset.go));
  const pv=document.getElementById('stprev');if(pv)pv.onclick=()=>studyView(e,i-1);
  const nx=document.getElementById('stnext');if(nx)nx.onclick=()=>{studyView(e,i+1);window.scrollTo(0,0)};
  const en=document.getElementById('stend');if(en)en.onclick=()=>examStudy(e);
  document.getElementById('stsay').onclick=()=>{if(x.say)TTS.say(x.say,x.lang||'en',0.85);else TTS.say(plainOf(x.t+'. '+x.h+(x.ej?'. Ejemplo. '+x.ej:'')),'es')};
  const hp=document.getElementById('sthelp');if(hp)hp.onclick=()=>{let q;try{q=makeAny(x.skill,new Set())}catch(err){return}openHelp(q,null)};
  const pr=document.getElementById('stprac');if(pr)pr.onclick=()=>startQuiz(Array(6).fill(x.skill),'concepto:'+x.skill);
}
/* ===================== viaje: exportar / importar ===================== */
function tripPayload(){let ses=[];try{ses=JSON.parse(localStorage.getItem(LSK+'-ses')||'[]')}catch(e){}const st=JSON.parse(JSON.stringify(S));delete st.aiBy;return 'GALAXIA1:'+JSON.stringify({kind:'galaxia-viaje',v:1,base:S.offBase||{xp:0,gems:0,missions:0,answered:0},state:st,sessions:ses,at:Date.now()})}
function tripSection(){
  if(window.OFFLINE){let n=0;try{n=JSON.parse(localStorage.getItem(LSK+'-ses')||'[]').length}catch(e){}
    return `<div class="section card"><h3>✈️ Pasar el progreso del viaje a la app</h3><p class="muted" style="font-weight:700;margin:0 0 10px">Lleva ${n} ${n===1?'sesión':'sesiones'} en este dispositivo. Al volver: copia el código o guarda el archivo, abre la app con internet (galaxia-del-saber.vercel.app), entra en la Zona de adultos y pulsa «Importar progreso del viaje».</p><div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn sm" id="tcopy">Copiar código</button><button class="btn sm ghost hb2" id="tfile">Guardar archivo</button></div><textarea id="tcode" class="tarea" style="min-height:70px;font-size:12px;margin-top:10px" readonly></textarea></div>`}
  return `<div class="section card"><h3>✈️ Importar progreso del viaje</h3><p class="muted" style="font-weight:700;margin:0 0 10px">Si ha usado la versión sin internet, pega aquí el código que da su Zona de adultos (o elige el archivo guardado).</p><textarea id="timp" class="tarea" style="min-height:70px;font-size:12px" placeholder="GALAXIA1:{...}"></textarea><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" id="tgo">Importar</button><label class="btn sm ghost hb2" style="cursor:pointer">Elegir archivo<input type="file" id="tf" accept=".txt,.json" style="display:none"></label></div><div id="tres" class="steptxt"></div></div>`;
}
function bindTrip(){
  if(window.OFFLINE){const ta=document.getElementById('tcode');if(!ta)return;ta.value=tripPayload();
    document.getElementById('tcopy').onclick=async()=>{ta.value=tripPayload();try{await navigator.clipboard.writeText(ta.value);toast('Código copiado')}catch(e){ta.select();toast('Selecciona y copia el texto')}};
    document.getElementById('tfile').onclick=()=>{const b=new Blob([tripPayload()],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='progreso-viaje-'+today()+'.txt';document.body.appendChild(a);a.click();a.remove()};return}
  const go=document.getElementById('tgo');if(!go)return;const out=document.getElementById('tres');
  const run=async txt=>{if(Store.mode!=='db'){out.innerHTML='<b style="color:#b03434">Abre la app con internet para importar.</b>';return}go.disabled=true;out.textContent='Importando…';try{const n=await importTrip(txt);out.innerHTML=`<b style="color:#0d6b4a">¡Hecho! ${n} ${n===1?'sesión nueva':'sesiones nuevas'} añadidas.</b>`;PITEMS=[];setTimeout(()=>parent('all'),1200)}catch(e){out.innerHTML=`<b style="color:#b03434">No se ha podido importar: ${esc(e&&e.message||e)}</b>`;go.disabled=false}};
  go.onclick=()=>run(document.getElementById('timp').value);
  document.getElementById('tf').onchange=async e=>{const f=e.target.files[0];if(f)run(await f.text())};
}
async function importTrip(txt){
  let d;try{d=JSON.parse(String(txt).trim().replace(/^GALAXIA1:/,''))}catch(e){throw new Error('el código no es válido o está incompleto')}
  if(!d||d.kind!=='galaxia-viaje'||!d.state)throw new Error('no es un código de la Galaxia');
  const prev=await Store.listSessions()||[];const have=new Set(prev.map(s=>s.id));const news=(d.sessions||[]).filter(s=>s&&s.id&&!have.has(s.id));
  for(const s of news)await Store.addSession(s);
  const o=d.state,b=d.base||{};
  S.xp+=Math.max(0,(o.xp||0)-(b.xp||0));S.gems=Math.max(0,S.gems+((o.gems||0)-(b.gems||0)));S.missions+=Math.max(0,(o.missions||0)-(b.missions||0));S.answered=(S.answered||0)+Math.max(0,(o.answered||0)-(b.answered||0));S.perfects=Math.max(S.perfects||0,o.perfects||0);
  for(const [k,v] of Object.entries(o.stickers||{}))S.stickers[k]=Math.max(S.stickers[k]||0,v);
  S.owned=[...new Set(S.owned.concat(o.owned||[]))];S.av=Object.assign({},S.av,o.av||{});S.equip=Object.assign({},S.equip,o.equip||{});S.freezes=Math.max(S.freezes||0,o.freezes||0);
  for(const [k,v] of Object.entries(o.ach||{}))S.ach[k]=Math.max(S.ach[k]||0,v);
  S.days=[...new Set(S.days.concat(o.days||[]))].sort();
  const all=prev.concat(news);S.skills={};rebuildFromSessions(all);
  await Store.saveState(S);applyTheme();return news.length;
}
function summaryText(items){
  const lines=[`Progreso de ${S.name} — ${new Date().toLocaleDateString('es-ES')}`,`XP ${S.xp} · ${S.missions} misiones · racha ${S.streak.n} (récord ${S.streak.best||0})`,''];
  SUBJECTS.forEach(sb=>{lines.push(sb.name);ALL.filter(k=>k.subject===sb.id).forEach(k=>{const s=st(k.id);lines.push(`  ${k.name}: ${s.n?Math.round(mastery(s)*100)+'% ('+s.ok+'/'+s.n+') · '+lab(mastery(s),s.n)[0]:'sin empezar'}`)})});
  const ts=typeStats(items);if(Object.keys(ts).length){lines.push('','Por tipo de ejercicio:');Object.entries(ts).forEach(([t,v])=>lines.push(`  ${TYPE_LABEL[t]||t}: ${Math.round(v.ok/v.n*100)}% (${v.n})`))}
  const errs=items.filter(i=>!i.ok).slice(0,15);if(errs.length){lines.push('','Últimos fallos:');errs.forEach(e=>lines.push(`  [${skName(e.s)}] ${e.q} → respondió ${e.a}, correcta ${e.c}`))}
  if(S.aiBy.all&&S.aiBy.all.data&&S.aiBy.all.data.global)lines.push('','Informe IA: '+S.aiBy.all.data.global);
  return lines.join('\n');
}

/* ===================== reparación (estado que no se guardaba) ===================== */
function rebuildFromSessions(ses){
  const asc=ses.slice().sort((a,b)=>a.ts-b.ts);
  if(!Object.keys(S.skills).length){const sk={};
    for(const s of asc)for(const it of (s.items||[])){if(!it||!it.s)continue;const x=sk[it.s]||{n:0,ok:0,hist:'',box:0,last:0};x.n++;if(it.ok)x.ok++;x.hist=(x.hist+(it.ok?'1':'0')).slice(-20);x.box=it.ok?Math.min(5,x.box+1):Math.max(0,x.box-2);x.last=s.ts;sk[it.s]=x}
    S.skills=sk}
  const expected=asc.filter(s=>s.complete).reduce((a,s)=>a+(s.n&&s.ok===s.n?2:1),0);
  let have=Object.values(S.stickers).reduce((a,b)=>a+b,0);
  while(have<expected){const st2=pickSticker();if(!st2)break;S.stickers[st2]=(S.stickers[st2]||0)+1;have++}
  const days=[...new Set(asc.filter(s=>s.complete||s.n>=3).map(s=>s.day||today(s.ts)))].sort();
  S.days=[...new Set(S.days.concat(days))].sort().slice(-120);
  const nums2=S.days.map(numOfDate);let best=0,run=0,prev=null;for(const d of nums2){run=(prev!==null&&d===prev+1)?run+1:1;best=Math.max(best,run);prev=d}
  const last=S.days[S.days.length-1];if(last&&dayNum()-numOfDate(last)<=1){S.streak={n:run,last,best:Math.max(best,S.streak.best||0)}}else S.streak={n:0,last:'',best:Math.max(best,S.streak.best||0)};
  S.perfects=Math.max(S.perfects||0,asc.filter(s=>s.complete&&s.n&&s.ok===s.n).length);
}
/* ===================== entrar, elegir alumna y panel de administración ===================== */
const isAdult=()=>API.me&&API.me.user&&API.me.user.role!=='student';
function loginView(msg){
  document.documentElement.style.removeProperty('--bg');
  $app.innerHTML=`<div style="max-width:380px;margin:12vh auto 0;text-align:center">${mascot(96,{})}<h1 style="margin:10px 0 4px">Galaxia del Saber</h1><p style="font-weight:800;opacity:.8;margin:0 0 18px">Entra con tu usuario y contraseña</p>
  <form id="lf" class="card" style="text-align:left;color:var(--ink)"><label style="font-weight:800">Usuario<input class="tinput" id="lu" autocomplete="username" autocapitalize="off" spellcheck="false" style="margin-top:4px"></label>
  <label style="font-weight:800;display:block;margin-top:10px">Contraseña<input class="tinput" id="lp" type="password" autocomplete="current-password" style="margin-top:4px"></label>
  ${msg?`<p style="color:#b03434;font-weight:800;margin:10px 0 0">${esc(msg)}</p>`:''}<button class="btn green" style="width:100%;margin-top:14px">Entrar 🚀</button></form></div>`;
  document.getElementById('lu').focus();
  document.getElementById('lf').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;b.textContent='Entrando…';
    try{await API.send('/api/auth','POST',{action:'login',username:document.getElementById('lu').value,password:document.getElementById('lp').value});start()}catch(err){loginView(err.message)}}}
async function logout(){try{await API.send('/api/auth','POST',{action:'logout'})}catch(e){}location.reload()}
function pickStudent(){const me=API.me;const sts=me.students||[];
  if((me.user.role==='student'||me.user.role==='parent')&&sts.length===1)return bootStudent(sts[0].id);
  $app.innerHTML=`<div style="max-width:520px;margin:8vh auto 0"><h1>Hola, ${esc(me.user.name||me.user.username)}</h1><p style="font-weight:800;opacity:.8">¿Con quién quieres entrar?</p>
  <div class="subjects">${sts.map(s=>`<button class="subject" data-st="${s.id}" style="background:linear-gradient(135deg,#a66bff,#5b3fd6)">${esc(s.name)}<small>Entrar en su galaxia</small></button>`).join('')||'<div class="notice">Todavía no hay alumnas.</div>'}</div>
  ${me.user.role==='admin'?`<button class="btn" style="width:100%;margin-top:16px" id="adm">Panel de administración</button>`:''}
  <div style="text-align:center;margin-top:18px"><button class="link" id="lo">Cerrar sesión</button></div></div>`;
  $app.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>bootStudent(+b.dataset.st));
  const a=document.getElementById('adm');if(a)a.onclick=adminView;document.getElementById('lo').onclick=logout}
async function bootStudent(id){
  API.sid=id;Store.cache=null;Store.q=Promise.resolve();PITEMS=[];S=null;Z=null;
  $app.innerHTML=`<div style="text-align:center;margin-top:30vh">${mascot(100,{})}<h2 style="margin-top:10px">Preparando la nave…</h2></div>`;
  let all;try{all=await Store.loadAll()}catch(e){$app.innerHTML=`<div class="notice">No se pudo cargar: ${esc(e.message)}</div>`;return}
  await Promise.all([AI.init(),TTS.init()]);
  const saved=all.state;EXAMS=(all.exams||[]).map(x=>Object.assign({},x));
  S=migrate(Object.assign(blank(),JSON.parse(JSON.stringify(saved||{}))));
  if(!saved){S.name=all.name||S.name;Store.saveState(S)}
  buildRegistry(all.temas||[]);ensureDay();
  {const tIds=(all.temas||[]).map(t=>t.id),eIds=EXAMS.map(e=>e.id);
   if(!S.seen){S.seen={t:tIds,e:eIds};Store.saveState(S);NEWS=null}
   else{const nt=(all.temas||[]).filter(t=>!S.seen.t.includes(t.id)),ne=EXAMS.filter(e=>!S.seen.e.includes(e.id));NEWS=(nt.length||ne.length)?{t:nt,e:ne,tIds,eIds}:null}}
  if(!window.OFFLINE)await syncOffline(id);
  if(S.fix!==3){try{const ses=await Store.listSessions();if(ses&&ses.length)rebuildFromSessions(ses);S.fix=3;Store.saveState(S)}catch(e){}}
  streakNote=checkStreak();if(streakNote)Store.saveState(S);
  initMastered();migrateStickers();applyTheme();home();babyIntro();newsModal();offlinePrompt();liveStart();
}
async function start(){
  if(window.OFFLINE)return bootOffline(window.OFFLINE_SEED||{});
  regSW();
  $app.innerHTML=`<div style="text-align:center;margin-top:30vh">${mascot(100,{})}<h2 style="margin-top:10px">Preparando la nave…</h2></div>`;
  let me=null;try{me=await API.get('/api/auth')}catch(e){const sn=lastSnap();if(sn){window.OFFLINE_AUTO=true;enableOffline(sn);return bootOffline(sn)}return loginView('No hay conexión. Para usar la app sin internet, pulsa antes «Preparar sin internet» con conexión.')}
  if(!me||!me.user)return loginView();
  API.me=me;pickStudent();
}

/* ---------- panel de administración ---------- */
let ADM=null;
const admBtn='class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff"';
async function adminView(tab){if(typeof tab!=='string')tab='uso';
  $app.innerHTML=`<div class="notice">Cargando…</div>`;
  try{ADM=await API.get('/api/admin?action=overview')}catch(e){$app.innerHTML=`<div class="notice">${esc(e.message)}</div>`;return}
  const tabs=[['uso','Uso'],['alumnas','Alumnas'],['padres','Padres'],['temas','Temas'],['examenes','Exámenes'],['importar','Importar']];
  $app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="xbtn" id="back">‹</button><h2 style="font-size:28px;flex:1">Administración</h2></div>
  <div class="tabs">${tabs.map(([k,n])=>`<button class="${k===tab?'on':''}" data-at="${k}">${n}</button>`).join('')}</div><div id="ab" style="color:var(--ink)"></div>`;
  document.getElementById('back').onclick=pickStudent;
  $app.querySelectorAll('[data-at]').forEach(b=>b.onclick=()=>adminView(b.dataset.at));
  ({uso:admUsage,alumnas:admStudents,padres:admParents,temas:admTemas,examenes:admExams,importar:admImport})[tab](document.getElementById('ab'));
}
const card=(t,h)=>`<div class="section card"><h3>${t}</h3>${h}</div>`;
const inp=(id,ph,type)=>`<input class="tinput" id="${id}" placeholder="${ph}" ${type?`type="${type}"`:''} autocapitalize="off" spellcheck="false" style="margin:4px 0;font-size:16px;padding:10px 12px">`;
async function run(fn,okMsg,tab){try{const r=await fn();await adminView(tab);if(r&&r.generated)showCode(r.who,r.generated);else toast(okMsg)}catch(e){toast(e.message)}}
function showCode(who,code){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card" style="text-align:center;color:var(--ink)"><h3 style="font-size:22px">Contraseña de ${esc(who)}</h3><div style="font-family:'Baloo 2';font-size:44px;font-weight:800;letter-spacing:6px;margin:10px 0">${esc(code)}</div><p class="muted" style="font-weight:700">Apúntala ahora: no se vuelve a mostrar. Si se pierde, se cambia desde «Contraseña».</p><button class="btn green" style="width:100%" id="ok">Apuntada</button></div>`;document.body.appendChild(m);m.querySelector('#ok').onclick=()=>m.remove()}
function admStudents(el){const S_=ADM.students;
  el.innerHTML=card('Alumnas',S_.length?`<table class="ptable"><tr><th>Nombre</th><th>Usuario</th><th>XP</th><th>Temas</th><th>Exámenes</th><th>Última actividad</th><th></th></tr>${S_.map(s=>`<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.username||'—')}</td><td>${s.xp||0}</td><td>${s.temas}</td><td>${s.examenes}</td><td>${s.last?rel(+s.last):'—'}</td>
    <td><button ${admBtn} data-go="${s.id}">Entrar</button> <button ${admBtn} data-pw="${esc(s.username||'')}">Contraseña</button> ${s.haspin?`<button ${admBtn} data-np="${s.id}">Quitar PIN</button>`:'<span class="muted" style="font-size:12px">sin PIN</span>'}</td></tr>`).join('')}</table>`:'<p class="muted">Aún no hay alumnas.</p>')+
  card('Nueva alumna',`${inp('nn','Nombre (lo que verá en la app, p. ej. Lucía)')}${inp('nu','Usuario para entrar (sin espacios)')}${inp('np','Contraseña (déjala vacía y la app pone 4 cifras)','password')}
    <label style="font-weight:700;display:block;margin:6px 0"><input type="checkbox" id="na" checked> Asignarle todos los temas de la biblioteca</label><button class="btn sm" id="nc">Crear alumna</button>`);
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>bootStudent(+b.dataset.go));
  el.querySelectorAll('[data-np]').forEach(b=>b.onclick=()=>{if(confirmBox('¿Quitar el PIN de la zona de adultos? La familia creará uno nuevo la próxima vez que entre.'))run(()=>API.admin('resetPin',{studentId:+b.dataset.np}),'PIN quitado','alumnas')});
  el.querySelectorAll('[data-pw]').forEach(b=>b.onclick=()=>{const p=prompt('Nueva contraseña para '+b.dataset.pw+'. Déjala vacía y la app pone una de 4 cifras:');if(p!==null)run(async()=>Object.assign(await API.admin('setPassword',{username:b.dataset.pw,password:p}),{who:b.dataset.pw}),'Contraseña cambiada','alumnas')});
  el.querySelector('#nc').onclick=()=>run(async()=>{const u=el.querySelector('#nu').value;const r=await API.admin('createStudent',{name:el.querySelector('#nn').value,username:u,password:el.querySelector('#np').value,allTemas:el.querySelector('#na').checked});return Object.assign(r,{who:u})},'Alumna creada','alumnas')}
function admParents(el){const P=ADM.parents,S_=ADM.students;const chk=(cls,sel)=>S_.map(s=>`<label style="font-weight:700;margin-right:12px"><input type="checkbox" class="${cls}" value="${s.id}" ${sel.includes(s.id)?'checked':''}> ${esc(s.name)}</label>`).join('');
  el.innerHTML=card('Padres y madres',`<p class="muted" style="font-size:13px;margin:0 0 8px">Cada adulto solo ve la zona de adultos de las alumnas que tenga marcadas.</p>`+(P.length?P.map(p=>`<div class="exprow" data-p="${p.id}"><b>${esc(p.name||p.username)}</b> <span class="muted">(${esc(p.username)})</span><div style="margin:6px 0">${chk('pl',p.students)}</div><button ${admBtn} data-save>Guardar</button> <button ${admBtn} data-pw="${esc(p.username)}">Contraseña</button> <button ${admBtn} data-del="${esc(p.username)}">Borrar</button></div>`).join(''):'<p class="muted">Aún no hay cuentas de padres.</p>'))+
  card('Nueva cuenta de padre o madre',`${inp('pn','Nombre')}${inp('pu','Usuario (sin espacios)')}${inp('pp','Contraseña (déjala vacía y la app pone 6 cifras)','password')}<div style="margin:6px 0">${chk('pnew',[])}</div><button class="btn sm" id="pc">Crear cuenta</button>`);
  el.querySelectorAll('[data-save]').forEach(b=>{const row=b.closest('[data-p]');b.onclick=()=>run(()=>API.admin('linkParent',{parentId:+row.dataset.p,students:[...row.querySelectorAll('.pl:checked')].map(x=>+x.value)}),'Guardado','padres')});
  el.querySelectorAll('[data-pw]').forEach(b=>b.onclick=()=>{const p=prompt('Nueva contraseña para '+b.dataset.pw+'. Déjala vacía y la app pone una de 6 cifras:');if(p!==null)run(async()=>Object.assign(await API.admin('setPassword',{username:b.dataset.pw,password:p}),{who:b.dataset.pw}),'Contraseña cambiada','padres')});
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirmBox('¿Borrar la cuenta '+b.dataset.del+'?'))run(()=>API.admin('deleteUser',{username:b.dataset.del}),'Cuenta borrada','padres')});
  el.querySelector('#pc').onclick=()=>run(async()=>{const u=el.querySelector('#pu').value;const r=await API.admin('createParent',{name:el.querySelector('#pn').value,username:u,password:el.querySelector('#pp').value,students:[...el.querySelectorAll('.pnew:checked')].map(x=>+x.value)});return Object.assign(r,{who:u})},'Cuenta creada','padres')}
function confirmBox(m){return window.confirm(m)}
function admTemas(el){const T=ADM.temas,S_=ADM.students,A=ADM.assign;const has=(sid,tid)=>A.some(a=>a.student_id===sid&&a.tema_id===tid);
  const groups={};T.forEach(t=>{(groups[t.asignatura]=groups[t.asignatura]||[]).push(t)});
  el.innerHTML=card('Biblioteca de temas',`<p class="muted" style="font-size:13px;margin:0 0 8px">Los temas son comunes. Marca a qué alumna se le asigna cada uno. Matemáticas y Lengua vienen siempre de serie.</p>`+
    (T.length?`<div style="overflow-x:auto"><table class="ptable"><tr><th>Tema</th><th>Preg.</th>${S_.map(s=>`<th>${esc(s.name)}</th>`).join('')}<th></th></tr>${Object.entries(groups).map(([g,ts])=>`<tr class="grp"><td colspan="${S_.length+3}">${esc(g)}</td></tr>`+ts.map(t=>`<tr><td>${esc(t.titulo)}</td><td>${t.n}</td>${S_.map(s=>`<td><input type="checkbox" class="as" data-s="${s.id}" value="${esc(t.id)}" ${has(s.id,t.id)?'checked':''}></td>`).join('')}<td><button ${admBtn} data-del="${esc(t.id)}">Borrar</button></td></tr>`).join('')).join('')}</table></div>
    <button class="btn sm" id="sa" style="margin-top:10px">Guardar asignaciones</button>`:'<p class="muted">La biblioteca está vacía. Ve a «Importar» y pulsa «Cargar contenido inicial».</p>'));
  const sa=el.querySelector('#sa');if(sa)sa.onclick=()=>run(async()=>{for(const s of S_)await API.admin('setAssign',{studentId:s.id,temas:[...el.querySelectorAll(`.as[data-s="${s.id}"]:checked`)].map(x=>x.value)})},'Asignaciones guardadas','temas');
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirmBox('¿Borrar el tema de la biblioteca? Se quita a todas las alumnas.'))run(()=>API.admin('deleteTema',{id:b.dataset.del}),'Tema borrado','temas')});el.insertAdjacentHTML('afterbegin',photoCard());bindPhoto(el)}
async function admExams(el,sid){const S_=ADM.students;if(!S_.length){el.innerHTML=card('Exámenes','<p class="muted">Crea primero una alumna.</p>');return}
  sid=sid||'all';let ex=[];try{ex=(await API.admin('getExams',{studentId:sid})).exams}catch(e){}
  ex.sort((a,b)=>(a.fecha||'9999')<(b.fecha||'9999')?-1:1);
  let tpl=[];try{tpl=(await (await fetch('/seed.json')).json()).examenes||[]}catch(e){}
  el.innerHTML=card('Exámenes',`<p class="muted" style="font-size:13px;margin:0 0 8px">Con «Todas las alumnas», lo que cambies se aplica a todas. Si alguna necesita otra fecha, elígela a ella.</p><select id="es" class="tinput" style="font-size:16px;padding:8px"><option value="all" ${sid==='all'?'selected':''}>Todas las alumnas</option>${S_.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
    ${ex.length?ex.map(e=>`<div class="exprow" data-e="${esc(e.id)}"><b>${esc(e.asignatura)}</b> · ${esc(e.titulo)}<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:6px;font-weight:700"><label>Fecha <input type="date" class="ef" value="${e.fecha||''}"></label><button ${admBtn} data-sv>Guardar fecha</button><button ${admBtn} data-dl>Quitar</button></div></div>`).join(''):'<p class="muted">No hay exámenes.</p>'}`)+
    card('Añadir exámenes de la plantilla',tpl.length?tpl.map(t=>`<label style="display:block;font-weight:700;margin:4px 0"><input type="checkbox" class="tp" value="${esc(t.id)}" ${sid!=='all'&&ex.some(e=>e.id===t.id)?'disabled':''}> ${esc(t.asignatura)} · ${esc(t.titulo)}${sid==='all'&&ex.some(e=>e.id===t.id)?' <span class="muted">(ya lo tiene alguna)</span>':''}</label>`).join('')+`<button class="btn sm" id="ta" style="margin-top:8px">Añadir los marcados</button>`:'<p class="muted">No hay plantilla.</p>');
  el.querySelector('#es').onchange=e=>admExams(el,e.target.value==='all'?'all':+e.target.value);
  el.querySelectorAll('[data-sv]').forEach(b=>{const row=b.closest('[data-e]');b.onclick=async()=>{const e=Object.assign({},ex.find(x=>x.id===row.dataset.e));const f=row.querySelector('.ef').value;if(f)e.fecha=f;else delete e.fecha;try{await API.admin('setExams',{studentId:sid,exams:[e],clearFecha:!f});toast('Fecha guardada')}catch(err){toast(err.message)}}});
  el.querySelectorAll('[data-dl]').forEach(b=>{const row=b.closest('[data-e]');b.onclick=async()=>{if(!confirmBox('¿Quitar este examen?'))return;try{await API.admin('deleteExam',{studentId:sid,id:row.dataset.e});admExams(el,sid)}catch(err){toast(err.message)}}});
  const ta=el.querySelector('#ta');if(ta)ta.onclick=async()=>{const sel=[...el.querySelectorAll('.tp:checked')].map(x=>x.value);const add=tpl.filter(t=>sel.includes(t.id));if(!add.length)return;try{await API.admin('setExams',{studentId:sid,exams:add});toast('Exámenes añadidos');admExams(el,sid)}catch(err){toast(err.message)}}}
function admImport(el){const S_=ADM.students;const opts=S_.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
  el.innerHTML=card('Contenido inicial',`<p class="muted" style="font-size:13px">Carga en la biblioteca todos los temas que ya teníamos (Inglés, Science, Ciencias Sociales y Religión). Si ya existen, se actualizan.</p><button class="btn sm" id="ci">Cargar contenido inicial</button>`)+
  card('Importar temas nuevos',`<p class="muted" style="font-size:13px">Pega aquí (o sube) el archivo de temas que te prepare Claude.</p><input type="file" id="tf" accept=".json,application/json"><textarea id="tt" class="tinput" rows="5" style="font-size:14px" placeholder='[{"id":"...","titulo":"...","preguntas":[...]}]' style="margin-top:6px"></textarea>
    <div style="margin:6px 0;font-weight:700">Asignar a: ${S_.map(s=>`<label style="margin-right:10px"><input type="checkbox" class="ia" value="${s.id}" checked> ${esc(s.name)}</label>`).join('')}</div><button class="btn sm" id="ti">Importar temas</button>`)+
  card('Importar progreso',`<p class="muted" style="font-size:13px">Para pasar el progreso de la app antigua (archivo de migración) a una alumna.</p><select id="ps" class="tinput" style="font-size:16px;padding:8px">${opts}</select><input type="file" id="pf" accept=".json,application/json" style="margin-top:6px"><button class="btn sm" id="pi" style="margin-top:8px">Importar progreso</button>`);
  el.querySelector('#ci').onclick=()=>run(async()=>{const s=await (await fetch('/seed.json')).json();await API.admin('importTemas',{temas:s.temas,assignTo:S_.map(x=>x.id)})},'Contenido cargado','temas');
  el.querySelector('#tf').onchange=async e=>{const f=e.target.files[0];if(f)el.querySelector('#tt').value=await f.text()};
  el.querySelector('#ti').onclick=()=>run(async()=>{let d;try{d=JSON.parse(el.querySelector('#tt').value)}catch(e){throw new Error('El texto no es un JSON válido')}const r=await API.admin('importTemas',{temas:Array.isArray(d)?d:(d.temas||[d]),assignTo:[...el.querySelectorAll('.ia:checked')].map(x=>+x.value)});toast(r.n+' temas importados')},'Hecho','temas');
  el.querySelector('#pi').onclick=()=>run(async()=>{const f=el.querySelector('#pf').files[0];if(!f)throw new Error('Elige el archivo');const d=JSON.parse(await f.text());await API.admin('importProgress',{studentId:+el.querySelector('#ps').value,data:d})},'Progreso importado','alumnas')}

function admUsage(el){const U=ADM.usage||[],S_=ADM.students,P=ADM.parents,ia=ADM.ia||{hoy:0,mes:0};
  const when=t=>t?rel(new Date(t).getTime()):'nunca';const nm=id=>(S_.find(s=>s.id===id)||{}).name||'';
  el.innerHTML=card('Alumnas',`<div style="overflow-x:auto"><table class="ptable"><tr><th>Alumna</th><th>Última entrada</th><th>Entradas</th><th>Días activa (30 d)</th><th>7 días</th><th>Total</th><th>IA (30 d)</th></tr>${U.map(u=>`<tr><td><b>${esc(nm(u.student_id))}</b></td><td>${when(u.last_login)}</td><td>${u.logins||0}</td><td>${u.dias30}</td><td>${u.ses7} misiones · ${u.preg7} preg. · ${u.min7} min</td><td>${u.sestot} misiones · ${u.pregtot} preg. · ${u.mintot} min</td><td>${u.ia30}</td></tr>`).join('')}</table></div>
    <p class="muted" style="font-size:12px;margin:8px 0 0">«Entradas» cuenta las veces que inició sesión con su usuario. Si entra a través de la cuenta de su padre o madre, cuenta en la de ellos.</p>`)+
  card('Padres y madres',P.length?`<div style="overflow-x:auto"><table class="ptable"><tr><th>Cuenta</th><th>Hijas</th><th>Última entrada</th><th>Entradas</th><th>IA (30 d)</th></tr>${P.map(p=>`<tr><td><b>${esc(p.name||p.username)}</b></td><td>${p.students.map(nm).map(esc).join(', ')||'—'}</td><td>${when(p.last_login)}</td><td>${p.logins||0}</td><td>${p.ia30}</td></tr>`).join('')}</table></div>`:'<p class="muted">Aún no hay cuentas de padres.</p>')+
  card('Uso de la IA',`<div class="pgrid"><div class="kpi"><span>Hoy</span><b>${ia.hoy}</b><span>llamadas</span></div><div class="kpi"><span>Últimos 30 días</span><b>${ia.mes}</b><span>llamadas</span></div></div>`)}

let NEWS=null;
function newsCard(){if(!NEWS)return '';const items=NEWS.t.map(t=>`📚 Tema nuevo de <b>${esc(t.asignatura||'')}</b>: ${esc(t.titulo)}`).concat(NEWS.e.map(e=>`📝 Examen nuevo: <b>${esc(e.asignatura)}</b> · ${esc(e.titulo)}`));
  return `<div class="exhome" style="border-color:#ffc23d;background:#ffc23d22"><div style="font-size:34px">🎉</div><div style="flex:1"><div style="font-family:'Baloo 2';font-weight:800;font-size:19px">¡Novedades!</div><div style="font-weight:700;font-size:14px;line-height:1.5">${items.join('<br>')}</div></div><button class="btn sm" id="newsok">¡Vale!</button></div>`}
function bindNews(){const b=document.getElementById('newsok');if(b)b.onclick=()=>{S.seen={t:NEWS.tIds,e:NEWS.eIds};NEWS=null;Store.saveState(S);home()}}

// Consejo para la niña en la pantalla de inicio: sale de sus datos, sin IA
let TIP=null;
function tipCard(){TIP=null;const nm=S.name?esc(S.name)+', ':'';const sk=id=>SKM[id]&&SKM[id].name?esc(SKM[id].name):id;
  const weakOf=ids=>ids.map(id=>[id,st(id)]).filter(([id,s])=>SKM[id]&&s.n>=3&&mastery(s)<0.75).sort((a,b)=>mastery(a[1])-mastery(b[1]));
  let txt='',id=null;const ex=pendingExams()[0];
  if(ex){const ids=examSkills(ex).filter(i=>SKM[i]);const w=weakOf(ids);const nuevo=ids.filter(i=>!st(i).n);const r=readiness(ex);
    if(w.length){id=w[0][0];txt=`${nm}para el examen de <b>${esc(ex.asignatura)}</b> repasa <b>${sk(id)}</b>: es lo que más te está costando.`}
    else if(nuevo.length){id=nuevo[0];txt=`${nm}para el examen de <b>${esc(ex.asignatura)}</b> todavía no has practicado <b>${sk(id)}</b>. ¡Pruébalo!`}
    else if(r!==null&&r>=0.75)txt=`${nm}el examen de <b>${esc(ex.asignatura)}</b> lo llevas muy bien. Un repaso rápido y a por él.`}
  if(!txt){const w=weakOf(ALL.map(s=>s.id)).filter(([i,s])=>mastery(s)<0.6);if(w.length){id=w[0][0];txt=`${nm}hoy te vendría bien repasar <b>${sk(id)}</b>, que últimamente fallas un poco.`}}
  if(!txt)return '';TIP=id;
  return `<div class="exhome" style="border-color:#7c5cff;background:#7c5cff18"><div style="font-size:34px">💡</div><div style="flex:1;font-weight:700;font-size:15px;line-height:1.45">${txt}</div>${id?'<button class="btn sm green" id="tipgo">Repasar</button>':''}</div>`}
function bindTip(){const b=document.getElementById('tipgo');if(b&&TIP){const id=TIP;b.onclick=()=>startQuiz(Array(6).fill(id),'concepto:'+id)}}
// Informe con IA: se genera solo al entrar en la zona de adultos si hay respuestas nuevas desde el último (solo el global, para gastar poco)
const AUTO_TRIED=new Set();
function autoReport(scope){if(scope!=='all'||!AI.fn||AUTO_TRIED.has(scope))return;const items=PITEMS.filter(i=>inScope(i,scope));const r=S.aiBy[scope];
  if(!items.length||(r&&r.data&&r.n>=items.length))return;AUTO_TRIED.add(scope);const b=document.getElementById('aib');if(b)runAI(b,scope)}

// Descargar la app con todo su contenido para usarla sin internet
async function downloadOffline(){if(window.OFFLINE)return;toast('Preparando la versión sin internet…');
  try{await Store.q;const [h,g,a]=await Promise.all(['/','/gen.js','/app.js'].map(u=>fetch(u,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('sin conexión');return r.text()})));
    const all=await Store.loadAll();const ses=((await Store.listSessions())||[]).slice(-150);
    const seed={sid:API.sid,name:S.name,state:JSON.parse(JSON.stringify(S)),temas:all.temas||[],exams:EXAMS,sessions:ses,at:Date.now()};
    const safe=t=>t.replace(/<\/script/gi,'<\\/script');
    const html=h.replace('<link rel="manifest" href="/manifest.json">','')
      .replace('<script src="/gen.js"></script>',()=>'<script>window.OFFLINE=true;window.OFFLINE_SEED='+safe(JSON.stringify(seed))+';</script>\n<script>'+safe(g)+'</script>')
      .replace('<script src="/app.js"></script>',()=>'<script>'+safe(a)+'</script>');
    if(!html.includes('window.OFFLINE=true'))throw new Error('no se pudo montar el archivo');
    const nm=(S.name||'alumna').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'');
    const b=new Blob([html],{type:'text/html'});const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='galaxia-'+nm+'-sin-internet.html';document.body.appendChild(l);l.click();l.remove();
    toast('Descargado. Ábrelo en el navegador cuando no haya internet.')}catch(e){toast('No se pudo descargar: '+e.message)}}

/* ---------- usar sin internet en el propio navegador (sin archivos) ---------- */
const SNAPK=sid=>'galaxia-snap-'+sid;
function lastSnap(){try{const id=localStorage.getItem('galaxia-snap-last');return id?JSON.parse(localStorage.getItem(SNAPK(id))||'null'):null}catch(e){return null}}
function bootOffline(sn){API.me={user:{role:'student',username:'sin-internet',name:sn.name},students:[{id:sn.sid,name:sn.name}],ai:false};return bootStudent(sn.sid)}
function regSW(){try{if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})}catch(e){}}
async function snapshot(){const all=await Store.loadAll();const ses=((await Store.listSessions())||[]).slice(-150);const st=JSON.parse(JSON.stringify(S));delete st.offBase;
  const seed={sid:API.sid,name:S.name,state:st,temas:all.temas||[],exams:EXAMS,sessions:ses,at:Date.now()};
  localStorage.setItem(SNAPK(API.sid),JSON.stringify(seed));localStorage.setItem('galaxia-snap-last',String(API.sid));return seed}
async function prepareOffline(){if(window.OFFLINE)return;toast('Preparando…');
  try{await Store.q;regSW();if(window.caches){const c=await caches.open('galaxia-v2');await c.addAll(['/','/gen.js','/app.js','/xmas.js','/manifest.json'])}
    await snapshot();toast('¡Lista! Ya puedes abrir la app sin internet en este dispositivo.')}catch(e){toast('No se pudo preparar: '+(e.message||e))}}
// al volver a tener internet: pasa solo lo que se hizo sin conexión
async function syncOffline(sid){const K='galaxia-off-'+sid;let ses=null,st=null;try{ses=JSON.parse(localStorage.getItem(K+'-ses')||'null');st=JSON.parse(localStorage.getItem(K+'-state')||'null')}catch(e){}
  if(st&&ses&&ses.length){try{const n=await importTrip('GALAXIA1:'+JSON.stringify({kind:'galaxia-viaje',v:1,base:st.offBase||{},state:st,sessions:ses,at:Date.now()}));toast(`Progreso sin internet guardado: ${n} ${n===1?'sesión':'sesiones'}`)}catch(e){return}}
  if(st||ses)['-ses','-state','-exams'].forEach(k=>localStorage.removeItem(K+k));
  try{if(localStorage.getItem(SNAPK(sid)))setTimeout(()=>snapshot().catch(()=>{}),1500)}catch(e){}}

// Aviso para dejar la app preparada sin internet en este dispositivo
function offlinePrompt(){if(window.OFFLINE||!API.me||API.me.user.role==='admin')return;
  let has=false,skip=false;try{has=!!localStorage.getItem(SNAPK(API.sid));skip=localStorage.getItem('galaxia-snap-skip-'+API.sid)===today()}catch(e){return}
  if(has||skip||document.querySelector('.modal'))return;
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="text-align:center;color:var(--ink);max-width:420px"><div style="font-size:46px">✈️</div><h3 style="font-size:22px;margin:6px 0">Prepara la app para usarla sin internet</h3>
  <p class="muted" style="font-weight:700;line-height:1.45">Pulsa el botón y en este ${/iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent)?'dispositivo':'móvil'} podrás repasar aunque no haya conexión (en el coche, de viaje…). Cuando vuelva internet, lo que hayas hecho se guarda solo.</p>
  <button class="btn green" style="width:100%" id="offok">Preparar sin internet</button><button class="link" style="margin-top:12px;color:#6b6590;text-decoration:underline" id="offno">Ahora no</button></div>`;
  document.body.appendChild(m);
  m.querySelector('#offok').onclick=async()=>{const b=m.querySelector('#offok');b.disabled=true;b.textContent='Preparando…';await prepareOffline();m.remove()};
  m.querySelector('#offno').onclick=()=>{try{localStorage.setItem('galaxia-snap-skip-'+API.sid,today())}catch(e){}m.remove()}}

// Datos para el informe con IA, recortados para que quepan siempre (con muchas sesiones se pasaban del límite)
function aiPayload(items,scope){const d=aiPayloadFull(items,scope);const cut=v=>typeof v==='string'&&v.length>140?v.slice(0,137)+'…':v;
  const trim=a=>(a||[]).map(o=>{const r={};for(const k in o)r[k]=cut(o[k]);return r});
  d.fallos_recientes=trim(d.fallos_recientes).slice(0,40);d.aciertos_recientes=trim(d.aciertos_recientes).slice(0,12);
  if(Array.isArray(d.conceptos_sin_empezar)&&d.conceptos_sin_empezar.length>25)d.conceptos_sin_empezar=d.conceptos_sin_empezar.slice(0,25).concat(['…']);
  while(JSON.stringify(d).length>20000&&d.fallos_recientes.length>10)d.fallos_recientes=d.fallos_recientes.slice(0,d.fallos_recientes.length-5);
  if(JSON.stringify(d).length>20000)d.aciertos_recientes=[];
  return d}

/* ---------- ¿Cómo voy? Indicadores por asignatura y repaso de lo que falla ---------- */
const isDom=x=>x.n>=8&&mastery(x)>=0.9;
function weakSkills(sid){return ALL.filter(k=>(!sid||k.subject===sid)).map(k=>[k.id,st(k.id)]).filter(([,x])=>x.n>=2&&mastery(x)<0.75).sort((a,b)=>mastery(a[1])-mastery(b[1])).map(([id])=>id)}
function weakQuiz(sid){const w=weakSkills(sid==='all'?null:sid).slice(0,4);if(!w.length)return buildMission(S.perMission,sid==='all'?null:sid);
  const n=Math.max(6,S.perMission||8),out=[];for(let i=0;i<n;i++)out.push(w[i%w.length]);return out}
function subjStatus(sid){const ks=ALL.filter(k=>k.subject===sid);const pr=ks.filter(k=>st(k.id).n>=2);
  if(!pr.length)return {k:'none',txt:'Sin empezar',col:'#9b97b8',bg:'#f1eff8',ico:'⚪',pct:0,weak:0,dom:0,total:ks.length};
  const avg=pr.reduce((a,k)=>a+mastery(st(k.id)),0)/pr.length;const weak=weakSkills(sid).length;const dom=ks.filter(k=>isDom(st(k.id))).length;
  const r=avg>=0.8&&!weak?{k:'ok',txt:'¡Vas genial!',col:'#16935f',bg:'#e3f8ef',ico:'🟢'}:avg>=0.6?{k:'mid',txt:'Repasa un poco',col:'#b07800',bg:'#fff4d6',ico:'🟡'}:{k:'bad',txt:'Hay que repasar',col:'#c43b3b',bg:'#fde8e8',ico:'🔴'};
  return Object.assign(r,{pct:Math.round(avg*100),weak,dom,total:ks.length})}
function progressCard(){const subs=SUBJECTS.filter(s=>ALL.some(k=>k.subject===s.id));if(!subs.length)return '';
  const allWeak=weakSkills(null).length;
  return `<div class="card" style="margin-top:14px;padding:18px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><div style="font-family:'Baloo 2';font-size:22px;font-weight:800;flex:1">¿Cómo voy?</div>
    ${allWeak?`<button class="btn sm" id="pgall" style="background:#ff7a59;box-shadow:0 4px 0 #d9573a">Repasar mis fallos</button>`:''}</div>
    ${subs.map(sb=>{const x=subjStatus(sb.id);return `<div style="display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:16px;background:${x.bg};margin-top:8px">
      <div style="flex:1;min-width:0"><div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font-size:15px">${esc(sb.name)}</b><span style="font-size:13px;font-weight:800;color:${x.col}">${x.ico} ${x.txt}</span>${x.dom?`<span style="font-size:12px;font-weight:800;color:#8a6400">⭐ ${x.dom} dominado${x.dom>1?'s':''}</span>`:''}</div>
      <div style="height:8px;border-radius:6px;background:#0001;margin-top:6px;overflow:hidden"><div style="height:100%;width:${x.pct}%;background:${x.col};border-radius:6px"></div></div></div>
      ${x.k==='none'?`<button class="btn sm ghost" style="background:#fff;color:#5b3fd6;box-shadow:0 3px 0 #d8cfff" data-pgs="${sb.id}">Empezar</button>`:x.weak?`<button class="btn sm" style="background:${x.col};box-shadow:0 3px 0 #0003" data-pgw="${sb.id}">Repasar ${x.weak}</button>`:`<button class="btn sm ghost" style="background:#fff;color:#16935f;box-shadow:0 3px 0 #bfe9d6" data-pgs="${sb.id}">Practicar</button>`}
    </div>`}).join('')}</div>`}
function bindProgress(){try{xmasHome()}catch(e){console.error(e)}const a=document.getElementById('pgall');if(a)a.onclick=()=>startQuiz(weakQuiz('all'),'repaso:all');
  document.querySelectorAll('[data-pgw]').forEach(b=>b.onclick=()=>startQuiz(weakQuiz(b.dataset.pgw),'repaso:'+b.dataset.pgw));
  document.querySelectorAll('[data-pgs]').forEach(b=>b.onclick=()=>startQuiz(buildMission(S.perMission,b.dataset.pgs),'asig:'+b.dataset.pgs))}

/* ---------- Celebración al dominar un concepto ---------- */
let MASTERED_NEW=[];
function initMastered(){if(!Array.isArray(S.mastered)){S.mastered=ALL.filter(k=>isDom(st(k.id))).map(k=>k.id);Store.saveState(S)}}
function checkMastered(id,x){if(!Array.isArray(S.mastered))S.mastered=[];if(isDom(x)&&!S.mastered.includes(id)){S.mastered.push(id);MASTERED_NEW.push(id)}}
function showMastery(){if(!MASTERED_NEW.length)return;const ids=MASTERED_NEW.splice(0);const bonus=25*ids.length;S.gems+=bonus;Store.saveState(S);
  const names=ids.map(id=>SKM[id]?SKM[id].name:id);const sb=ids.map(id=>SKM[id]&&subj(SKM[id].subject)).filter(Boolean)[0];
  const m=document.createElement('div');m.className='modal';m.style.zIndex=60;
  m.innerHTML=`<canvas id="cft" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
  <div class="card" style="text-align:center;max-width:420px;position:relative;animation:pop .5s cubic-bezier(.2,1.6,.4,1)">
    <div style="font-size:72px;line-height:1;animation:wob 1.2s ease-in-out infinite">🏆</div>
    <h3 style="font-family:'Baloo 2';font-size:28px;margin:8px 0 2px">¡Lo dominas${S.name?', '+esc(S.name):''}!</h3>
    <p class="muted" style="font-weight:700;margin:0 0 10px">${ids.length>1?'Has dominado estos conceptos':'Has dominado este concepto'}${sb?' de '+esc(sb.name):''}:</p>
    ${names.map(n=>`<div style="background:#fff4d6;border-radius:14px;padding:10px 12px;margin:6px 0;font-weight:800;font-size:17px">⭐ ${esc(n)}</div>`).join('')}
    <div style="margin:12px 0;font-weight:800;color:#5b3fd6">+${bonus} 💎 de premio</div>
    <button class="btn green" style="width:100%" id="cftok">¡A por más!</button></div>
  <style>@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}@keyframes wob{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.08)}}</style>`;
  document.body.appendChild(m);beep('win');setTimeout(()=>beep('win'),450);
  const cv=m.querySelector('#cft'),cx=cv.getContext('2d');let W,H;const fit=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight};fit();
  const C=['#ff4d6d','#ffd23f','#3ddc97','#4cc9f0','#9b5de5','#ff8c42'];
  const P=Array.from({length:160},()=>({x:W/2+(Math.random()-0.5)*80,y:H*0.35,vx:(Math.random()-0.5)*14,vy:-Math.random()*14-4,r:Math.random()*6+4,c:C[Math.random()*C.length|0],a:Math.random()*6,va:(Math.random()-0.5)*0.4}));
  let t=0,run=true;(function f(){if(!run)return;cx.clearRect(0,0,W,H);for(const p of P){p.vy+=0.32;p.vx*=0.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillStyle=p.c;cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);cx.restore()}
    if(++t===70)P.forEach(p=>{p.x=Math.random()*W;p.y=-20-Math.random()*200;p.vx=(Math.random()-0.5)*3;p.vy=Math.random()*2})
    if(t<260)requestAnimationFrame(f);else cx.clearRect(0,0,W,H)})();
  m.querySelector('#cftok').onclick=()=>{run=false;m.remove();const g=document.querySelector('.stats3');if(g&&!document.querySelector('.card.result .mastrow'))g.insertAdjacentHTML('afterend',`<div class="reward mastrow">🏆 ¡Concepto dominado! <span class="gemtag" style="margin-left:auto">💎${bonus}</span></div>`)}}
/* ===================== cromos: mini bebés de temporada ===================== */
const SEASONS=[
  {id:'nav',name:'Navidad',ico:'🎄',bg:'#e6f2ff',from:[12,1],to:[1,6]},
  {id:'inv',name:'Invierno',ico:'❄️',bg:'#e9f0ff',from:[1,7],to:[3,20]},
  {id:'pri',name:'Primavera',ico:'🌸',bg:'#ffeef6',from:[3,21],to:[6,20]},
  {id:'ver',name:'Verano',ico:'☀️',bg:'#fff4d1',from:[6,21],to:[9,22]},
  {id:'oto',name:'Otoño',ico:'🍂',bg:'#fdeedd',from:[9,23],to:[10,25]},
  {id:'hal',name:'Halloween',ico:'🎃',bg:'#efe6ff',from:[10,26],to:[11,30]}];
function curSeason(d=new Date()){const v=(d.getMonth()+1)*100+d.getDate();
  for(const s of SEASONS){const a=s.from[0]*100+s.from[1],b=s.to[0]*100+s.to[1];if(a<=b?(v>=a&&v<=b):(v>=a||v<=b))return s}return SEASONS[0]}
const sKey=(seas,i)=>'b'+String(i).padStart(2,'0')+'-'+seas;
const parseStk=k=>{const m=/^b(\d\d)-(\w+)$/.exec(k||'');return m?{i:+m[1],s:m[2]}:null};
const BABY_NAMES=['Lolo','Nina','Pupi','Tito','Mimi','Bubu','Lía','Coco','Pom','Teo','Lula','Dani','Kiki','Tuti','Nené','Bimba','Fito','Gugu','Momo','Chiqui','Bebo','Luna','Tato','Peque','Nuni','Toto','Mia','Gus','Lili','Rulo','Pili','Nico','Bea','Polo','Tina','Lalo','Susi','Quique','Maia','Bruno','Noni','Pipo','Cuqui','Leo','Lupe','Edu','Ona','Fofó','Chispi','Rita','Uri','Zoe','Tomi','Pía','Nacho','Vera','Paco','Mila','Rubi','Iker'];
const PER_SEASON=60,RARE_N=8;
const isRareStk=k=>{const p=parseStk(k);return !!p&&p.i>=PER_SEASON-RARE_N};
STICKERS=SEASONS.flatMap(s=>Array.from({length:PER_SEASON},(_,i)=>sKey(s.id,i)));
function stickerName(k){const p=parseStk(k);if(!p)return 'Cromo';return BABY_NAMES[p.i%BABY_NAMES.length]+(isRareStk(k)?' dorado':'')}
function seasonStickers(id){return STICKERS.filter(k=>parseStk(k).s===id)}
function pickSticker(){const se=curSeason().id;const all=seasonStickers(se);const miss=all.filter(k=>!S.stickers[k]);
  const missC=miss.filter(k=>!isRareStk(k)),missR=miss.filter(isRareStk);
  if(missR.length&&(Math.random()<0.12||!missC.length))return pick(missR);
  if(missC.length)return pick(missC);
  return null}
// versión 3: sin repetidos; se conserva el número de cromos ganados (sin pasarse) y lo demás en gemas
function migrateStickers(){if(S.stk3)return;const total=Object.values(S.stickers||{}).reduce((a,b)=>a+b,0);const pool=seasonStickers(curSeason().id).filter(k=>!isRareStk(k)).sort(()=>Math.random()-0.5);
  const n=Math.min(total,24);S.stickers={};for(let i=0;i<n;i++)S.stickers[pool[i]]=1;const extra=total-n;if(extra>0)S.gems=(S.gems||0)+extra*5;S.stk3=true;S.stk2=true;Store.saveState(S)}

function baby(k,sz=64){const p=parseStk(k)||{i:0,s:'nav'};const se=p.s,i=p.i,rare=i>=PER_SEASON-RARE_N;
  let h=((i+7)*2654435761^(se.charCodeAt(0)*977+se.charCodeAt(2)*131))>>>0;const r=()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return (h%10000)/10000};const R=a=>a[Math.floor(r()*a.length)];const RI=n=>Math.floor(r()*n);
  const uid=se+i+'_'+sz;
  const skin=R(['#ffe3cc','#fbd3b0','#f0bf96','#d9a07a','#b47a55','#7f5236']),skD=darken(skin,0.86);
  const hairC=R(['#3b2a20','#6b3f1f','#a0612e','#d9a441','#f2d27a','#b5462a','#2a2238','#f7e6b5','#ff9fcd','#8fc9ff']),hairD=darken(hairC,0.8);
  const suit=R(['#ffb3c7','#a8d8ff','#c7f0b8','#ffe08a','#d7c2ff','#ffc9a3','#9ee7e0','#ff9fb0','#b9f3ff','#ffd6f0']),suitD=darken(suit,0.82);
  const hair=RI(8),eyes=RI(5),mouth=RI(5),pat=RI(5),hood=r()<0.18?1+RI(5):0,freck=r()<0.2;
  // capas de temporada (cada una puede salir o no)
  const L={head:RI(6),face:r()<0.45?RI(3):-1,neck:r()<0.55?RI(3):-1,hand:r()<0.8?RI(6):-1,buddy:r()<0.4?RI(3):-1};
  const bgc=(SEASONS.find(s=>s.id===se)||SEASONS[0]).bg;
  let o=`<svg width="${sz}" height="${sz}" viewBox="0 0 100 100"><defs>
   <radialGradient id="bg${uid}" cx=".5" cy=".4"><stop offset="0" stop-color="${rare?'#fffbe0':'#ffffff'}"/><stop offset="1" stop-color="${rare?'#ffd25e':bgc}"/></radialGradient>
   <radialGradient id="hd${uid}" cx=".4" cy=".35"><stop offset="0" stop-color="${darken(skin,1.06)}"/><stop offset="1" stop-color="${skin}"/></radialGradient>
   <linearGradient id="su${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${suit}"/><stop offset="1" stop-color="${suitD}"/></linearGradient></defs>`;
  o+=`<circle cx="50" cy="51" r="48" fill="url(#bg${uid})"/>`;
  const SP={nav:['❄','✦'],inv:['❄','·'],pri:['✿','·'],ver:['✦','·'],oto:['🍂',''],hal:['★','·']}[se]||['✦'];
  for(let j=0;j<6;j++){const x=10+r()*80,y=8+r()*34;o+=`<text x="${x}" y="${y}" font-size="${5+r()*4}" fill="${rare?'#e0a800':'#ffffff'}" opacity=".9">${SP[j%SP.length]}</text>`}
  // capa (Halloween) por detrás
  if(se==='hal'&&L.neck===0)o+=`<path d="M30,66 Q50,60 70,66 L82,98 L18,98 Z" fill="#5b3fd6"/><path d="M30,66 Q50,60 70,66 L76,92 L24,92 Z" fill="#e5484d" opacity=".9"/>`;
  // compañero
  const BUD={nav:[`<circle cx="15" cy="88" r="7" fill="#fff"/><circle cx="15" cy="78" r="5" fill="#fff"/><circle cx="13.5" cy="77" r=".9" fill="#222"/><circle cx="16.5" cy="77" r=".9" fill="#222"/><path d="M15,79 l3,1 l-3,.6 Z" fill="#ff8c1a"/><path d="M10,74 h10 v-1.5 h-2 v-4 h-6 v4 h-2 Z" fill="#2a2238"/>`,
      `<ellipse cx="15" cy="86" rx="7" ry="9" fill="#2a2238"/><ellipse cx="15" cy="88" rx="4.5" ry="6.5" fill="#fff"/><circle cx="13" cy="80" r=".9" fill="#fff"/><circle cx="17" cy="80" r=".9" fill="#fff"/><path d="M14,82 l1,2 l1,-2 Z" fill="#ffb02e"/><path d="M9,76 Q15,68 21,76 Z" fill="#e5484d"/><circle cx="21" cy="76" r="1.6" fill="#fff"/>`,
      `<path d="M15,70 L23,86 L7,86 Z" fill="#2f8f5b"/><path d="M15,76 L25,94 L5,94 Z" fill="#2f8f5b"/><rect x="13" y="94" width="4" height="4" fill="#8a5a2b"/><text x="11.5" y="73" font-size="6" fill="#ffd23f">★</text><circle cx="12" cy="86" r="1.3" fill="#e5484d"/><circle cx="18" cy="90" r="1.3" fill="#4cc9f0"/>`],
    inv:[`<ellipse cx="15" cy="86" rx="7" ry="9" fill="#2a2238"/><ellipse cx="15" cy="88" rx="4.5" ry="6.5" fill="#fff"/><circle cx="13" cy="80" r=".9" fill="#fff"/><circle cx="17" cy="80" r=".9" fill="#fff"/><path d="M14,82 l1,2 l1,-2 Z" fill="#ffb02e"/>`,
      `<circle cx="15" cy="86" r="8" fill="#fff"/><circle cx="10" cy="79" r="3" fill="#fff"/><circle cx="20" cy="79" r="3" fill="#fff"/><circle cx="12.5" cy="85" r="1" fill="#222"/><circle cx="17.5" cy="85" r="1" fill="#222"/><ellipse cx="15" cy="88" rx="2" ry="1.4" fill="#222"/>`,
      `<circle cx="15" cy="88" r="7" fill="#fff"/><circle cx="15" cy="78" r="5" fill="#fff"/><circle cx="13.5" cy="77" r=".9" fill="#222"/><circle cx="16.5" cy="77" r=".9" fill="#222"/><path d="M15,79 l3,1 l-3,.6 Z" fill="#ff8c1a"/><path d="M10,82 h10" stroke="#4f8cff" stroke-width="2"/>`],
    pri:[`<circle cx="15" cy="86" r="7" fill="#ffd23f"/><circle cx="13" cy="84" r=".9" fill="#222"/><circle cx="17" cy="84" r=".9" fill="#222"/><path d="M14,86 l1,2 l1,-2 Z" fill="#ff8c1a"/><path d="M15,79 q-2,-4 0,-5 q2,1 0,5" fill="#ffd23f"/>`,
      `<ellipse cx="15" cy="88" rx="7" ry="6" fill="#fff"/><ellipse cx="12" cy="78" rx="2" ry="6" fill="#fff"/><ellipse cx="18" cy="78" rx="2" ry="6" fill="#fff"/><circle cx="13" cy="87" r=".9" fill="#222"/><circle cx="17" cy="87" r=".9" fill="#222"/><circle cx="15" cy="89" r="1" fill="#ff8fb8"/>`,
      `<ellipse cx="15" cy="86" rx="7" ry="5" fill="#ffd23f"/><path d="M11,82 v8 M15,81 v10 M19,82 v8" stroke="#2a2238" stroke-width="2"/><ellipse cx="11" cy="80" rx="4" ry="2.5" fill="#cfefff" opacity=".9"/><ellipse cx="19" cy="80" rx="4" ry="2.5" fill="#cfefff" opacity=".9"/>`],
    ver:[`<ellipse cx="15" cy="88" rx="8" ry="5" fill="#e5484d"/><circle cx="12" cy="83" r="1.6" fill="#e5484d"/><circle cx="18" cy="83" r="1.6" fill="#e5484d"/><path d="M6,86 l-3,-3 M24,86 l3,-3" stroke="#e5484d" stroke-width="2"/><circle cx="12" cy="83" r=".6" fill="#222"/><circle cx="18" cy="83" r=".6" fill="#222"/>`,
      `<ellipse cx="15" cy="87" rx="9" ry="5.5" fill="#ff9f43"/><path d="M23,87 l5,-4 v8 Z" fill="#ff9f43"/><circle cx="11" cy="86" r="1" fill="#222"/><path d="M13,84 v6 M17,84 v6" stroke="#fff" stroke-width="1.5"/>`,
      `<ellipse cx="15" cy="88" rx="8" ry="6" fill="#ffd23f"/><circle cx="20" cy="81" r="4.5" fill="#ffd23f"/><path d="M24,81 l3,1 l-3,1 Z" fill="#ff8c1a"/><circle cx="21" cy="80" r=".8" fill="#222"/>`],
    oto:[`<ellipse cx="15" cy="88" rx="8" ry="6" fill="#8a5a2b"/><path d="M8,86 l-2,-4 l3,1 l0,-4 l3,2 l1,-4 l2,3 l2,-4 l1,4 l3,-2 l0,4" fill="#5c3a1a"/><circle cx="20" cy="88" r=".9" fill="#222"/><circle cx="23" cy="89" r="1" fill="#222"/>`,
      `<ellipse cx="15" cy="87" rx="7" ry="8" fill="#a0612e"/><circle cx="12" cy="84" r="2.6" fill="#fff"/><circle cx="18" cy="84" r="2.6" fill="#fff"/><circle cx="12" cy="84" r="1.2" fill="#222"/><circle cx="18" cy="84" r="1.2" fill="#222"/><path d="M14,87 l1,2 l1,-2 Z" fill="#ffb02e"/><path d="M9,79 l2,3 M21,79 l-2,3" stroke="#a0612e" stroke-width="2"/>`,
      `<path d="M8,94 Q8,82 15,80 Q22,82 22,94 Z" fill="#fff"/><path d="M6,84 Q15,72 24,84 Z" fill="#e5484d"/><circle cx="11" cy="80" r="1.5" fill="#fff"/><circle cx="18" cy="78" r="1.2" fill="#fff"/>`],
    hal:[`<path d="M7,96 Q7,76 15,76 Q23,76 23,96 l-3,-3 l-2,3 l-3,-3 l-3,3 l-2,-3 Z" fill="#fff"/><circle cx="12.5" cy="84" r="1.3" fill="#222"/><circle cx="17.5" cy="84" r="1.3" fill="#222"/><ellipse cx="15" cy="89" rx="1.5" ry="2" fill="#222"/>`,
      `<path d="M15,86 Q6,78 2,86 Q6,85 8,90 Q11,86 15,90 Q19,86 22,90 Q24,85 28,86 Q24,78 15,86 Z" fill="#3b2a50"/><circle cx="13" cy="85" r=".9" fill="#ffd23f"/><circle cx="17" cy="85" r=".9" fill="#ffd23f"/>`,
      `<ellipse cx="15" cy="89" rx="7" ry="6" fill="#2a2238"/><circle cx="15" cy="81" r="5" fill="#2a2238"/><path d="M11,78 l1,-5 l3,3 M19,78 l-1,-5 l-3,3" fill="#2a2238"/><circle cx="13" cy="81" r="1" fill="#7dff9b"/><circle cx="17" cy="81" r="1" fill="#7dff9b"/>`]};
  // cuerpo con estampado
  o+=`<ellipse cx="50" cy="85" rx="24" ry="15" fill="url(#su${uid})"/>`;
  const PT=['',`${[[40,80],[56,78],[48,90],[62,88],[36,90]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff" opacity=".75"/>`).join('')}`,
    `<path d="M28,80 h44 M27,86 h46 M30,92 h40" stroke="#fff" stroke-width="2.4" opacity=".6"/>`,
    `${[[40,82],[58,80],[50,92]].map(([x,y])=>`<text x="${x-3}" y="${y+2}" font-size="7" fill="#fff" opacity=".85">★</text>`).join('')}`,
    `<path d="M50,92 l-6,-6 a3.5,3.5 0 0 1 6,-4 a3.5,3.5 0 0 1 6,4 Z" fill="#ff5d8f"/>`][pat];o+=PT;
  o+=`<ellipse cx="36" cy="97" rx="7.5" ry="4" fill="${suitD}"/><ellipse cx="64" cy="97" rx="7.5" ry="4" fill="${suitD}"/>`;
  o+=`<ellipse cx="27" cy="80" rx="6" ry="8.5" fill="${suit}" transform="rotate(32 27 80)"/><ellipse cx="73" cy="80" rx="6" ry="8.5" fill="${suit}" transform="rotate(-32 73 80)"/><circle cx="23" cy="86" r="4.2" fill="${skin}"/><circle cx="77" cy="86" r="4.2" fill="${skin}"/>`;
  // cabeza
  o+=`<circle cx="23.5" cy="49" r="6" fill="${skin}"/><circle cx="76.5" cy="49" r="6" fill="${skin}"/><circle cx="23.5" cy="49" r="3" fill="${skD}"/><circle cx="76.5" cy="49" r="3" fill="${skD}"/><circle cx="50" cy="47" r="27" fill="url(#hd${uid})"/>`;
  if(hood){o+=`<path d="M22,52 Q20,18 50,17 Q80,18 78,52 Q76,32 50,30 Q24,32 22,52 Z" fill="${suit}"/>`;
    o+=[``,`<circle cx="29" cy="21" r="8" fill="${suit}"/><circle cx="71" cy="21" r="8" fill="${suit}"/><circle cx="29" cy="21" r="4" fill="${suitD}"/><circle cx="71" cy="21" r="4" fill="${suitD}"/>`,
      `<ellipse cx="38" cy="8" rx="5" ry="13" fill="${suit}"/><ellipse cx="62" cy="8" rx="5" ry="13" fill="${suit}"/><ellipse cx="38" cy="9" rx="2.5" ry="9" fill="#ffd1e0"/><ellipse cx="62" cy="9" rx="2.5" ry="9" fill="#ffd1e0"/>`,
      `<polygon points="26,27 30,8 42,20" fill="${suit}"/><polygon points="74,27 70,8 58,20" fill="${suit}"/><polygon points="29,23 31,13 38,20" fill="#ffd1e0"/><polygon points="71,23 69,13 62,20" fill="#ffd1e0"/>`,
      `${[34,44,56,66].map((x,j)=>`<polygon points="${x-5},${22-(j%3)} ${x},${10-(j%3)*2} ${x+5},${22-(j%3)}" fill="${suitD}"/>`).join('')}`,
      `<polygon points="46,20 50,0 54,20" fill="#ffe08a" stroke="#f2b134" stroke-width="1"/><path d="M47,15 l6,-2 M47.5,9 l5,-2" stroke="#f2b134" stroke-width="1"/><circle cx="31" cy="24" r="5" fill="${suit}"/><circle cx="69" cy="24" r="5" fill="${suit}"/>`][hood]}
  else o+=[`<path d="M50,21 q9,-11 2,-15 q-7,2 -2,9" stroke="${hairC}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    `<path d="M38,24 l2,-13 l5,10 l3,-14 l3,14 l5,-10 l3,13 Z" fill="${hairC}"/>`,
    `<circle cx="20" cy="32" r="8.5" fill="${hairC}"/><circle cx="80" cy="32" r="8.5" fill="${hairC}"/><rect x="16" y="35" width="8" height="3" rx="1.5" fill="#ff5d8f"/><rect x="76" y="35" width="8" height="3" rx="1.5" fill="#ff5d8f"/><path d="M25,40 Q29,20 50,20 Q71,20 75,40 Q61,29 50,31 Q39,29 25,40 Z" fill="${hairC}"/>`,
    `<circle cx="50" cy="15" r="9.5" fill="${hairC}"/><circle cx="47" cy="12" r="2.5" fill="#fff" opacity=".35"/><path d="M27,38 Q33,20 50,21 Q67,20 73,38 Q62,29 50,30 Q38,29 27,38 Z" fill="${hairC}"/>`,
    `<path d="M23,46 Q23,19 50,19 Q77,19 77,46 Q71,35 63,37 Q56,31 50,36 Q44,31 37,37 Q29,35 23,46 Z" fill="${hairC}"/>`,
    `${[28,38,50,62,72].map((x,j)=>`<circle cx="${x}" cy="${26-(j%2)*4-(j===2?2:0)}" r="7.5" fill="${hairC}"/>`).join('')}`,
    `<path d="M22,62 Q16,24 50,18 Q84,24 78,62 Q74,40 70,34 Q58,40 50,32 Q42,40 30,34 Q26,40 22,62 Z" fill="${hairC}"/>`,
    `<path d="M44,24 Q42,8 50,5 Q58,8 56,24 Z" fill="${hairC}"/><path d="M47,9 q3,-2 5,0" stroke="${hairD}" stroke-width="1.5" fill="none"/>`][hair];
  // ojos
  const EY=[`<ellipse cx="40" cy="48" rx="4" ry="4.6" fill="#2a2238"/><ellipse cx="60" cy="48" rx="4" ry="4.6" fill="#2a2238"/><circle cx="41.6" cy="46.3" r="1.5" fill="#fff"/><circle cx="61.6" cy="46.3" r="1.5" fill="#fff"/>`,
    `<path d="M35,49 Q40,44 45,49" stroke="#2a2238" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M55,49 Q60,44 65,49" stroke="#2a2238" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    `<ellipse cx="40" cy="48" rx="4" ry="4.6" fill="#2a2238"/><circle cx="41.6" cy="46.3" r="1.5" fill="#fff"/><path d="M55,48 Q60,45 65,48" stroke="#2a2238" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    `<text x="34.5" y="52" font-size="11" fill="#ffc23d" stroke="#e0a000" stroke-width=".6">★</text><text x="54.5" y="52" font-size="11" fill="#ffc23d" stroke="#e0a000" stroke-width=".6">★</text>`,
    `<ellipse cx="40" cy="48" rx="5.2" ry="6" fill="#2a2238"/><ellipse cx="60" cy="48" rx="5.2" ry="6" fill="#2a2238"/><circle cx="42" cy="45.5" r="2" fill="#fff"/><circle cx="62" cy="45.5" r="2" fill="#fff"/><circle cx="38.5" cy="50.5" r="1" fill="#fff"/><circle cx="58.5" cy="50.5" r="1" fill="#fff"/>`][eyes];
  const MO=[`<path d="M44,58 Q50,64 56,58" stroke="#2a2238" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    `<path d="M43,57 Q50,68 57,57 Z" fill="#a8324e"/><path d="M46,62 Q50,65 54,62" fill="#ff8fa3"/>`,
    `<circle cx="50" cy="60" r="5.8" fill="${R(['#7bc8ff','#ff8fb8','#ffd23f','#7dffb2'])}"/><circle cx="50" cy="60" r="2.4" fill="#fff" opacity=".7"/><circle cx="50" cy="66" r="2" fill="none" stroke="#fff" stroke-width="1.2"/>`,
    `<path d="M44,58 Q50,63 56,58" stroke="#2a2238" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M48,60 q2,5 4,0 Z" fill="#ff6b8b"/>`,
    `<ellipse cx="50" cy="60" rx="3" ry="3.6" fill="#a8324e"/>`][mouth];
  o+=EY+MO+`<ellipse cx="33" cy="56" rx="4.8" ry="3" fill="#ff8fa3" opacity=".6"/><ellipse cx="67" cy="56" rx="4.8" ry="3" fill="#ff8fa3" opacity=".6"/>`;
  if(freck)o+=`<circle cx="31" cy="53" r=".8" fill="${skD}"/><circle cx="34" cy="54" r=".8" fill="${skD}"/><circle cx="66" cy="54" r=".8" fill="${skD}"/><circle cx="69" cy="53" r=".8" fill="${skD}"/>`;
  // accesorios de temporada: cabeza, cara, cuello, mano
  const RN=R(['#e5484d','#4f8cff','#9b5de5','#2fa36b','#ff7ab6','#ff9f43']);
  const HEAD={nav:[`<path d="M25,30 Q48,2 77,25 L71,32 Q50,21 30,34 Z" fill="#e5484d"/><path d="M77,25 Q90,30 87,46" stroke="#e5484d" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="87" cy="48" r="5.5" fill="#fff"/><path d="M25,32 Q50,19 75,30" stroke="#fff" stroke-width="7.5" stroke-linecap="round" fill="none"/>`,
      `<path d="M33,25 l-6,-15 M30,17 l-8,-3 M29,12 l-3,-7 M67,25 l6,-15 M70,17 l8,-3 M71,12 l3,-7" stroke="#8a5a2b" stroke-width="3.6" stroke-linecap="round"/><path d="M28,28 Q50,18 72,28" stroke="#e5484d" stroke-width="3" fill="none"/>`,
      `<path d="M29,30 L52,0 L71,30 Z" fill="#2fa36b"/><path d="M29,30 Q50,24 71,30" stroke="#e5484d" stroke-width="5" fill="none"/><circle cx="52" cy="2" r="4" fill="#ffd23f"/><path d="M36,22 l30,0" stroke="#fff" stroke-width="2" stroke-dasharray="3 3" opacity=".6"/>`,
      `<path d="M28,30 Q50,18 72,30" stroke="#ffd23f" stroke-width="3" fill="none"/><text x="41" y="22" font-size="18" fill="#ffd23f" stroke="#f2b134" stroke-width=".8">★</text>`,
      `<ellipse cx="38" cy="24" rx="7" ry="3.5" fill="#2f8f5b" transform="rotate(-25 38 24)"/><ellipse cx="50" cy="21" rx="7" ry="3.5" fill="#2f8f5b" transform="rotate(20 50 21)"/><circle cx="44" cy="25" r="2.6" fill="#e5484d"/><circle cx="47" cy="27" r="2.6" fill="#e5484d"/>`,
      `<path d="M26,34 Q26,12 50,12 Q74,12 74,34 Z" fill="${RN}"/><path d="M26,34 h48" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M32,24 h36 M30,29 h40" stroke="#fff" stroke-width="2" opacity=".5" stroke-dasharray="2 3"/><circle cx="50" cy="10" r="6.5" fill="#fff"/>`],
    inv:[`<path d="M26,34 Q26,12 50,12 Q74,12 74,34 Z" fill="${RN}"/><rect x="24" y="30" width="52" height="7" rx="3.5" fill="#fff"/><circle cx="50" cy="10" r="6" fill="#fff"/>`,
      `<path d="M23,47 Q23,17 50,17 Q77,17 77,47" stroke="${RN}" stroke-width="3" fill="none"/><circle cx="22.5" cy="49" r="8.5" fill="#fff"/><circle cx="77.5" cy="49" r="8.5" fill="#fff"/>`,
      `<path d="M28,30 l4,-12 l6,8 l6,-14 l6,14 l6,-8 l4,12 Z" fill="#bfe9ff" stroke="#7bc8ff" stroke-width="1"/><circle cx="50" cy="18" r="2" fill="#fff"/>`,
      `<path d="M22,52 Q20,16 50,15 Q80,16 78,52 Q76,32 50,30 Q24,32 22,52 Z" fill="#f2e6d8"/><path d="M22,52 Q24,34 50,32 Q76,34 78,52" stroke="#fff" stroke-width="5" fill="none"/>`,
      `<path d="M30,26 Q50,14 70,26" stroke="#7bc8ff" stroke-width="3" fill="none"/><text x="42" y="23" font-size="14" fill="#bfe9ff">❄</text>`,
      `<path d="M26,34 Q26,10 50,10 Q74,10 74,34 Z" fill="#2f8f5b"/><path d="M26,30 h48" stroke="#e5484d" stroke-width="5"/><path d="M60,12 q10,-8 14,4" stroke="#2f8f5b" stroke-width="5" fill="none"/><circle cx="75" cy="17" r="4" fill="#e5484d"/>`],
    pri:[`${[27,37,50,63,73].map((x,j)=>{const y=27-(j===2?5:j%2?3:0);return `<circle cx="${x}" cy="${y}" r="5.5" fill="${['#ff7ab6','#ffd23f','#ff9fb0','#b8a6ff','#7bdff2'][j]}"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`}).join('')}`,
      `<path d="M60,20 q-9,-11 -2,-13 q7,2 2,13 q11,-7 13,0 q-2,7 -13,0" fill="#ff9f43"/><line x1="60" y1="20" x2="60" y2="26" stroke="#3b2a20" stroke-width="1.5"/>`,
      `<ellipse cx="40" cy="10" rx="5" ry="13" fill="#fff"/><ellipse cx="60" cy="10" rx="5" ry="13" fill="#fff"/><ellipse cx="40" cy="11" rx="2.5" ry="9" fill="#ffb3c7"/><ellipse cx="60" cy="11" rx="2.5" ry="9" fill="#ffb3c7"/><path d="M30,26 Q50,18 70,26" stroke="#fff" stroke-width="3" fill="none"/>`,
      `<path d="M26,30 Q50,6 74,30" stroke="#e5484d" stroke-width="3" fill="none"/><path d="M29,30 Q50,10 71,30" stroke="#ffd23f" stroke-width="3" fill="none"/><path d="M32,30 Q50,14 68,30" stroke="#3ddc97" stroke-width="3" fill="none"/><path d="M35,30 Q50,18 65,30" stroke="#4cc9f0" stroke-width="3" fill="none"/>`,
      `<ellipse cx="66" cy="24" rx="6" ry="5" fill="#e5484d"/><path d="M66,19 v10" stroke="#222" stroke-width="1"/><circle cx="64" cy="22" r="1.2" fill="#222"/><circle cx="68" cy="26" r="1.2" fill="#222"/><circle cx="66" cy="19" r="2" fill="#222"/>`,
      `<path d="M28,30 Q50,8 72,30 Z" fill="#ffd6f0"/><ellipse cx="50" cy="30" rx="30" ry="4" fill="#ffb3c7"/><circle cx="62" cy="22" r="4" fill="#ff7ab6"/><circle cx="62" cy="22" r="1.5" fill="#ffd23f"/>`],
    ver:[`<path d="M20,28 Q50,6 80,28 Z" fill="#ffd23f"/><ellipse cx="50" cy="28" rx="35" ry="5.5" fill="#f5b700"/><path d="M30,24 Q50,18 70,24" stroke="#e5484d" stroke-width="3" fill="none"/>`,
      `<path d="M27,30 Q30,12 50,12 Q70,12 73,30 Z" fill="${RN}"/><path d="M48,30 Q70,28 86,34 Q70,36 48,33 Z" fill="${darken(RN,0.8)}"/><circle cx="50" cy="12" r="2.5" fill="#fff"/>`,
      `${[30,40,50,60,70].map((x,j)=>`<circle cx="${x}" cy="${27-(j%2)*3}" r="4" fill="${['#ff7ab6','#ffd23f','#ff9f43','#ff7ab6','#ffd23f'][j]}"/>`).join('')}`,
      `<path d="M30,28 Q50,12 70,28" stroke="#4cc9f0" stroke-width="3" fill="none"/><ellipse cx="62" cy="18" rx="7" ry="4" fill="#ffd23f" transform="rotate(-20 62 18)"/><circle cx="64" cy="17" r="1" fill="#222"/>`,
      `<path d="M26,32 Q26,14 50,14 Q74,14 74,32 Z" fill="#4cc9f0"/><path d="M26,24 h48" stroke="#fff" stroke-width="3"/>`,
      `<path d="M50,18 l-3,-10 M50,18 l7,-8 M50,18 l-9,-4 M50,18 l10,-2" stroke="#2fa36b" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="20" r="3" fill="#8a5a2b"/>`],
    oto:[`${[29,39,50,61,71].map((x,j)=>{const y=26-(j%2)*3;return `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.8" fill="${['#e98a3c','#c94c2c','#f2b134','#e98a3c','#c94c2c'][j]}" transform="rotate(${j*30-60} ${x} ${y})"/>`}).join('')}`,
      `<ellipse cx="48" cy="22" rx="25" ry="8" fill="${R(['#8a5a2b','#c94c2c','#2a2238'])}"/><circle cx="48" cy="14" r="3" fill="#8a5a2b"/>`,
      `<path d="M30,30 Q30,10 50,10 Q70,10 70,30 Z" fill="#8a5a2b"/><path d="M30,28 h40" stroke="#5c3a1a" stroke-width="4"/><path d="M50,10 q2,-6 5,-6" stroke="#5c3a1a" stroke-width="3" fill="none"/>`,
      `<path d="M26,34 Q26,12 50,12 Q74,12 74,34 Z" fill="#e98a3c"/><path d="M26,30 h48" stroke="#fff" stroke-width="5"/><circle cx="50" cy="10" r="6" fill="#c94c2c"/>`,
      `<path d="M60,22 Q66,10 76,14 Q74,24 60,22 Z" fill="#c94c2c"/><path d="M60,22 L72,16" stroke="#8a2f1a" stroke-width="1"/>`,
      `<path d="M28,30 Q50,16 72,30" stroke="#8a5a2b" stroke-width="3" fill="none"/><circle cx="38" cy="22" r="3" fill="#e5484d"/><circle cx="62" cy="22" r="3" fill="#e5484d"/><ellipse cx="50" cy="19" rx="5" ry="3" fill="#2fa36b"/>`],
    hal:[`<ellipse cx="50" cy="26" rx="31" ry="5.5" fill="#5b3fd6"/><path d="M34,26 L55,-4 Q60,4 67,26 Z" fill="#5b3fd6"/><rect x="37" y="20" width="28" height="4.5" fill="#ffd23f"/><text x="54" y="16" font-size="6" fill="#ffd23f">★</text>`,
      `<ellipse cx="50" cy="19" rx="18" ry="13" fill="#ff8c1a"/><path d="M41,8 Q50,4 59,8 M44,10 v16 M56,10 v16" stroke="#e06f00" stroke-width="1.6" fill="none"/><rect x="48" y="2" width="4" height="7" fill="#2fa36b"/><path d="M42,20 l3,-3 l3,3 Z M52,20 l3,-3 l3,3 Z" fill="#3b2a20"/>`,
      `<path d="M32,24 Q20,10 8,21 Q15,23 17,30 Q24,25 32,30 Z M68,24 Q80,10 92,21 Q85,23 83,30 Q76,25 68,30 Z" fill="#3b2a50"/><path d="M28,28 Q50,16 72,28" stroke="#3b2a50" stroke-width="3" fill="none"/>`,
      `<path d="M34,26 Q30,12 26,10 Q38,14 40,24 Z M66,26 Q70,12 74,10 Q62,14 60,24 Z" fill="#e5484d"/><path d="M28,28 Q50,18 72,28" stroke="#e5484d" stroke-width="3" fill="none"/>`,
      `<polygon points="27,28 31,8 42,21" fill="#2a2238"/><polygon points="73,28 69,8 58,21" fill="#2a2238"/><polygon points="30,23 32,13 38,20" fill="#ff7ab6"/><polygon points="70,23 68,13 62,20" fill="#ff7ab6"/>`,
      `<path d="M28,30 Q50,18 72,30" stroke="#7dff9b" stroke-width="3" fill="none"/><circle cx="38" cy="14" r="5" fill="#fff"/><circle cx="62" cy="14" r="5" fill="#fff"/><circle cx="38" cy="14" r="2.5" fill="#2a2238"/><circle cx="62" cy="14" r="2.5" fill="#2a2238"/><path d="M38,19 v6 M62,19 v6" stroke="#7dff9b" stroke-width="2"/>`]};
  const FACE={nav:[`<circle cx="50" cy="54" r="3.8" fill="#e5484d"/><circle cx="49" cy="53" r="1.2" fill="#fff" opacity=".8"/>`,`<text x="28" y="60" font-size="6" fill="#ffd23f">✦</text><text x="66" y="60" font-size="6" fill="#ffd23f">✦</text>`,`<circle cx="40" cy="48" r="7" fill="none" stroke="#c43b3b" stroke-width="1.8"/><circle cx="60" cy="48" r="7" fill="none" stroke="#c43b3b" stroke-width="1.8"/><path d="M47,48 h6" stroke="#c43b3b" stroke-width="1.8"/>`],
    inv:[`<rect x="30" y="41" width="40" height="13" rx="6" fill="#7bc8ff" opacity=".75" stroke="#4f8cff" stroke-width="2"/>`,`<circle cx="50" cy="54" r="3.5" fill="#ff8fa3"/>`,`<text x="28" y="60" font-size="6" fill="#bfe9ff">❄</text><text x="66" y="60" font-size="6" fill="#bfe9ff">❄</text>`],
    pri:[`<circle cx="31" cy="56" r="3" fill="#ff7ab6"/><circle cx="31" cy="56" r="1.2" fill="#ffd23f"/>`,`<circle cx="40" cy="48" r="7" fill="none" stroke="#ff7ab6" stroke-width="1.8"/><circle cx="60" cy="48" r="7" fill="none" stroke="#ff7ab6" stroke-width="1.8"/><path d="M47,48 h6" stroke="#ff7ab6" stroke-width="1.8"/>`,`<text x="64" y="60" font-size="7" fill="#ff7ab6">♥</text>`],
    ver:[`<rect x="31" y="43" width="16" height="10" rx="4" fill="#2a2238"/><rect x="53" y="43" width="16" height="10" rx="4" fill="#2a2238"/><path d="M47,47 h6" stroke="#2a2238" stroke-width="2.4"/><path d="M33,45 l4,0" stroke="#fff" stroke-width="1.4" opacity=".6"/>`,`<path d="M31,43 h18 v10 h-18 Z M51,43 h18 v10 h-18 Z" fill="#ff5d8f" opacity=".85"/><path d="M49,47 h2" stroke="#ff5d8f" stroke-width="2"/>`,`<ellipse cx="50" cy="45" rx="22" ry="9" fill="#7bc8ff" opacity=".45" stroke="#2a2238" stroke-width="1.6"/>`],
    oto:[`<circle cx="40" cy="48" r="7" fill="none" stroke="#8a5a2b" stroke-width="2"/><circle cx="60" cy="48" r="7" fill="none" stroke="#8a5a2b" stroke-width="2"/><path d="M47,48 h6" stroke="#8a5a2b" stroke-width="2"/>`,`<ellipse cx="31" cy="57" rx="3" ry="1.8" fill="#e98a3c" transform="rotate(-30 31 57)"/>`,`<circle cx="50" cy="54" r="3" fill="#c94c2c"/>`],
    hal:[`<path d="M32,54 l-6,-1 M32,56 l-6,1 M68,54 l6,-1 M68,56 l6,1" stroke="#2a2238" stroke-width="1.2"/><circle cx="50" cy="54" r="2" fill="#2a2238"/>`,`<path d="M30,42 Q40,38 50,44 Q60,38 70,42 L68,52 Q60,48 50,52 Q40,48 32,52 Z" fill="#2a2238" opacity=".9"/>`,`<path d="M36,60 l2,3 l2,-3 M60,60 l2,3 l2,-3" fill="#fff" stroke="#2a2238" stroke-width=".6"/>`]};
  const NECK={nav:[`<path d="M28,71 Q50,79 72,71 L72,77 Q50,85 28,77 Z" fill="#e5484d"/><path d="M34,73 v6 M44,75 v6 M56,75 v6 M66,73 v6" stroke="#fff" stroke-width="3"/><rect x="60" y="75" width="8" height="17" rx="2" fill="#2f8f5b"/>`,`<path d="M40,71 l10,5 l-10,5 Z M60,71 l-10,5 l10,5 Z" fill="#e5484d"/><circle cx="50" cy="76" r="3" fill="#ffd23f"/>`,`<path d="M30,72 Q50,80 70,72" stroke="#e5484d" stroke-width="4" fill="none"/><circle cx="50" cy="80" r="4" fill="#ffd23f" stroke="#e0a800"/><path d="M48,81 h4" stroke="#8a5a2b"/>`],
    inv:[`<path d="M28,71 Q50,79 72,71 L72,77 Q50,85 28,77 Z" fill="${RN}"/><rect x="60" y="75" width="8" height="17" rx="2" fill="${RN}"/><path d="M60,88 h8" stroke="#fff" stroke-width="2"/>`,`<path d="M30,72 Q50,80 70,72" stroke="#fff" stroke-width="5" fill="none"/>`,`<path d="M40,71 l10,5 l-10,5 Z M60,71 l-10,5 l10,5 Z" fill="${RN}"/>`],
    pri:[`${[32,40,50,60,68].map((x,j)=>`<circle cx="${x}" cy="${74+(j===2?3:j%2?2:0)}" r="3" fill="#fff"/><circle cx="${x}" cy="${74+(j===2?3:j%2?2:0)}" r="1.2" fill="#ffd23f"/>`).join('')}`,`<path d="M40,71 l10,5 l-10,5 Z M60,71 l-10,5 l10,5 Z" fill="#ff7ab6"/>`,`<path d="M36,72 Q50,90 64,72 Z" fill="#fff" stroke="#ffb3c7" stroke-width="1.5"/>`],
    ver:[`${[30,38,46,54,62,70].map((x,j)=>`<circle cx="${x}" cy="${73+(j%2)*3}" r="3.2" fill="${['#ff7ab6','#ffd23f','#ff9f43'][j%3]}"/>`).join('')}`,`<path d="M40,71 l10,5 l-10,5 Z M60,71 l-10,5 l10,5 Z" fill="#4cc9f0"/>`,`<path d="M36,72 Q50,90 64,72 Z" fill="#fff" stroke="#7bc8ff" stroke-width="1.5"/>`],
    oto:[`<path d="M28,71 Q50,79 72,71 L72,77 Q50,85 28,77 Z" fill="#e98a3c"/><rect x="60" y="75" width="8" height="17" rx="2" fill="#c94c2c"/>`,`<path d="M40,71 l10,5 l-10,5 Z M60,71 l-10,5 l10,5 Z" fill="#8a5a2b"/>`,`<path d="M28,71 Q50,79 72,71 L72,77 Q50,85 28,77 Z" fill="#f2b134"/><path d="M34,74 v5 M44,76 v5 M56,76 v5 M66,74 v5" stroke="#c94c2c" stroke-width="2"/>`],
    hal:[``,`<path d="M40,71 l10,5 l-10,5 Z M60,71 l-10,5 l10,5 Z" fill="#ff8c1a"/><circle cx="50" cy="76" r="2.5" fill="#2a2238"/>`,`<path d="M30,72 Q50,80 70,72" stroke="#ff8c1a" stroke-width="4" fill="none" stroke-dasharray="4 3"/>`]};
  const HAND={nav:[`<rect x="73" y="76" width="16" height="14" rx="2" fill="#4f8cff"/><path d="M81,76 v14 M73,83 h16" stroke="#ffd23f" stroke-width="2.6"/><path d="M81,76 q-5,-6 -2,-7 q3,0 2,7 q1,-7 4,-7 q3,1 -2,7" fill="#ffd23f"/>`,
      `<path d="M80,96 V74 Q80,66 86,66 Q92,66 92,72" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M80,96 V74 Q80,66 86,66 Q92,66 92,72" stroke="#e5484d" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="3 3"/>`,
      `<circle cx="83" cy="72" r="5" fill="#c98a4b"/><path d="M83,77 l-7,4 l2,2 l5,-3 l0,10 l-4,6 h3 l3,-4 l3,4 h3 l-4,-6 l0,-10 l5,3 l2,-2 l-7,-4 Z" fill="#c98a4b"/><circle cx="81.5" cy="71" r=".9" fill="#222"/><circle cx="84.5" cy="71" r=".9" fill="#222"/><path d="M81,74 q2,1.5 4,0" stroke="#fff" stroke-width=".8" fill="none"/><circle cx="83" cy="82" r=".9" fill="#fff"/><circle cx="83" cy="86" r=".9" fill="#fff"/>`,
      `<rect x="74" y="76" width="13" height="15" rx="3" fill="#fff" stroke="#e5484d" stroke-width="2"/><path d="M87,80 q6,0 6,4 q0,4 -6,4" stroke="#e5484d" stroke-width="2" fill="none"/><ellipse cx="80.5" cy="77" rx="5" ry="2" fill="#8a5a2b"/><path d="M78,72 q2,-3 0,-6 M83,72 q2,-3 0,-6" stroke="#fff" stroke-width="1.4" fill="none" opacity=".9"/>`,
      `<path d="M78,92 L86,72" stroke="#8a5a2b" stroke-width="2.4"/><text x="80" y="76" font-size="16" fill="#ffd23f" stroke="#f2b134" stroke-width=".7">★</text>`,
      `<circle cx="82" cy="80" r="7" fill="#fff" stroke="#cfe8ff" stroke-width="1.5"/><circle cx="80" cy="78" r="1.6" fill="#cfe8ff"/>`],
    inv:[`<circle cx="82" cy="80" r="7" fill="#fff" stroke="#cfe8ff" stroke-width="1.5"/>`,`<rect x="74" y="76" width="13" height="15" rx="3" fill="${RN}"/><path d="M87,80 q6,0 6,4 q0,4 -6,4" stroke="${RN}" stroke-width="2" fill="none"/><ellipse cx="80.5" cy="77" rx="5" ry="2" fill="#8a5a2b"/><circle cx="80" cy="75" r="2" fill="#fff"/>`,`<circle cx="77" cy="86" r="5" fill="${RN}"/>`,`<path d="M74,92 h14 l2,-4 h-6 v-10 h-6 v14" fill="#fff" stroke="#9aa" stroke-width="1"/><path d="M74,94 h16" stroke="#aab" stroke-width="2"/>`,`<path d="M80,96 L84,70" stroke="#8a5a2b" stroke-width="2"/><path d="M84,70 l-6,-4 l8,-2 Z" fill="#e5484d"/>`,`<ellipse cx="83" cy="80" rx="7" ry="5" fill="#fff"/><circle cx="80" cy="79" r=".8" fill="#222"/><circle cx="85" cy="79" r=".8" fill="#222"/><path d="M80,83 h6" stroke="#ff8c1a" stroke-width="1.6"/>`],
    pri:[`${[[80,70],[86,72],[83,66]].map(([x,y],j)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="${['#ff7ab6','#ffd23f','#b8a6ff'][j]}"/>`).join('')}<path d="M82,74 L80,92 M84,74 L80,92" stroke="#2fa36b" stroke-width="1.6"/>`,
      `<path d="M74,80 h12 l2,10 h-16 Z" fill="#4cc9f0"/><path d="M86,82 l8,-6" stroke="#4cc9f0" stroke-width="3"/><circle cx="94" cy="76" r="2" fill="#4cc9f0"/>`,
      `<ellipse cx="82" cy="82" rx="6" ry="8" fill="${R(['#ffd6f0','#cfefff','#fff4b8'])}"/><path d="M76,82 l3,-2 l3,2 l3,-2 l3,2" stroke="#ff7ab6" stroke-width="1.4" fill="none"/>`,
      `<path d="M80,96 L84,66" stroke="#8a5a2b" stroke-width="1.6"/><path d="M84,58 l8,8 l-8,8 l-8,-8 Z" fill="#ff7ab6"/><path d="M84,74 q4,8 -2,14" stroke="#ff7ab6" stroke-width="1" fill="none"/>`,
      `<circle cx="82" cy="78" r="6" fill="#e5484d"/><path d="M82,72 q1,-3 3,-3" stroke="#2fa36b" stroke-width="1.6" fill="none"/>`,`<path d="M82,90 L82,72" stroke="#2fa36b" stroke-width="2"/><circle cx="82" cy="68" r="5" fill="#ffd23f"/><circle cx="82" cy="68" r="2" fill="#ff9f43"/>`],
    ver:[`<path d="M78,78 l5,16 l5,-16 Z" fill="#e3a35c"/><circle cx="83" cy="74" r="6.5" fill="#ff9fb0"/><circle cx="83" cy="68" r="5" fill="#a8f0d8"/><circle cx="85" cy="66" r="1" fill="#e5484d"/>`,
      `<circle cx="83" cy="80" r="9" fill="#fff"/><path d="M74,80 a9,9 0 0 1 18,0" fill="#e5484d"/><path d="M83,71 v18" stroke="#4cc9f0" stroke-width="3"/>`,
      `<path d="M75,78 h14 l-2,14 h-10 Z" fill="#ffd23f"/><path d="M76,78 q7,-10 12,0" stroke="#e5484d" stroke-width="1.6" fill="none"/>`,
      `<path d="M73,80 a10,10 0 0 0 20,0 Z" fill="#2fa36b"/><path d="M75,80 a8,8 0 0 0 16,0 Z" fill="#ff5d6d"/><circle cx="80" cy="84" r=".9" fill="#222"/><circle cx="86" cy="84" r=".9" fill="#222"/>`,
      `<path d="M80,96 L84,66" stroke="#8a5a2b" stroke-width="2"/><path d="M84,66 l-10,6 l10,2 Z" fill="#ff5d8f"/>`,`<path d="M79,78 h8 l-1,14 h-6 Z" fill="#ff9f43"/><path d="M83,78 l3,-10" stroke="#e5484d" stroke-width="2"/>`],
    oto:[`<path d="M82,90 L82,78" stroke="#8a5a2b" stroke-width="2"/><path d="M82,66 l4,6 l5,-2 l-2,6 l4,3 l-11,3 l-11,-3 l4,-3 l-2,-6 l5,2 Z" fill="#e98a3c"/>`,
      `<circle cx="82" cy="80" r="7" fill="#e5484d"/><path d="M82,73 q1,-4 3,-4" stroke="#8a5a2b" stroke-width="1.6" fill="none"/><ellipse cx="86" cy="72" rx="3" ry="1.6" fill="#2fa36b"/>`,
      `<path d="M82,96 V72" stroke="#2a2238" stroke-width="2"/><path d="M68,74 Q82,56 96,74 Q92,70 89,74 Q85,70 82,74 Q79,70 75,74 Q72,70 68,74 Z" fill="${RN}"/>`,
      `<rect x="80" y="80" width="5" height="10" rx="2" fill="#fff"/><path d="M74,82 Q82,68 91,82 Z" fill="#e5484d"/><circle cx="79" cy="77" r="1.5" fill="#fff"/><circle cx="85" cy="75" r="1.5" fill="#fff"/>`,
      `<ellipse cx="82" cy="82" rx="6" ry="7" fill="#b07a3c"/><path d="M76,78 Q82,70 88,78 Z" fill="#6b4220"/>`,`<rect x="74" y="80" width="16" height="12" rx="3" fill="#c94c2c"/><path d="M74,84 h16" stroke="#fff" stroke-width="2"/>`],
    hal:[`<path d="M74,78 h16 l-2,14 h-12 Z" fill="#ff8c1a"/><path d="M77,82 l2,2 l2,-2 M83,82 l2,2 l2,-2 M78,88 q4,3 8,0" stroke="#3b2a20" stroke-width="1.4" fill="none"/><path d="M74,78 q8,-8 16,0" stroke="#3b2a20" stroke-width="1.6" fill="none"/>`,
      `<path d="M82,96 V76" stroke="#fff" stroke-width="2"/><circle cx="82" cy="72" r="7" fill="#ff5d8f"/><path d="M82,72 m-5,0 a5,5 0 1 0 5,-5" stroke="#fff" stroke-width="1.6" fill="none"/>`,
      `<path d="M80,96 L86,70" stroke="#2a2238" stroke-width="2.4"/><text x="81" y="72" font-size="12" fill="#ffd23f">★</text>`,
      `<path d="M82,96 V80" stroke="#fff" stroke-width="2"/><path d="M76,82 Q76,70 82,70 Q88,70 88,82 l-2,-2 l-2,2 l-2,-2 l-2,2 l-2,-2 Z" fill="#fff"/><circle cx="80" cy="76" r=".9" fill="#222"/><circle cx="84" cy="76" r=".9" fill="#222"/>`,
      `<rect x="75" y="80" width="14" height="10" rx="2" fill="#9b5de5"/><path d="M75,80 l7,-5 l7,5" fill="#7b3fd6"/>`,`<circle cx="82" cy="82" r="6" fill="#2a2238"/><path d="M78,80 l2,2 M86,80 l-2,2" stroke="#7dff9b" stroke-width="1.6"/>`]};
  const pickL=(T,ix)=>{const a=T[se]||T.nav;return ix>=0?a[ix%a.length]:''};
  if(!(se==='hal'&&L.neck===0))o+=pickL(NECK,L.neck);
  if(!hood||r()<0.5)o+=pickL(HEAD,L.head);
  o+=pickL(FACE,L.face)+pickL(HAND,L.hand)+(L.buddy>=0?(BUD[se]||BUD.nav)[L.buddy]:'');
  if(rare)o+=`<path d="M35,6 l4,9 l6,-9 l5,9 l5,-9 l6,9 l4,-9 l-2,15 h-26 Z" fill="#ffc23d" stroke="#d99a00" stroke-width="1"/><circle cx="50" cy="13" r="1.8" fill="#e5484d"/><circle cx="40" cy="15" r="1.3" fill="#4cc9f0"/><circle cx="60" cy="15" r="1.3" fill="#3ddc97"/><text x="4" y="22" font-size="13" fill="#ffc23d">✦</text><text x="84" y="96" font-size="11" fill="#ffc23d">✦</text><text x="86" y="30" font-size="8" fill="#ffc23d">✦</text>`;
  return o+'</svg>'}
const stickerArt=(k,sz=64)=>baby(k,sz);

let ALBTAB='mio',FRIENDS=null;
async function loadFriends(){if(window.OFFLINE)return [];try{FRIENDS=(await API.get('/api/data?what=friends&student='+API.sid)).friends||[]}catch(e){FRIENDS=[]}return FRIENDS}
function stkCell(k,mine,fr){const has=!!S.stickers[k];const rare=isRareStk(k);
  if(fr===undefined)return has?`<div class="stk ${rare?'rare':''}">${baby(k,62)}<span class="mn">${stickerName(k)}</span>${S.stickers[k]>1?`<span class="cnt">×${S.stickers[k]}</span>`:''}</div>`:`<div class="stk miss ${rare?'rare':''}">${rare?'✦':'?'}</div>`;
  const fh=!!fr[k];if(!has&&!fh)return `<div class="stk miss ${rare?'rare':''}">${rare?'✦':'?'}</div>`;
  return `<div class="stk ${rare?'rare':''} ${has?'':'ghost'}">${baby(k,62)}<span class="mn">${stickerName(k)}</span><span class="who">${has?'<i class="me">Tú</i>':''}${fh?'<i class="fr">'+esc(FRIENDS.find(f=>f.stickers===fr).name.slice(0,1))+'</i>':''}</span></div>`}
async function album(){const cur=curSeason();const order=[cur,...SEASONS.filter(s=>s!==cur)];const mine=Object.keys(S.stickers).filter(k=>parseStk(k));
  if(FRIENDS===null)await loadFriends();const fr=ALBTAB!=='mio'?FRIENDS.find(f=>String(f.id)===ALBTAB):null;
  const curMine=seasonStickers(cur.id).filter(k=>S.stickers[k]).length;
  const race=FRIENDS.length?`<div class="race"><div class="rtitle">🏁 Carrera de ${cur.name} ${cur.ico}</div>${[{name:S.name||'Tú',n:curMine,me:true},...FRIENDS.map(f=>({name:f.name,n:seasonStickers(cur.id).filter(k=>f.stickers[k]).length}))].sort((a,b)=>b.n-a.n).map((x,j)=>`<div class="rrow ${x.me?'me':''}"><span class="rpos">${j===0&&x.n?'🏆':j+1}</span><b>${esc(x.name)}${x.me?' (tú)':''}</b><div class="rbar"><i style="width:${Math.round(x.n/PER_SEASON*100)}%"></i></div><span class="rn">${x.n}/${PER_SEASON}</span></div>`).join('')}</div>`:'';
  const tabs=FRIENDS.length?`<div class="atabs"><button data-t="mio" class="${ALBTAB==='mio'?'on':''}">Mi álbum</button>${FRIENDS.map(f=>`<button data-t="${f.id}" class="${ALBTAB===String(f.id)?'on':''}">Comparar con ${esc(f.name)}</button>`).join('')}</div>`:'';
  let cmp='';if(fr){const a=mine.filter(k=>!fr.stickers[k]).length,b=Object.keys(fr.stickers).filter(k=>!S.stickers[k]).length,both=mine.filter(k=>fr.stickers[k]).length;
    cmp=`<div class="cmpbox"><div><b>${a}</b>tienes tú y ${esc(fr.name)} no</div><div><b>${both}</b>tenéis las dos</div><div><b>${b}</b>tiene ${esc(fr.name)} y tú no</div></div><button class="btn sm" id="trd" style="width:100%;margin-top:10px;background:#ff7a59;box-shadow:0 4px 0 #d9573a">🔄 Proponer un cambio a ${esc(fr.name)}</button>`}
  $app.innerHTML=header('Mi álbum')+`<p style="font-weight:700;opacity:.85;margin:0">Mini bebés: ${mine.length} de ${STICKERS.length}. Cada misión te regala uno nuevo (nunca repetido), las perfectas dos y los cofres otro. Cada temporada llegan ${PER_SEASON} bebés con sus accesorios; los dorados ✦ son muy difíciles.</p>`+race+tabs+cmp+
  order.map(se=>{const ks=seasonStickers(se.id);const got=ks.filter(k=>S.stickers[k]).length;const fgot=fr?ks.filter(k=>fr.stickers[k]).length:0;const isCur=se===cur;
    if(!isCur&&!got&&!fgot)return `<div style="margin-top:18px;font-weight:800;opacity:.6">${se.ico} ${se.name} · llegarán en su temporada</div>`;
    return `<div style="margin-top:18px;font-family:'Baloo 2';font-size:20px;font-weight:800">${se.ico} ${se.name} <span style="font-size:14px;opacity:.75">${got}/${ks.length}${fr?' · '+esc(fr.name)+' '+fgot:''}${isCur?' · ¡temporada actual!':''}</span></div>
    <div class="album">${ks.map(k=>stkCell(k,true,fr?fr.stickers:undefined)).join('')}</div>`}).join('');
  document.getElementById('back').onclick=home;
  $app.querySelectorAll('.atabs button').forEach(b=>b.onclick=()=>{ALBTAB=b.dataset.t;album()});{const tb=document.getElementById('trd');if(tb)tb.onclick=()=>tradePropose(fr)}
  $app.querySelectorAll('.stk:not(.miss)').forEach(c=>c.onclick=()=>{const sv=c.querySelector('svg');if(!sv)return;const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card" style="text-align:center"><div style="display:flex;justify-content:center">${sv.outerHTML.replace(/width="62" height="62"/,'width="230" height="230"')}</div><h3 style="font-family:'Baloo 2';font-size:26px;margin:4px 0">${c.querySelector('.mn').textContent}</h3><button class="btn" style="width:100%" id="zok">Cerrar</button></div>`;document.body.appendChild(m);m.querySelector('#zok').onclick=()=>m.remove()})}

/* ===================== pizarra para hacer las cuentas ===================== */
function addBoard(q,sk){if(q.kind!=='num'||!sk||sk.subject!=='mat')return;const ans=document.getElementById('ans');if(!ans)return;
  const w=document.createElement('div');w.className='board';
  w.innerHTML=`<div class="bhead"><span>✏️ Pizarra para tus cuentas</span><span class="btools"><button data-c="#ffffff" class="on" title="Tiza blanca" style="background:#fff"></button><button data-c="#ffd23f" title="Tiza amarilla" style="background:#ffd23f"></button><button data-c="#7bdff2" title="Tiza azul" style="background:#7bdff2"></button><button data-c="erase" title="Goma">🧽</button><button data-c="clear" title="Borrar todo">🗑️</button><button data-c="big" title="Más grande">⤢</button></span></div><canvas></canvas>`;
  ans.parentNode.insertBefore(w,ans);
  const cv=w.querySelector('canvas'),cx=cv.getContext('2d');let col='#ffffff',erase=false,down=false,last=null;
  const fit=()=>{const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;const img=cv.width?cx.getImageData(0,0,cv.width,cv.height):null;cv.width=r.width*dpr;cv.height=r.height*dpr;cx.scale(dpr,dpr);cx.lineCap='round';cx.lineJoin='round';if(img)cx.putImageData(img,0,0)};
  requestAnimationFrame(fit);
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('pointerdown',e=>{down=true;last=pos(e);cv.setPointerCapture(e.pointerId);e.preventDefault();cx.beginPath();cx.arc(last[0],last[1],erase?0.1:1.6,0,7);cx.fillStyle=col;if(!erase)cx.fill()});
  cv.addEventListener('pointermove',e=>{if(!down)return;const p=pos(e);cx.globalCompositeOperation=erase?'destination-out':'source-over';cx.strokeStyle=col;cx.lineWidth=erase?26:3.6;cx.beginPath();cx.moveTo(last[0],last[1]);cx.lineTo(p[0],p[1]);cx.stroke();last=p;e.preventDefault()});
  const up=()=>{down=false;cx.globalCompositeOperation='source-over'};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  w.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c;
    if(c==='clear'){const r=cv.getBoundingClientRect();cx.clearRect(0,0,r.width,r.height);return}
    if(c==='big'){w.classList.toggle('bigb');setTimeout(()=>{cv.width=0;fit()},50);return}
    w.querySelectorAll('[data-c]').forEach(x=>x.classList.remove('on'));b.classList.add('on');erase=c==='erase';if(!erase)col=c})}
(function(){const st=document.createElement('style');st.textContent=`.board{margin:12px 0 4px;border-radius:18px;background:#24493a;border:6px solid #a8743c;box-shadow:inset 0 0 0 2px #0002}
.board .bhead{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px 2px;color:#e9f5ee;font-weight:800;font-size:13px}
.board .btools{display:flex;gap:6px}.board .btools button{width:28px;height:28px;border-radius:50%;border:2px solid #0003;font-size:14px;line-height:1;padding:0;background:#ffffff22;color:#fff;cursor:pointer}
.board .btools button.on{outline:3px solid #fff;outline-offset:1px}
.board canvas{display:block;width:100%;height:190px;touch-action:none;cursor:crosshair}
.board.bigb canvas{height:360px}`;document.head.appendChild(st)})();

/* ===================== decoración de Navidad ===================== */
const XMAS=()=>curSeason().id==='nav';
function xmasHome(){if(!XMAS())return;const app=document.getElementById('app')||$app;
  if(!app.querySelector('.xlights')){const L=document.createElement('div');L.className='xlights';
    L.innerHTML='<svg class="xwire" viewBox="0 0 400 30" preserveAspectRatio="none"><path d="M0,4 Q25,26 50,6 Q75,26 100,6 Q125,26 150,6 Q175,26 200,6 Q225,26 250,6 Q275,26 300,6 Q325,26 350,6 Q375,26 400,4" stroke="#2f5d3a" stroke-width="2.5" fill="none"/></svg>'+
      Array.from({length:16},(_,i)=>`<i style="left:${3+i*6.1}%;top:${i%2?12:20}px;--c:${['#ff4d6d','#ffd23f','#3ddc97','#4cc9f0','#ff8c42','#c77dff'][i%6]};animation-delay:${(i*0.23)%1.6}s"></i>`).join('');
    app.prepend(L)}
  if(!document.getElementById('xban')){const pa=document.getElementById('pa');const first=app.querySelector('.card,.goal,.mission');
    const b=document.createElement('div');b.id='xban';b.className='xban';
    b.innerHTML=`<span class="xtree">🎄</span><div style="flex:1"><b>¡Feliz Navidad${S.name?', '+esc(S.name):''}!</b><div style="font-size:13px;opacity:.9">Esta temporada llegan los mini bebés navideños. ¡Consíguelos todos!</div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm" id="xadv" style="background:#ffd23f;color:#8f2424;box-shadow:0 4px 0 #d9a800">🎁 Adviento</button><button class="btn sm" id="xalb" style="background:#fff;color:#c43b3b;box-shadow:0 4px 0 #f3c6c6">Álbum</button></div>`;
    const anchor=app.querySelector('.hero')||app.firstElementChild?.nextElementSibling;if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(b,anchor.nextSibling);else app.appendChild(b);
    b.querySelector('#xalb').onclick=album;b.querySelector('#xadv').onclick=advent}
  if(!document.getElementById('xground')){const g=document.createElement('div');g.id='xground';g.innerHTML=`<svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0,30 Q40,8 90,26 Q140,42 190,20 Q240,4 290,24 Q340,40 400,18 V60 H0 Z" fill="#eef6ff"/><path d="M0,40 Q60,24 120,38 Q180,50 240,34 Q300,22 400,36 V60 H0 Z" fill="#fff"/></svg>`;document.body.appendChild(g)}
  if(!document.getElementById('xsleigh')){const sl=document.createElement('div');sl.id='xsleigh';sl.innerHTML=`<svg width="190" height="60" viewBox="0 0 190 60"><g fill="#fff" opacity=".95"><path d="M118,38 h44 q10,0 14,-10 l4,0 q-2,18 -20,20 h-44 Z"/><path d="M114,50 h66 q6,0 8,-6" stroke="#fff" stroke-width="2.5" fill="none"/><circle cx="150" cy="26" r="7"/><path d="M143,22 L150,8 L158,22 Z" fill="#e5484d"/><circle cx="150" cy="8" r="2.5"/>${[0,1,2].map(j=>`<g transform="translate(${j*34},${8+(j%2)*4})"><ellipse cx="20" cy="30" rx="13" ry="6"/><circle cx="34" cy="24" r="4.5"/><path d="M34,20 l3,-8 M34,20 l-2,-8 M37,14 l4,-2" stroke="#fff" stroke-width="1.8"/><path d="M12,35 l-3,8 M26,35 l3,8" stroke="#fff" stroke-width="2"/></g>`).join('')}<path d="M38,38 Q80,30 118,40" stroke="#ffd23f" stroke-width="1.5" fill="none"/></g>${[0,1,2].map(j=>`<circle cx="${38+j*34}" cy="${33+(j%2)*4}" r="2.2" fill="${j===0?'#ff4d6d':'#ffd23f'}"/>`).join('')}</svg>`;document.body.appendChild(sl)}
  snowStart()}
function advent(){const now=new Date(),y=now.getFullYear(),m=now.getMonth()+1,d=now.getDate();const key='adv'+y;S[key]=S[key]||[];const opened=S[key];
  const can=m===12&&d<=24;const md=document.createElement('div');md.className='modal';
  const order=[7,15,2,20,11,4,23,9,17,1,13,6,19,3,24,10,16,5,21,12,8,18,14,22];
  md.innerHTML=`<div class="card" style="max-width:460px;text-align:center"><h3 style="font-family:'Baloo 2';font-size:26px;margin:0">🎁 Calendario de Adviento</h3><p class="muted" style="font-weight:700;margin:4px 0 10px">${can?'Abre la casilla de hoy y llévate un premio. ¡Una cada día hasta Nochebuena!':'El calendario es del 1 al 24 de diciembre.'}</p>
   <div class="advg">${order.map(n=>{const isO=opened.includes(n),isT=can&&n===d&&!isO,past=m===12&&n<d&&!isO;return `<button class="adv ${isO?'op':''} ${isT?'today':''} ${past?'past':''}" data-n="${n}" ${isT?'':'disabled'}>${isO?'⭐':n}</button>`}).join('')}</div>
   <div id="advout"></div><button class="btn ghost" style="width:100%;margin-top:10px;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="advx">Cerrar</button></div>`;
  document.body.appendChild(md);md.querySelector('#advx').onclick=()=>{md.remove();home()};
  const b=md.querySelector('.adv.today');if(b)b.onclick=()=>{opened.push(d);const g=d===24?60:15+Math.floor(Math.random()*16);S.gems+=g;const k=pickSticker();if(k)S.stickers[k]=(S.stickers[k]||0)+1;Store.saveState(S);beep('win');b.classList.remove('today');b.classList.add('op','pop');b.textContent='⭐';b.disabled=true;
    md.querySelector('#advout').innerHTML=`<div class="reward" style="justify-content:center;font-size:18px;margin-top:10px">💎 +${g} gemas</div>${k?`<div class="reward" style="justify-content:center;gap:8px">${baby(k,70)} ¡${stickerName(k)} para tu álbum!</div>`:''}`;
    MASTERED_NEW=MASTERED_NEW||[];try{burst()}catch(e){}}}
function burst(){const cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99';document.body.appendChild(cv);const cx=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;
  const C=['#ff4d6d','#ffd23f','#3ddc97','#4cc9f0','#ffffff'];const P=Array.from({length:120},()=>({x:innerWidth/2,y:innerHeight/2,vx:(Math.random()-0.5)*16,vy:(Math.random()-0.7)*16,r:Math.random()*5+3,c:C[Math.random()*5|0]}));let t=0;
  (function f(){cx.clearRect(0,0,cv.width,cv.height);for(const p of P){p.vy+=0.35;p.x+=p.vx;p.y+=p.vy;cx.fillStyle=p.c;cx.fillRect(p.x,p.y,p.r,p.r*0.6)}if(++t<120)requestAnimationFrame(f);else cv.remove()})()}
let SNOW=null;
function snowStart(){if(SNOW||!XMAS()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const cv=document.createElement('canvas');cv.id='snow';cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';document.body.appendChild(cv);const ap=document.getElementById('app');if(ap){ap.style.position='relative';ap.style.zIndex=1}
  const cx=cv.getContext('2d');let W,H;const fit=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight};fit();addEventListener('resize',fit);
  const F=Array.from({length:46},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*2.6+1.2,v:Math.random()*0.6+0.35,w:Math.random()*6.28,s:Math.random()<0.25}));
  SNOW={cv};let last=0;
  (function f(t){requestAnimationFrame(f);if(t-last<33)return;last=t;const show=!!document.getElementById('pa')||!!document.querySelector('.album');cv.style.opacity=show?1:0;['xground','xsleigh'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display=show?'':'none'});if(!show||document.hidden)return;
    cx.clearRect(0,0,W,H);for(const p of F){p.y+=p.v;p.w+=0.02;p.x+=Math.sin(p.w)*0.4;if(p.y>H+8){p.y=-8;p.x=Math.random()*W}
      cx.globalAlpha=0.85;cx.fillStyle='#fff';if(p.s){cx.font=(p.r*5)+'px serif';cx.fillText('❄',p.x,p.y)}else{cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill()}}cx.globalAlpha=1})(0)}
(function(){const st=document.createElement('style');st.textContent=`.xlights{position:relative;height:38px;margin:-6px -4px 4px;pointer-events:none}
.xlights .xwire{position:absolute;left:0;right:0;top:0;width:100%;height:30px}
.xlights i{position:absolute;width:11px;height:16px;border-radius:50% 50% 45% 45%;background:var(--c);box-shadow:0 0 10px 3px var(--c);animation:xtw 1.6s ease-in-out infinite}
.xlights i:before{content:'';position:absolute;left:3px;top:-4px;width:5px;height:5px;background:#3b4a3f;border-radius:1px}
@keyframes xtw{0%,100%{opacity:1;filter:brightness(1.2)}50%{opacity:.35;filter:brightness(.7);box-shadow:0 0 2px 0 var(--c)}}
.xban{display:flex;align-items:center;gap:12px;margin:12px 0;padding:12px 14px;border-radius:20px;color:#fff;background:linear-gradient(135deg,#c43b3b,#e5484d 55%,#2f8f5b);box-shadow:0 6px 0 #8f2424,0 14px 30px #0004;position:relative;overflow:hidden}
.xban:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(45deg,#ffffff10 0 10px,transparent 10px 20px);pointer-events:none}
#xground{position:fixed;left:0;right:0;bottom:0;height:46px;z-index:0;pointer-events:none}#xground svg{width:100%;height:100%;display:block}
#xsleigh{position:fixed;top:70px;left:-220px;z-index:0;pointer-events:none;animation:sleigh 26s linear infinite;animation-delay:3s}
@keyframes sleigh{0%{transform:translate(0,0)}22%{transform:translate(calc(100vw + 440px),-40px)}100%{transform:translate(calc(100vw + 440px),-40px)}}
.advg{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.adv{aspect-ratio:1;border-radius:12px;border:0;font-family:'Baloo 2';font-weight:800;font-size:20px;color:#fff;background:linear-gradient(135deg,#c43b3b,#e5484d);box-shadow:0 3px 0 #8f2424}
.adv:nth-child(3n){background:linear-gradient(135deg,#2f8f5b,#3ddc97);box-shadow:0 3px 0 #1d6b42}.adv:nth-child(4n){background:linear-gradient(135deg,#5b3fd6,#7b5cff);box-shadow:0 3px 0 #3d2a9a}
.adv.op{background:#fff4d6;color:#d99a00;box-shadow:0 3px 0 #f2d27a}.adv.past{opacity:.45}.adv.today{outline:4px solid #ffd23f;animation:advp 1s ease-in-out infinite;cursor:pointer}.adv.pop{animation:pop .5s}
@keyframes advp{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
.xban .xtree{font-size:38px;animation:xsw 2.4s ease-in-out infinite;display:inline-block}
@keyframes xsw{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg) scale(1.06)}}`;document.head.appendChild(st)})();

(function(){const st=document.createElement('style');st.textContent=`.race{margin-top:14px;background:#ffffff14;border:2px solid #ffffff26;border-radius:20px;padding:12px 14px}
.race .rtitle{font-family:'Baloo 2';font-size:19px;font-weight:800;margin-bottom:6px}
.rrow{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:15px}.rrow.me b{color:#ffd23f}.rpos{width:26px;text-align:center;font-weight:800}
.rbar{flex:1;height:12px;border-radius:7px;background:#ffffff22;overflow:hidden}.rbar i{display:block;height:100%;background:linear-gradient(90deg,#ff7ab6,#ffd23f);border-radius:7px}.rn{font-weight:800;font-size:13px;opacity:.85;width:48px;text-align:right}
.atabs{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.atabs button{border:0;border-radius:14px;padding:9px 14px;font-weight:800;background:#ffffff1c;color:#fff;font-family:inherit;font-size:14px;cursor:pointer}.atabs button.on{background:#fff;color:#5b3fd6}
.cmpbox{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}.cmpbox div{background:#fff;color:var(--ink);border-radius:16px;padding:10px;text-align:center;font-size:12px;font-weight:700}.cmpbox b{display:block;font-family:'Baloo 2';font-size:26px;color:#5b3fd6}
.stk{cursor:pointer;transition:transform .15s}.stk:active{transform:scale(.94)}.stk.ghost svg{filter:grayscale(1);opacity:.45}
.stk .who{position:absolute;left:4px;top:4px;display:flex;gap:2px}.stk .who i{font-style:normal;font-size:10px;font-weight:800;color:#fff;border-radius:8px;padding:1px 5px}.stk .who .me{background:#16935f}.stk .who .fr{background:#ff7a59}
.stk.rare{animation:shine 2.6s ease-in-out infinite}@keyframes shine{0%,100%{box-shadow:0 0 0 3px #ffc23d}50%{box-shadow:0 0 0 3px #ffe27a,0 0 18px 4px #ffd23f88}}`;document.head.appendChild(st)})();

/* ---------- aviso de bienvenida a los mini bebés ---------- */
function babyIntro(){if(S.babyIntro||window.OFFLINE||(API.me&&API.me.user&&API.me.user.role==='admin'))return;S.babyIntro=1;Store.saveState(S);const cur=curSeason();const mine=Object.keys(S.stickers).filter(k=>parseStk(k));
  const show=(mine.length?mine:seasonStickers(cur.id)).slice(0,5);
  const m=document.createElement('div');m.className='modal';m.style.zIndex=70;
  m.innerHTML=`<div class="card" style="text-align:center;max-width:440px;animation:pop .5s cubic-bezier(.2,1.6,.4,1)"><div style="font-size:15px;font-weight:800;color:#ff5d8f;letter-spacing:1px">¡NOVEDAD!</div>
   <h3 style="font-family:'Baloo 2';font-size:30px;margin:2px 0 6px;line-height:1.1">¡Llegan los mini bebés a la app!</h3>
   <div style="display:flex;justify-content:center;gap:2px;margin:8px 0">${show.map((k,i)=>`<span style="display:inline-block;animation:wob 1.4s ease-in-out ${i*0.15}s infinite">${baby(k,70)}</span>`).join('')}</div>
   <p style="font-weight:700;color:var(--muted);line-height:1.45;margin:6px 0">Ahora tus cromos son mini bebés. Cada uno es distinto y ¡nunca te saldrá uno repetido! En cada temporada llegan ${PER_SEASON} nuevos con sus accesorios: ahora los de <b>${cur.name} ${cur.ico}</b>. Los dorados ✦ son los más difíciles.</p>
   ${mine.length?`<div class="reward" style="justify-content:center">🎁 Ya tienes ${mine.length} bebés en tu álbum</div>`:''}
   <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="biok">¡A jugar!</button><button class="btn green" style="flex:1" id="bialb">Ver mi álbum</button></div></div>
   <style>@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}@keyframes wob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}</style>`;
  document.body.appendChild(m);try{burst()}catch(e){}beep('win');
  m.querySelector('#biok').onclick=()=>m.remove();m.querySelector('#bialb').onclick=()=>{m.remove();album()}}

/* ===================== modo amigas en directo ===================== */
const LIVE={on:false,since:0,friends:[],duel:null,pending:null,t:null};
const EMOS=['👋','😂','😍','🥳','🔥','⭐','💪','😜','🎄','🦄','👏','😱'];
function liveStart(){if(LIVE.on||window.OFFLINE||!API.me||API.me.user.role!=='student')return;LIVE.on=true;livePing(true)}
async function livePing(first){clearTimeout(LIVE.t);
  try{const r=await API.send('/api/live','POST',{action:'ping',student:API.sid,since:first?1e12:LIVE.since,chatSince:(window.CHAT&&CHAT.last)||0});
    if(first)LIVE.since=r.last;LIVE.friends=r.friends||[];for(const m of r.msgs||[]){LIVE.since=Math.max(LIVE.since,m.id);liveMsg(m)}liveBar();try{tradeHandle(r.trades)}catch(e){console.error(e)};try{xmasPing(r)}catch(e){console.error(e)}}catch(e){}
  LIVE.t=setTimeout(livePing,LIVE.duel||LIVE.pending?1200:document.hidden?15000:4000)}
document.addEventListener('visibilitychange',()=>{if(LIVE.on&&!document.hidden)livePing()});
const fname=id=>{const f=LIVE.friends.find(x=>x.id===id);return f?f.name:'Tu amiga'};
const liveSend=(to,kind,data)=>API.send('/api/live','POST',{action:'send',student:API.sid,to,kind,data}).catch(e=>toast(e.message));
function liveBar(){let b=document.getElementById('livebar');if(!b){b=document.createElement('div');b.id='livebar';document.body.appendChild(b)}
  const hide=(typeof Z!=='undefined'&&Z)||LIVE.duel||!document.getElementById('pa')&&!document.querySelector('.album');b.style.display=hide||!LIVE.friends.length?'none':'';
  b.innerHTML=LIVE.friends.map(f=>`<button data-f="${f.id}" class="${f.online?'on':''}"><span class="dot"></span>${esc(f.name)}${f.online?' está conectada':' no está'}</button>`).join('');
  b.querySelectorAll('button').forEach(x=>x.onclick=()=>friendPanel(+x.dataset.f))}
function friendPanel(fid){const f=LIVE.friends.find(x=>x.id===fid);if(!f)return;const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="text-align:center;max-width:430px"><div style="font-size:44px">${f.online?'🟢':'⚪'}</div><h3 style="font-family:'Baloo 2';font-size:26px;margin:2px 0">${esc(f.name)}</h3>
  ${f.online?`<p class="muted" style="font-weight:700;margin:0 0 10px">¡Está conectada ahora! Mándale algo o rétala.</p>
   <div class="emog">${EMOS.map(e=>`<button data-e="${e}">${e}</button>`).join('')}</div>
   <div class="row" style="gap:10px;margin-top:12px"><button class="btn" style="flex:1;background:#ff7a59;box-shadow:0 5px 0 #d9573a" id="fbz">📳 Vibrar</button><button class="btn green" style="flex:1" id="fdl">⚔️ Retar a un duelo</button></div>`
   :`<p class="muted" style="font-weight:700">Ahora no está conectada${f.seen?' (la última vez '+rel(f.seen)+')':''}. Cuando entre en la app verás el punto verde arriba.</p>`}
  <button class="btn ghost" style="width:100%;margin-top:10px;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="fx">Cerrar</button></div>`;
  document.body.appendChild(m);m.querySelector('#fx').onclick=()=>m.remove();
  m.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{liveSend(fid,'emoji',{e:b.dataset.e});floatEmo(b.dataset.e,'Para '+f.name);b.classList.add('sent');setTimeout(()=>b.classList.remove('sent'),400)});
  const bz=m.querySelector('#fbz');if(bz)bz.onclick=()=>{liveSend(fid,'buzz',{});toast('¡Has hecho vibrar a '+f.name+'!');bz.disabled=true;setTimeout(()=>bz.disabled=false,3000)};
  const dl=m.querySelector('#fdl');if(dl)dl.onclick=()=>{m.remove();duelInvite(fid)}}
function floatEmo(e,label){const d=document.createElement('div');d.className='femo';d.innerHTML=`<span>${e}</span><small>${esc(label||'')}</small>`;d.style.left=(20+Math.random()*60)+'%';document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
function liveMsg(m){const who=fname(m.from_sid),d=m.data||{};
  if(m.kind==='emoji'){floatEmo(d.e||'👋',who);beep(true)}
  else if(m.kind==='buzz'){try{navigator.vibrate&&navigator.vibrate([250,120,250,120,350])}catch(e){}document.body.classList.add('shake');setTimeout(()=>document.body.classList.remove('shake'),900);toast('📳 ¡'+who+' te ha hecho vibrar!');beep(true)}
  else if(m.kind==='invite'){if(Date.now()-m.ts>45000)return;duelOffer(m.from_sid,d)}
  else if(m.kind==='accept'){if(LIVE.pending&&LIVE.pending.id===d.id){const p=LIVE.pending;LIVE.pending=null;document.querySelectorAll('.modal.dwait').forEach(x=>x.remove());duelStart(p.id,m.from_sid,p.qs)}}
  else if(m.kind==='decline'){if(LIVE.pending&&LIVE.pending.id===d.id){LIVE.pending=null;document.querySelectorAll('.modal.dwait').forEach(x=>x.remove());toast(who+' ahora no puede jugar')}}
  else if(m.kind==='ans'){const D=LIVE.duel;if(D&&D.id===d.id){D.opp[d.i]=!!d.ok;D.oppMs+=Number(d.ms)||0;duelLanes();if(D.opp.filter(x=>x!==undefined).length>=D.qs.length){D.oppDone=true;if(D.myDone)duelEnd()}}}
  else if(m.kind==='quit'){const D=LIVE.duel;if(D&&D.id===d.id){D.oppQuit=true;D.oppDone=true;toast(who+' ha salido del duelo');if(D.myDone)duelEnd()}}}
// ---------- duelo de preguntas ----------
function duelQs(n=8){const out=[],seen=new Set();const ids=ALL.map(s=>s.id);
  for(let k=0;k<120&&out.length<n;k++){const id=pick(ids);let q;try{q=makeAny(id,new Set())}catch(e){continue}
    if(!q||!Array.isArray(q.options)||q.options.length<2||q.answer==null||!q.options.includes(q.answer))continue;const key=q.text+'|'+q.answer;if(seen.has(key))continue;seen.add(key);
    out.push({skill:id,sname:SKM[id]?SKM[id].name:'',text:q.text,vis:q.vis&&q.vis.length<9000?q.vis:'',options:q.options,answer:q.answer})}
  return out}
function duelInvite(fid){const qs=duelQs();if(qs.length<4){toast('No hay preguntas suficientes para el duelo');return}const id='d'+Date.now()+Math.random().toString(36).slice(2,6);
  LIVE.pending={id,to:fid,qs};liveSend(fid,'invite',{id,qs});livePing();
  const m=document.createElement('div');m.className='modal dwait';m.innerHTML=`<div class="card" style="text-align:center"><div style="font-size:54px;animation:wob 1s infinite">⚔️</div><h3 style="font-family:'Baloo 2';font-size:24px;margin:4px 0">Esperando a ${esc(fname(fid))}…</h3><p class="muted" style="font-weight:700">Le ha llegado tu reto. Cuando acepte, empezáis a la vez.</p><button class="btn ghost" style="width:100%;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="dwx">Cancelar</button></div><style>@keyframes wob{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(10deg) scale(1.1)}}</style>`;
  document.body.appendChild(m);m.querySelector('#dwx').onclick=()=>{LIVE.pending=null;m.remove()};
  setTimeout(()=>{if(LIVE.pending&&LIVE.pending.id===id){LIVE.pending=null;m.remove();toast(fname(fid)+' no ha contestado')}},45000)}
function duelOffer(fid,d){if(LIVE.duel)return liveSend(fid,'decline',{id:d.id});const who=fname(fid);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}beep(true);
  const m=document.createElement('div');m.className='modal';m.style.zIndex=80;m.innerHTML=`<div class="card" style="text-align:center;max-width:420px"><div style="font-size:60px">⚔️</div><h3 style="font-family:'Baloo 2';font-size:26px;margin:4px 0">¡${esc(who)} te reta a un duelo!</h3><p class="muted" style="font-weight:700">${d.qs.length} preguntas. Gana quien acierte más (y si empatáis, la más rápida).</p>
   <div class="row" style="gap:10px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="dno">Ahora no</button><button class="btn green" style="flex:1" id="dsi">¡Acepto!</button></div></div>`;
  document.body.appendChild(m);const t=setTimeout(()=>m.remove(),40000);
  m.querySelector('#dno').onclick=()=>{clearTimeout(t);m.remove();liveSend(fid,'decline',{id:d.id})};
  m.querySelector('#dsi').onclick=()=>{clearTimeout(t);m.remove();if(typeof Z!=='undefined'&&Z)Z=null;liveSend(fid,'accept',{id:d.id});duelStart(d.id,fid,d.qs)}}
function duelStart(id,fid,qs){LIVE.duel={id,fid,qs,i:0,my:[],myMs:0,opp:[],oppMs:0,myDone:false,oppDone:false,t0:0};livePing();duelQ()}
function duelLanes(){const D=LIVE.duel,el=document.getElementById('lanes');if(!D||!el)return;const lane=(name,arr,me)=>{const sc=arr.filter(x=>x).length;return `<div class="lane ${me?'me':''}"><b>${esc(name)}</b><div class="ldots">${D.qs.map((_,j)=>`<i class="${arr[j]===true?'ok':arr[j]===false?'ko':''}"></i>`).join('')}</div><span class="lsc">${sc}</span></div>`};
  el.innerHTML=lane(S.name||'Tú',D.my,true)+lane(fname(D.fid),D.opp,false)}
function duelQ(){const D=LIVE.duel;if(!D)return;if(D.i>=D.qs.length){D.myDone=true;if(D.oppDone)return duelEnd();
    $app.innerHTML=`<div class="card" style="text-align:center;margin-top:20px"><div id="lanes" class="lanes"></div><div style="font-size:50px;margin-top:10px">⏳</div><h3 style="font-family:'Baloo 2';font-size:24px">¡Has terminado! Esperando a ${esc(fname(D.fid))}…</h3>${emoBar()}</div>`;duelLanes();bindEmoBar();
    setTimeout(()=>{if(LIVE.duel===D&&!D.ended){D.oppDone=true;duelEnd()}},70000);return}
  const q=D.qs[D.i];D.t0=Date.now();
  $app.innerHTML=`<div class="qtop"><button class="xbtn" id="dquit">✕</button><div style="flex:1;font-weight:800;text-align:center">⚔️ Duelo · ${D.i+1}/${D.qs.length}</div></div><div id="lanes" class="lanes"></div>
   <div class="card qcard"><span class="qtag" style="background:#ff7a59">${esc(q.sname)}</span><div class="qtext">${q.text}</div>${q.vis?`<div class="qvis">${q.vis}</div>`:''}<div class="opts ${q.options.some(o=>String(o).length>26)?'one':''}">${q.options.map(o=>`<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>${emoBar()}`;
  duelLanes();bindEmoBar();
  document.getElementById('dquit').onclick=()=>{if(!confirmBox('¿Salir del duelo?'))return;liveSend(D.fid,'quit',{id:D.id});LIVE.duel=null;home()};
  $app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(D.lock)return;D.lock=true;const ok=b.dataset.o===String(q.answer),ms=Date.now()-D.t0;
    $app.querySelectorAll('.opt').forEach(x=>{if(x.dataset.o===String(q.answer))x.classList.add('right');else if(x===b)x.classList.add('wrong')});
    D.my[D.i]=ok;D.myMs+=ms;beep(ok);try{record({skill:q.skill},ok)}catch(e){}duelLanes();liveSend(D.fid,'ans',{id:D.id,i:D.i,ok,ms});
    setTimeout(()=>{D.lock=false;D.i++;duelQ()},ok?700:1300)})}
function emoBar(){return `<div class="emobar">${EMOS.slice(0,6).map(e=>`<button data-e="${e}">${e}</button>`).join('')}</div>`}
function bindEmoBar(){const D=LIVE.duel;$app.querySelectorAll('.emobar [data-e]').forEach(b=>b.onclick=()=>{if(D)liveSend(D.fid,'emoji',{e:b.dataset.e});floatEmo(b.dataset.e,'')})}
function duelEnd(){const D=LIVE.duel;if(!D||D.ended)return;D.ended=true;const a=D.my.filter(x=>x).length,b=D.opp.filter(x=>x).length,on=fname(D.fid);
  const win=D.oppQuit||a>b||(a===b&&D.myMs<D.oppMs&&D.opp.length===D.qs.length),tie=!D.oppQuit&&a===b&&D.myMs===D.oppMs;const gems=win?20:tie?12:8;S.gems+=gems;S.duels=S.duels||{w:0,l:0};if(win)S.duels.w++;else if(!tie)S.duels.l++;Store.saveState(S);
  LIVE.duel=null;
  $app.innerHTML=`<div class="card result"><div style="font-size:70px">${win?'🏆':tie?'🤝':'💪'}</div><h2 style="font-size:32px">${win?'¡Has ganado el duelo!':tie?'¡Empate!':'¡Buen duelo!'}</h2>
   <div class="stats3"><div><b>${a}/${D.qs.length}</b>${esc(S.name||'Tú')}</div><div><b>${b}/${D.qs.length}</b>${esc(on)}</div><div><b>+${gems}</b>gemas</div></div>
   <p class="muted" style="font-weight:700">${D.oppQuit?on+' salió del duelo.':win?'¡Acertaste más'+(a===b?' y más rápido':'')+'!':tie?'Mismos aciertos y mismo tiempo.':on+' ganó esta vez. ¡Pide la revancha!'} · Duelos ganados: ${S.duels.w}</p>
   <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="dh">A la base</button><button class="btn" style="flex:1" id="dr">⚔️ Revancha</button></div></div>`;
  beep('win');if(win)try{burst()}catch(e){}
  document.getElementById('dh').onclick=home;document.getElementById('dr').onclick=()=>{home();duelInvite(D.fid)}}
(function(){const st=document.createElement('style');st.textContent=`#livebar{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:40;display:flex;gap:6px}
#livebar button{border:0;border-radius:20px;padding:6px 12px 6px 10px;font:800 13px inherit;font-family:inherit;background:#1d1b3add;color:#fff;box-shadow:0 4px 14px #0005;display:flex;align-items:center;gap:6px;cursor:pointer;backdrop-filter:blur(6px)}
#livebar .dot{width:10px;height:10px;border-radius:50%;background:#9b97b8}#livebar .on .dot{background:#3ddc97;box-shadow:0 0 0 0 #3ddc97;animation:lpulse 1.6s infinite}
@keyframes lpulse{0%{box-shadow:0 0 0 0 #3ddc97aa}100%{box-shadow:0 0 0 10px #3ddc9700}}
.emog{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.emog button,.emobar button{font-size:28px;border:0;background:#f3f1ff;border-radius:14px;padding:6px 0;cursor:pointer;transition:transform .15s}.emog button:active,.emog button.sent{transform:scale(1.3)}
.emobar{display:flex;justify-content:center;gap:8px;margin-top:12px}.emobar button{font-size:24px;width:46px;background:#ffffff22}
.femo{position:fixed;bottom:60px;z-index:120;pointer-events:none;text-align:center;animation:femo 2.6s ease-out forwards}.femo span{font-size:76px;display:block}.femo small{font-weight:800;color:#fff;background:#1d1b3acc;border-radius:10px;padding:2px 8px}
@keyframes femo{0%{transform:translateY(40px) scale(.3);opacity:0}15%{transform:translateY(0) scale(1.15);opacity:1}100%{transform:translateY(-55vh) scale(1);opacity:0}}
body.shake{animation:shk .12s linear 7}@keyframes shk{0%{transform:translate(0,0)}25%{transform:translate(-8px,3px)}50%{transform:translate(7px,-3px)}75%{transform:translate(-5px,-2px)}100%{transform:translate(0,0)}}
.lanes{display:flex;flex-direction:column;gap:6px;margin:8px 0}.lane{display:flex;align-items:center;gap:8px;background:#ffffff1c;border-radius:14px;padding:6px 10px;color:#fff}.lane.me{background:#ffffff30}.card .lane{background:#f3f1ff;color:var(--ink)}
.lane b{width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ldots{flex:1;display:flex;gap:4px}.ldots i{flex:1;height:10px;border-radius:5px;background:#ffffff40}.card .ldots i{background:#e4e0fa}.ldots i.ok{background:#3ddc97!important}.ldots i.ko{background:#ff5d6d!important}.lsc{font-family:'Baloo 2';font-weight:800;font-size:20px}`;document.head.appendChild(st)})();

/* ===================== repaso espaciado (2, 4 y 7 días) ===================== */
const SRS_GAP=[2,4,7];
function srsUpdate(id,ok){if(!id)return;S.srs=S.srs||{};const d=dayNum(),x=S.srs[id];
  if(!ok){S.srs[id]={due:d+SRS_GAP[0],step:0};return}
  if(x&&d>=x.due){x.step++;if(x.step>=SRS_GAP.length)delete S.srs[id];else x.due=d+SRS_GAP[x.step]}}
function srsDue(subject){const d=dayNum();return Object.entries(S.srs||{}).filter(([id,x])=>x.due<=d&&SKM[id]&&(!subject||SKM[id].subject===subject)).map(([id])=>id)}
function buildMission(n,subject){const base=buildMissionNoSrs(n,subject);const due=srsDue(subject).sort(()=>Math.random()-0.5).slice(0,Math.min(3,Math.ceil(n/3)));
  if(!due.length)return base;return base.slice(0,Math.max(0,base.length-due.length)).concat(due).sort(()=>Math.random()-0.5)}
function afterQ(q,sk){try{addBoard(q,sk)}catch(e){}const x=S.srs&&sk&&S.srs[sk.id];if(x&&x.due<=dayNum()){const t=document.querySelector('.qtag');if(t)t.insertAdjacentHTML('afterend',' <span class="boost" style="background:#7b5cff">🔁 Repaso</span>')}}
function srsCard(){const due=srsDue(null);if(!due.length)return '';
  return `<div class="exhome" style="border-color:#7b5cff;background:#7b5cff22"><div style="font-size:34px">🔁</div><div style="flex:1;font-weight:700;font-size:15px;line-height:1.4">Hoy toca repasar <b>${due.length}</b> ${due.length===1?'cosa que fallaste':'cosas que fallaste'} hace unos días. ¡Así no se te olvidan!</div><button class="btn sm" id="srsgo" style="background:#7b5cff;box-shadow:0 4px 0 #4b2a9a">Repasar</button></div>`}

/* ===================== mi bebé mascota ===================== */
const PET_ST=[[0,'Recién nacido'],[30,'Bebé'],[80,'Gateando'],[160,'Primeros pasos'],[300,'Explorador'],[500,'Súper bebé']];
function petTick(){const p=S.pet;if(!p)return null;const h=(Date.now()-(p.last||Date.now()))/3600000;if(h>0.25){p.food=Math.max(0,(p.food??80)-h*1.2);p.last=Date.now()}return p}
function petStage(p){let i=0;PET_ST.forEach(([v],j)=>{if((p.love||0)>=v)i=j});return i}
function petFeed(ok){const p=S.pet;if(!p||!ok)return;petTick();p.food=Math.min(100,(p.food||0)+2);p.love=(p.love||0)+1}
function petMission(){const p=S.pet;if(!p)return;petTick();p.food=Math.min(100,(p.food||0)+8);p.love=(p.love||0)+3}
function petCard(){const p=petTick();
  if(!p)return `<div class="card petc"><div style="font-size:44px">🍼</div><div style="flex:1"><b style="font-family:'Baloo 2';font-size:20px">¡Adopta un mini bebé!</b><div class="muted" style="font-weight:700;font-size:14px">Elige uno de tu álbum. Crece y está feliz cuando practicas.</div></div><button class="btn sm green" id="petad">Adoptar</button></div>`;
  const st=petStage(p),f=Math.round(p.food),mood=f>=70?['💖','¡Qué feliz estoy! Vamos a aprender juntas.']:f>=30?['🙂','¿Hacemos una misión? ¡Me encanta aprender contigo!']:['😢','¡Tengo hambre! Haz una misión para darme de comer 🍼'];
  const nx=PET_ST[st+1];const sz=86+st*9;
  return `<div class="card petc"><div class="petbox" id="petbox"><span class="petbub">${mood[0]}</span>${baby(p.k,sz)}</div><div style="flex:1;min-width:0">
   <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font-family:'Baloo 2';font-size:22px">${esc(p.name)}</b><span style="font-size:12px;font-weight:800;color:#8a6400">⭐ ${PET_ST[st][1]}</span></div>
   <div class="petsay">${mood[1]}</div>
   <div style="font-size:12px;font-weight:800;margin-top:6px;color:var(--muted)">🍼 Comida</div><div class="petbar"><i style="width:${f}%;background:${f>=70?'#3ddc97':f>=30?'#ffc23d':'#ff5d6d'}"></i></div>
   ${nx?`<div style="font-size:12px;font-weight:800;margin-top:4px;color:var(--muted)">💗 Crece: ${p.love||0}/${nx[0]} para «${nx[1]}»</div><div class="petbar"><i style="width:${Math.min(100,(p.love||0)/nx[0]*100)}%;background:#ff7ab6"></i></div>`:''}
   <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" id="petbib" style="background:#ff7ab6;box-shadow:0 4px 0 #d94f8f">🍼 Biberón · 10💎</button><button class="btn sm ghost" style="background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff" id="petch">Cambiar</button></div></div></div>`}
function bindPet(){const ad=document.getElementById('petad'),ch=document.getElementById('petch');if(ad)ad.onclick=petPick;if(ch)ch.onclick=petPick;
  const bb=document.getElementById('petbib');if(bb)bb.onclick=()=>{if(S.gems<10)return toast('Te faltan gemas. ¡Haz una misión!');petTick();if(S.pet.food>=98)return toast(S.pet.name+' ya está lleno');S.gems-=10;S.pet.food=Math.min(100,S.pet.food+35);S.pet.love=(S.pet.love||0)+2;Store.saveState(S);beep(true);home()};
  const bx=document.getElementById('petbox');if(bx)bx.onclick=()=>{bx.classList.remove('jump');void bx.offsetWidth;bx.classList.add('jump');for(let i=0;i<5;i++){const h=document.createElement('span');h.className='heart';h.textContent=['💖','💗','✨','💕'][i%4];h.style.left=(20+Math.random()*60)+'%';h.style.animationDelay=(i*0.08)+'s';bx.appendChild(h);setTimeout(()=>h.remove(),1300)}beep(true)}}
function petPick(){const mine=Object.keys(S.stickers).filter(k=>parseStk(k));if(!mine.length)return toast('Primero consigue algún bebé haciendo misiones');
  const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card" style="max-width:460px;text-align:center"><h3 style="font-family:'Baloo 2';font-size:24px;margin:0 0 6px">Elige tu bebé</h3><div class="pickg">${mine.map(k=>`<button data-k="${k}">${baby(k,58)}</button>`).join('')}</div>
   <input id="petn" placeholder="Ponle nombre" maxlength="14" style="width:100%;margin-top:10px;padding:12px;border-radius:14px;border:2px solid #e4e0fa;font:700 16px inherit;font-family:inherit">
   <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="pex">Cancelar</button><button class="btn green" style="flex:1" id="pok">¡Adoptar!</button></div></div>`;
  document.body.appendChild(m);let sel=S.pet?S.pet.k:mine[0];const mark=()=>m.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===sel));mark();
  const ni=m.querySelector('#petn');ni.value=S.pet?S.pet.name:stickerName(sel);
  m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{sel=b.dataset.k;if(!S.pet||ni.value===stickerName(S.pet.k))ni.value=stickerName(sel);mark()});
  m.querySelector('#pex').onclick=()=>m.remove();
  m.querySelector('#pok').onclick=()=>{const keep=S.pet?{food:S.pet.food,love:S.pet.love}:{food:80,love:0};S.pet=Object.assign({k:sel,name:(ni.value||stickerName(sel)).trim().slice(0,14),last:Date.now(),born:Date.now()},keep);Store.saveState(S);m.remove();beep('win');try{burst()}catch(e){}home()}}

/* ===================== intercambio de bebés ===================== */
const TRADE_SEEN=new Set();
async function tradeAct(body){return API.send('/api/live','POST',Object.assign({student:API.sid},body))}
function tradeHandle(list){for(const t of list||[]){
  if(t.to_sid===API.sid&&t.status==='pending'&&!TRADE_SEEN.has(t.id)){TRADE_SEEN.add(t.id);tradeOffer(t)}
  else if(t.from_sid===API.sid&&t.status!=='pending'&&!t.applied_from&&!TRADE_SEEN.has('a'+t.id)){TRADE_SEEN.add('a'+t.id);const who=fname(t.to_sid);
    if(t.status==='accepted'){delete S.stickers[t.give];S.stickers[t.want]=1;Store.saveState(S);FRIENDS=null;toast('🔄 ¡'+who+' aceptó el cambio! Ya tienes a '+stickerName(t.want));try{burst()}catch(e){}if(document.querySelector('.album'))album()}
    else toast(who+' no quiso el cambio de '+stickerName(t.give));
    tradeAct({action:'tradeApplied',id:t.id})}}}
function tradeOffer(t){const who=fname(t.from_sid);const m=document.createElement('div');m.className='modal';m.style.zIndex=85;
  m.innerHTML=`<div class="card" style="text-align:center;max-width:430px"><div style="font-size:15px;font-weight:800;color:#ff7a59">🔄 PROPUESTA DE CAMBIO</div><h3 style="font-family:'Baloo 2';font-size:24px;margin:4px 0">${esc(who)} quiere cambiarte un bebé</h3>
   <div class="tradeb"><div>${baby(t.give,92)}<b>Te da</b><span>${stickerName(t.give)}</span></div><div style="font-size:30px">⇄</div><div>${baby(t.want,92)}<b>Le das</b><span>${stickerName(t.want)}</span></div></div>
   <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="tno">No, gracias</button><button class="btn green" style="flex:1" id="tsi">¡Trato hecho!</button></div></div>`;
  document.body.appendChild(m);beep(true);
  m.querySelector('#tno').onclick=()=>{m.remove();tradeAct({action:'tradeAnswer',id:t.id,accept:false})};
  m.querySelector('#tsi').onclick=async()=>{try{const r=await tradeAct({action:'tradeAnswer',id:t.id,accept:true});if(r.status==='accepted'){delete S.stickers[t.want];S.stickers[t.give]=1;Store.saveState(S);FRIENDS=null;m.remove();toast('🔄 ¡Cambio hecho! Ya tienes a '+stickerName(t.give));try{burst()}catch(e){}if(document.querySelector('.album'))album()}}catch(e){m.remove();toast(e.message)}}}
function tradePropose(fr){const give=Object.keys(S.stickers).filter(k=>parseStk(k)&&!fr.stickers[k]),want=Object.keys(fr.stickers).filter(k=>!S.stickers[k]);
  if(!give.length||!want.length)return toast(!want.length?fr.name+' no tiene ningún bebé que te falte':'No tienes ningún bebé que le falte a '+fr.name);
  const m=document.createElement('div');m.className='modal';let g=null,w=null;
  m.innerHTML=`<div class="card" style="max-width:480px;text-align:center"><h3 style="font-family:'Baloo 2';font-size:24px;margin:0">🔄 Proponer cambio a ${esc(fr.name)}</h3><p class="muted" style="font-weight:700;margin:4px 0 8px">Elige uno tuyo que ella no tenga y uno suyo que te falte. Los dorados ✦ solo se cambian por dorados.</p>
   <div style="text-align:left;font-weight:800">Le doy:</div><div class="pickg" id="tg">${give.map(k=>`<button data-k="${k}" class="${isRareStk(k)?'r':''}">${baby(k,52)}</button>`).join('')}</div>
   <div style="text-align:left;font-weight:800;margin-top:8px">Quiero:</div><div class="pickg" id="tw">${want.map(k=>`<button data-k="${k}" class="${isRareStk(k)?'r':''}">${baby(k,52)}</button>`).join('')}</div>
   <div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="tx">Cancelar</button><button class="btn green" style="flex:1" id="tok">Enviar propuesta</button></div></div>`;
  document.body.appendChild(m);
  m.querySelectorAll('#tg [data-k]').forEach(b=>b.onclick=()=>{g=b.dataset.k;m.querySelectorAll('#tg button').forEach(x=>x.classList.toggle('on',x===b))});
  m.querySelectorAll('#tw [data-k]').forEach(b=>b.onclick=()=>{w=b.dataset.k;m.querySelectorAll('#tw button').forEach(x=>x.classList.toggle('on',x===b))});
  m.querySelector('#tx').onclick=()=>m.remove();
  m.querySelector('#tok').onclick=async()=>{if(!g||!w)return toast('Elige los dos bebés');if(isRareStk(g)!==isRareStk(w))return toast('Los dorados solo se cambian por dorados');
    try{await Store.q;await tradeAct({action:'tradePropose',to:fr.id,give:g,want:w});m.remove();toast('Propuesta enviada a '+fr.name+'. Te avisaremos cuando conteste.')}catch(e){toast(e.message)}}}

/* ===================== crear tema desde fotos (admin) ===================== */
function photoCard(){const asigs=[...new Set(['Ciencias Sociales','Science','Inglés','Religión','Matemáticas','Lengua',...ADM.temas.map(t=>t.asignatura)])];
  return card('📷 Crear tema desde fotos',`<p class="muted" style="font-size:13px;margin:0 0 8px">Haz fotos de la ficha o de las páginas del libro (hasta 4). La IA saca las preguntas solo de lo que sale en las fotos; tú las revisas antes de guardarlas.</p>
   <div style="display:grid;gap:8px"><select id="ph_as" style="padding:10px;border-radius:12px;border:2px solid #e4e0fa;font:700 15px inherit;font-family:inherit">${asigs.map(a=>`<option>${esc(a)}</option>`).join('')}</select>
   <input id="ph_ti" placeholder="Título (opcional), p. ej. «Unit 3 · Animals»" style="padding:10px;border-radius:12px;border:2px solid #e4e0fa;font:600 15px inherit;font-family:inherit">
   <input id="ph_f" type="file" accept="image/*" multiple style="font-weight:700"><div id="ph_prev" style="display:flex;gap:6px;flex-wrap:wrap"></div>
   <button class="btn sm green" id="ph_go">✨ Crear preguntas con IA</button><div id="ph_out"></div></div>`)}
async function shrink(file){const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=URL.createObjectURL(file)});const mx=1600,sc=Math.min(1,mx/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.82)}
function bindPhoto(el){const f=el.querySelector('#ph_f');if(!f)return;let imgs=[];
  f.onchange=async()=>{imgs=[];const pv=el.querySelector('#ph_prev');pv.innerHTML='';for(const x of [...f.files].slice(0,4)){const d=await shrink(x);imgs.push(d);pv.insertAdjacentHTML('beforeend',`<img src="${d}" style="height:70px;border-radius:8px">`)}};
  el.querySelector('#ph_go').onclick=async()=>{if(!imgs.length)return toast('Elige al menos una foto');const out=el.querySelector('#ph_out'),bt=el.querySelector('#ph_go');bt.disabled=true;bt.textContent='Leyendo las fotos… (hasta 1 minuto)';out.innerHTML='';
    try{const r=await API.admin('temaFromPhoto',{images:imgs,asignatura:el.querySelector('#ph_as').value,titulo:el.querySelector('#ph_ti').value});const t=r.tema;
      const show=q=>q.tipo==='mc'?`${q.p} → <b>${esc(q.r)}</b> <span class="muted">(${(q.o||[]).map(esc).join(' / ')})</span>`:q.tipo==='vf'?`${q.p} → <b>${q.r==='V'?'Verdadero':'Falso'}</b>`:q.tipo==='relacionar'?`${q.p} ${(q.pares||[]).map(p=>esc(p[0])+' ↔ '+esc(p[1])).join(' · ')}`:q.tipo==='ordenar'?`${q.p} ${(q.items||[]).map(esc).join(' → ')}`:q.tipo==='clasificar'?`${q.p} ${Object.entries(q.grupos||{}).map(([g,v])=>'<b>'+esc(g)+'</b>: '+v.map(esc).join(', ')).join(' · ')}`:q.tipo==='huecos'?esc(q.texto||''):`${q.p||''} → <b>${esc(q.r)}</b>`;
      out.innerHTML=`<div style="margin-top:8px;padding:10px;border-radius:14px;background:#f3f1ff"><b>${esc(t.titulo)}</b> · ${t.preguntas.length} preguntas<div style="font-size:13px;margin:6px 0">${t.resumen}</div>
        ${t.preguntas.map((q,i)=>`<label style="display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:6px 0;border-top:1px solid #e4e0fa"><input type="checkbox" class="phq" value="${i}" checked style="margin-top:3px"><span><span class="muted">${q.tipo}</span> · ${show(q)}</span></label>`).join('')}
        <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm green" id="ph_save" style="flex:1">Guardar y asignar a todas</button><button ${admBtn} id="ph_no">Descartar</button></div></div>`;
      out.querySelector('#ph_no').onclick=()=>out.innerHTML='';
      out.querySelector('#ph_save').onclick=()=>{const keep=[...out.querySelectorAll('.phq:checked')].map(x=>t.preguntas[+x.value]);if(!keep.length)return toast('No has dejado ninguna pregunta');t.preguntas=keep;
        run(()=>API.admin('importTemas',{temas:[t],assignTo:ADM.students.map(s=>s.id)}),'Tema guardado: les saldrá como novedad','temas')}}
    catch(e){out.innerHTML=`<p style="color:#b03434;font-weight:700">${esc(e.message)}</p>`}bt.disabled=false;bt.textContent='✨ Crear preguntas con IA'}}

(function(){const st=document.createElement('style');st.textContent=`.petc{display:flex;align-items:center;gap:12px;margin-top:14px;padding:16px}
.petbox{position:relative;cursor:pointer;flex:none;animation:petb 2.4s ease-in-out infinite}.petbox.jump{animation:petj .5s}.petbub{position:absolute;right:-4px;top:-2px;font-size:22px;z-index:2}
@keyframes petb{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes petj{0%{transform:scale(1)}40%{transform:scale(1.15) translateY(-10px)}100%{transform:scale(1)}}
.petbox .heart{position:absolute;bottom:40%;font-size:20px;animation:hrt 1.3s ease-out forwards;pointer-events:none}@keyframes hrt{from{transform:translateY(0);opacity:1}to{transform:translateY(-70px);opacity:0}}
.petsay{background:#f3f1ff;border-radius:12px;padding:6px 10px;font-weight:700;font-size:13px;margin-top:4px;position:relative}
.petbar{height:9px;border-radius:6px;background:#eee;overflow:hidden;margin-top:2px}.petbar i{display:block;height:100%;border-radius:6px}
.pickg{display:grid;grid-template-columns:repeat(auto-fill,minmax(60px,1fr));gap:6px;max-height:190px;overflow:auto;padding:2px}.pickg button{border:3px solid transparent;border-radius:14px;background:#f3f1ff;padding:2px;cursor:pointer}.pickg button.on{border-color:#3ddc97;background:#e3f8ef}.pickg button.r{background:#fff4d6}
.tradeb{display:flex;align-items:center;justify-content:center;gap:10px}.tradeb>div{display:flex;flex-direction:column;align-items:center;font-size:13px}.tradeb b{color:var(--muted)}`;document.head.appendChild(st)})();

/* ===================== estudiar para el examen: resumen + tarjetas ===================== */
function examTemas(ex){return examSkills(ex).map(id=>SKM[id]).filter(s=>s&&s.tema&&(s.tema.resumen||(s.tema.tarjetas||[]).length)).map(s=>s.tema)}
function examHasStudy(ex){return examTemas(ex).length>0}
function studyExam(ex){const ts=examTemas(ex);if(!ts.length)return examStudy(ex);const d=daysTo(ex);const sb=exSub(ex);
  const tot=ts.reduce((a,t)=>a+(t.tarjetas||[]).length,0);
  $app.innerHTML=header('Estudiar')+`<div class="sthero" style="background:linear-gradient(135deg,${sb.hex},#7b5cff)"><div style="font-size:42px">📚</div><div style="flex:1"><div style="font-weight:800;font-size:13px;opacity:.9">${d===null?'Examen':'Examen '+inDays(d)}</div><div style="font-family:'Baloo 2';font-weight:800;font-size:22px;line-height:1.1">${esc(ex.asignatura)}: ${esc(ex.titulo)}</div></div></div>
   ${ex.nota?`<div class="notice" style="margin-top:12px">📌 ${esc(ex.nota)}</div>`:''}
   <div class="ststeps"><div><b>1</b>Lee el resumen</div><div><b>2</b>Repasa las tarjetas</div><div><b>3</b>Practica preguntas</div></div>
   ${ts.map((t,i)=>`<div class="card stcard"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:26px">📖</span><b style="font-family:'Baloo 2';font-size:19px;flex:1">${esc(t.titulo)}</b></div>
     ${t.fuente?`<div class="muted" style="font-size:12px;font-weight:700">${esc(t.fuente)}</div>`:''}
     <div class="stres">${t.resumen||''}</div>
     ${(t.tarjetas||[]).length?`<button class="btn" style="width:100%;margin-top:10px;background:#ff7ab6;box-shadow:0 5px 0 #d94f8f" data-deck="${i}">🃏 Repasar con tarjetas (${t.tarjetas.length})</button>`:''}</div>`).join('')}
   <button class="btn green" style="width:100%;margin-top:14px" id="stpr">✏️ ¡A practicar preguntas del examen!</button>`;
  document.getElementById('back').onclick=home;document.getElementById('stpr').onclick=()=>examStudy(ex);
  $app.querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>deck(ts[+b.dataset.deck],ex));window.scrollTo(0,0)}
function deck(t,ex){let q=(t.tarjetas||[]).map((c,i)=>i);q.sort(()=>Math.random()-0.5);let known=0,total=q.length,flip=false;
  const draw=()=>{if(!q.length){const k='deck_'+t.id+'_'+today();const first=!S[k];if(first){S[k]=1;S.gems+=10;Store.saveState(S)}
      $app.innerHTML=`<div class="card result"><div style="font-size:66px">🌟</div><h2>¡Has repasado todas las tarjetas!</h2><p class="muted" style="font-weight:700">${esc(t.titulo)}${first?' · +10 💎':''}</p>
       <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="dkagain">Otra vez</button><button class="btn green" style="flex:1" id="dkpr">✏️ A practicar</button></div></div>`;
      beep('win');try{burst()}catch(e){}document.getElementById('dkagain').onclick=()=>deck(t,ex);document.getElementById('dkpr').onclick=()=>ex?examStudy(ex):home();return}
    const c=t.tarjetas[q[0]];flip=false;
    $app.innerHTML=`<div class="qtop"><button class="xbtn" id="dkx">✕</button><div style="flex:1;font-weight:800;text-align:center">🃏 Tarjetas · ${known}/${total} sabidas</div></div>
     <div class="pbar" style="margin:6px 0 14px"><i style="width:${Math.round(known/total*100)}%"></i></div>
     <div class="flip" id="fc"><div class="fin"><div class="ff"><div>${c.f}</div><small>Toca para ver la respuesta</small></div><div class="fb"><div>${c.b}</div></div></div></div>
     <div class="row" id="dkb" style="gap:10px;margin-top:16px;visibility:hidden"><button class="btn" style="flex:1;background:#ffc23d;color:#5c4200;box-shadow:0 5px 0 #d9a000" id="dkno">🤔 Otra vez</button><button class="btn green" style="flex:1" id="dkok">😊 ¡Me la sé!</button></div>`;
    const fc=document.getElementById('fc');fc.onclick=()=>{flip=!flip;fc.classList.toggle('on',flip);document.getElementById('dkb').style.visibility='visible';beep(true)};
    document.getElementById('dkx').onclick=()=>ex?studyExam(ex):home();
    document.getElementById('dkok').onclick=()=>{q.shift();known++;draw()};
    document.getElementById('dkno').onclick=()=>{q.push(q.shift());draw()}};
  draw()}
// aviso grande de contenido nuevo, diciendo para qué examen es
let NEWS_SHOWN=false;
function newsModal(){if(NEWS_SHOWN||!NEWS||(API.me&&API.me.user&&API.me.user.role==='admin'))return;NEWS_SHOWN=true;
  const exFor=t=>pendingExams().find(e=>examSkills(e).includes('t_'+t.id));
  const rows=NEWS.t.map(t=>{const e=exFor(t);return `<div class="nwrow"><span>📚</span><div><b>${esc(t.titulo)}</b><div class="muted" style="font-size:13px;font-weight:700">${esc(t.asignatura||'')}${e?` · <span style="color:#e5484d">¡para el examen ${daysTo(e)===null?'':inDays(daysTo(e))}!</span>`:''}</div></div></div>`})
   .concat(NEWS.e.map(e=>`<div class="nwrow"><span>📝</span><div><b>Examen de ${esc(e.asignatura)}</b><div class="muted" style="font-size:13px;font-weight:700">${esc(e.titulo)}${daysTo(e)!==null?' · '+inDays(daysTo(e)):''}</div></div></div>`));
  const target=pendingExams().find(e=>examHasStudy(e)&&(NEWS.e.some(x=>x.id===e.id)||NEWS.t.some(t=>examSkills(e).includes('t_'+t.id))));
  const m=document.createElement('div');m.className='modal';m.style.zIndex=75;
  m.innerHTML=`<div class="card" style="text-align:center;max-width:440px;animation:pop .5s cubic-bezier(.2,1.6,.4,1)"><div style="font-size:15px;font-weight:800;color:#ff5d8f;letter-spacing:1px">📢 ¡CONTENIDO NUEVO!</div>
   <h3 style="font-family:'Baloo 2';font-size:26px;margin:4px 0 8px">Hay cosas nuevas para estudiar</h3><div style="text-align:left">${rows.join('')}</div>
   <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="nwl">Luego</button>${target?`<button class="btn green" style="flex:1" id="nwgo">📖 ¡Estudiar ahora!</button>`:`<button class="btn green" style="flex:1" id="nwok">¡Vale!</button>`}</div></div>`;
  document.body.appendChild(m);beep(true);try{burst()}catch(e){}
  m.querySelector('#nwl').onclick=()=>m.remove();
  const ok=()=>{S.seen={t:NEWS.tIds,e:NEWS.eIds};NEWS=null;Store.saveState(S);m.remove()};
  const g=m.querySelector('#nwgo');if(g)g.onclick=()=>{ok();studyExam(target)};const k=m.querySelector('#nwok');if(k)k.onclick=()=>{ok();home()}}
(function(){const st=document.createElement('style');st.textContent=`.sthero{display:flex;align-items:center;gap:12px;padding:16px;border-radius:22px;color:#fff;margin-top:6px;box-shadow:0 8px 24px #0004}
.ststeps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}.ststeps div{background:#ffffff1c;border-radius:14px;padding:8px;text-align:center;font-weight:800;font-size:12px}.ststeps b{display:block;font-family:'Baloo 2';font-size:22px;color:#ffd23f}
.stcard{margin-top:12px;padding:16px}.stres{font-size:15.5px;line-height:1.6;margin-top:8px}.stres b{color:#5b3fd6}
.flip{perspective:1200px;height:300px;cursor:pointer}.fin{position:relative;width:100%;height:100%;transition:transform .55s cubic-bezier(.3,1.4,.5,1);transform-style:preserve-3d}.flip.on .fin{transform:rotateY(180deg)}
.ff,.fb{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:26px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:22px;font-weight:800;line-height:1.45;box-shadow:0 10px 0 #0003,0 18px 40px #0004}
.ff{background:linear-gradient(135deg,#7b5cff,#4f8cff);color:#fff;font-family:'Baloo 2';font-size:25px}.ff small{font:700 13px inherit;font-family:inherit;opacity:.8;margin-top:14px}
.fb{background:#fff;color:var(--ink);transform:rotateY(180deg);font-size:18px;font-weight:700}.fb b{color:#5b3fd6}
.nwrow{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border-radius:14px;background:#f3f1ff;margin-top:6px}.nwrow>span{font-size:24px}
.pbar{height:10px;border-radius:6px;background:#ffffff22;overflow:hidden}.pbar i{display:block;height:100%;background:#3ddc97;border-radius:6px}`;document.head.appendChild(st)})();

start();
