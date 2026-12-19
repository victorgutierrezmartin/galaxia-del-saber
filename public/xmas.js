/* ===================== Vacaciones de Navidad: juegos, clasificación y chat ===================== */
(function(){
const HOLI=()=>{const d=new Date(),v=(d.getMonth()+1)*100+d.getDate();return v>=1219||v<=107};
window.HOLI=HOLI;
const isKid=()=>API.me&&API.me.user&&API.me.user.role==='student';
window.CHAT={last:0,msgs:[],unread:0,open:null};
const GAMES={calc:{name:'Cálculo relámpago',ico:'⚡',desc:'Sumas, restas y tablas: ¿cuántas resuelves en 60 segundos?',live:true,unit:'aciertos'},
  tildes:{name:'Caza tildes',ico:'🎯',desc:'Elige la palabra bien escrita lo más rápido que puedas. 60 segundos.',live:true,unit:'aciertos'},
  memory:{name:'Memory de Navidad en inglés',ico:'🧠',desc:'Empareja cada palabra en inglés con su dibujo. ¡Rápido y con pocos fallos!',live:false,unit:'puntos'},
  santa:{name:'Reparte con Papá Noel',ico:'🎅',desc:'Vuela en el trineo y toca la pantalla para soltar el regalo en la chimenea con el resultado correcto. ¡60 segundos!',live:false,unit:'regalos'}};
let BOARD=null;
async function loadBoard(){try{BOARD=(await API.send('/api/live','POST',{action:'board',student:API.sid})).rows||[]}catch(e){BOARD=BOARD||[]}return BOARD}

/* ---------- inicio en modo Navidad ---------- */
const _bp=bindProgress;
bindProgress=function(){_bp.apply(this,arguments);try{holidayHome()}catch(e){console.error(e)}};
function holidayHome(){if(!HOLI()||document.getElementById('xhub'))return;const app=$app;
  const hub=document.createElement('div');hub.id='xhub';
  const fr=(window.LIVE&&LIVE.friends||[])[0];
  hub.innerHTML=`<div class="xhub"><div class="xhtitle">🎮 Juegos de Navidad</div>
    <div class="xcount" id="xcount"></div>
    <div class="xgames">${Object.entries(GAMES).map(([k,g])=>`<button class="xg" data-g="${k}"><span>${g.ico}</span><b>${g.name}</b><small id="xgb_${k}">Tu récord: —</small></button>`).join('')}</div>
    <button class="xtreeb" id="xtree"><span>🎄</span><div><b>Mi árbol de Navidad</b><small>Decóralo con tus mini bebés</small></div></button>
    <div class="xrow"><button class="btn sm" id="xboard" style="flex:1;background:#ffd23f;color:#6b4a00;box-shadow:0 4px 0 #d9a800">🏆 Clasificación</button>
    <button class="btn sm" id="xchat" style="flex:1;background:#4cc9f0;color:#06384a;box-shadow:0 4px 0 #2a9fc2">💬 Chat${fr?' con '+esc(fr.name):''} <span class="xbadge" id="xunread" style="display:${CHAT.unread?'inline-block':'none'}">${CHAT.unread}</span></button></div></div>`;
  const anchor=app.querySelector('.goal')||app.querySelector('.hero');anchor.after(hub);const fs=document.createElement('div');fs.id='xfriend';fs.className='xfriend';const h=app.querySelector('.hero');(h||anchor).after(fs);
  hub.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>gameIntro(b.dataset.g));
  hub.querySelector('#xboard').onclick=boardView;hub.querySelector('#xtree').onclick=()=>treeView();countdown();hub.querySelector('#xchat').onclick=()=>chatView();
  // lo de estudiar, guardado abajo y plegado; los exámenes fuera
  const ex=app.querySelector('[data-exs]');if(ex)ex.closest('.exhome').remove();
  const det=document.createElement('details');det.className='xrep';det.innerHTML='<summary>📚 Repasar (si te apetece)</summary><div class="xrepin"></div>';
  const inn=det.querySelector('.xrepin');
  [app.querySelector('#tipgo')&&app.querySelector('#tipgo').closest('.exhome'),app.querySelector('#srsgo')&&app.querySelector('#srsgo').closest('.exhome'),
   [...app.querySelectorAll('.card')].find(c=>c.innerText.includes('¿Cómo voy?')),app.querySelector('.mission'),app.querySelector('.quests')].filter(Boolean).forEach(e=>inn.appendChild(e));
  const t4=app.querySelector('.tiles4');if(t4)t4.before(det);else app.appendChild(det);
  friendStrip();hello();xmasGift();loadBoard().then(()=>{for(const k in GAMES){const r=(BOARD||[]).find(x=>x.game===k&&x.student_id===API.sid);const el=document.getElementById('xgb_'+k);if(el)el.textContent=r?'Tu récord: '+r.best:'¡Estrena récord!'}})}
function hello(){if(!isKid()||S.xmasHello)return;if(document.querySelector('.modal')||!document.getElementById('pa')){setTimeout(hello,1500);return}S.xmasHello=1;Store.saveState(S);
  const m=document.createElement('div');m.className='modal';m.style.zIndex=90;
  m.innerHTML=`<div class="card" style="text-align:center;max-width:440px;animation:pop .5s cubic-bezier(.2,1.6,.4,1)"><div style="font-size:64px">🎄🎅🎁</div>
   <h3 style="font-family:'Baloo 2';font-size:30px;margin:4px 0;line-height:1.1">¡Bien hecho, chicas!</h3>
   <p style="font-weight:800;color:#c43b3b;margin:2px 0 8px">¡Llega el modo Navidad!</p>
   <p style="font-weight:700;color:var(--muted);line-height:1.5">Habéis trabajado muy bien y por eso ahora tenéis <b>juegos</b>, <b>clasificación</b> y un <b>chat</b> para hablar entre vosotras. Los exámenes descansan hasta después de Reyes. Si os apetece repasar, está todo abajo en «Repasar».</p>
   <button class="btn green" style="width:100%;margin-top:8px" id="hiok">¡A jugar! 🎮</button></div><style>@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}</style>`;
  document.body.appendChild(m);beep('win');try{burst()}catch(e){}m.querySelector('#hiok').onclick=()=>m.remove()}

/* ---------- motor de juegos ---------- */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const TW=[['árbol','arbol'],['lápiz','lapiz'],['camión','camion'],['canción','cancion'],['música','musica'],['pájaro','pajaro'],['fácil','facil'],['azúcar','azucar'],['teléfono','telefono'],['sofá','sofa'],['ratón','raton'],['jamás','jamas'],['también','tambien'],['número','numero'],['médico','medico'],['plátano','platano'],['murciélago','murcielago'],['césped','cesped'],['turrón','turron'],['belén','belen'],['café','cafe'],['bebé','bebe'],['ángel','angel'],['corazón','corazon'],['regalo','regaló'],['estrella','estrélla'],['casa','cása'],['mesa','mésa'],['perro','pérro'],['reloj','relój'],['ciudad','ciudád'],['joven','jóven'],['examen','exámen'],['dibujo','dibújo'],['Navidad','Navidád'],['nieve','niéve'],['muñeco','múñeco'],['trineo','tríneo'],['reno','réno'],['villancico','villancíco'],['fiesta','fiésta'],['camino','camíno'],['amigo','amígo'],['libro','líbro'],['ratón','rátón'],['pájaro','pajáro'],['música','musicá'],['lámpara','lampara'],['brújula','brujula'],['América','America']];
const MEM=[['tree','🎄'],['star','⭐'],['present','🎁'],['snowman','⛄'],['bell','🔔'],['candle','🕯️'],['sock','🧦'],['cookie','🍪'],['reindeer','🦌'],['snowflake','❄️'],['hat','🎩'],['gloves','🧤'],['scarf','🧣'],['candy cane','🍬'],['angel','👼'],['sleigh','🛷']];
function calcQ(R){const t=R();if(t<0.38){const a=10+Math.floor(R()*80),b=5+Math.floor(R()*(99-a));return [`${a} + ${b}`,a+b]}
  if(t<0.7){const a=20+Math.floor(R()*80),b=3+Math.floor(R()*(a-2));return [`${a} − ${b}`,a-b]}const a=2+Math.floor(R()*9),b=2+Math.floor(R()*9);return [`${a} × ${b}`,a*b]}
function tildeQ(R){const p=TW[Math.floor(R()*TW.length)];return R()<0.5?[p[0],p[1],0]:[p[1],p[0],1]}
function gameIntro(g){const G=GAMES[g];const fr=(LIVE.friends||[]).find(f=>f.online);
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="text-align:center;max-width:420px"><div style="font-size:60px">${G.ico}</div><h3 style="font-family:'Baloo 2';font-size:26px;margin:2px 0">${G.name}</h3><p class="muted" style="font-weight:700">${G.desc}</p>
   <button class="btn green" style="width:100%" id="gsolo">▶️ Jugar</button>
   ${G.live?(fr?`<button class="btn" style="width:100%;margin-top:8px;background:#ff7a59;box-shadow:0 5px 0 #d9573a" id="glive">⚔️ Contra ${esc(fr.name)} en directo</button>`:`<p class="muted" style="font-size:13px;font-weight:700;margin:8px 0 0">Cuando tu amiga esté conectada podréis jugar a la vez. Mientras, ¡bate su récord en la clasificación!</p>`):''}
   <button class="btn ghost" style="width:100%;margin-top:8px;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="gx">Volver</button></div>`;
  document.body.appendChild(m);m.querySelector('#gx').onclick=()=>m.remove();m.querySelector('#gsolo').onclick=()=>{m.remove();playGame(g,{seed:Date.now()})};
  const l=m.querySelector('#glive');if(l)l.onclick=()=>{m.remove();gameInvite(g,fr.id)}}
let GAME=null;
function playGame(g,opt){if(g==='memory')return playMemory();if(g==='santa')return playSanta();const R=rng(opt.seed);const dur=60000;
  GAME={g,score:0,i:0,end:Date.now()+dur+3000,opt,opp:opt.vs?{score:0,done:false}:null,done:false};
  let n=3;$app.innerHTML=`<div class="gcount">${n}</div>`;const cd=setInterval(()=>{n--;if(n>0){$app.innerHTML=`<div class="gcount">${n}</div>`;beep(true)}else{clearInterval(cd);GAME.end=Date.now()+dur;next()}},1000);
  let q,input='';const G=GAMES[g];
  const top=()=>`<div class="qtop"><button class="xbtn" id="gq">✕</button><div style="flex:1;font-weight:800;text-align:center">${G.ico} ${G.name}</div></div>
    <div class="gtime"><i id="gtb"></i></div><div class="gsc"><div class="me"><small>${esc(S.name||'Tú')}</small><b id="gsme">${GAME.score}</b></div>${GAME.opp?`<div class="op"><small>${esc(fname(opt.vs))}</small><b id="gsop">${GAME.opp.score}</b></div>`:''}</div>`;
  const tick=setInterval(()=>{if(!GAME||GAME.done){clearInterval(tick);return}const left=GAME.end-Date.now();const b=document.getElementById('gtb');if(b)b.style.width=Math.max(0,left/dur*100)+'%';if(left<=0){clearInterval(tick);finish()}},100);
  function next(){if(GAME.done)return;if(g==='calc'){q=calcQ(R);input='';
      $app.innerHTML=top()+`<div class="card gq"><div class="gop">${q[0]} = <span id="gin">?</span></div><div class="gkp">${[7,8,9,4,5,6,1,2,3,'⌫',0,'✓'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}</div></div>`;
      $app.querySelectorAll('.gkp button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='⌫')input=input.slice(0,-1);else if(k==='✓')return answer(+input===q[1]);else if(input.length<4)input+=k;document.getElementById('gin').textContent=input||'?';if(input.length>=String(q[1]).length&&+input===q[1])answer(true)})}
    else{q=tildeQ(R);const opts=R()<0.5?[q[0],q[1]]:[q[1],q[0]];
      $app.innerHTML=top()+`<div class="card gq"><div style="font-weight:800;color:var(--muted);margin-bottom:10px">¿Cuál está bien escrita?</div><div class="gtw">${opts.map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
      $app.querySelectorAll('.gtw button').forEach(b=>b.onclick=()=>answer(b.dataset.o===q[0],b))}
    document.getElementById('gq').onclick=()=>{if(GAME.opp)liveSend(opt.vs,'quit',{id:opt.id});GAME.done=true;GAME=null;home()}}
  function answer(ok,btn){if(!GAME||GAME.done)return;if(ok){GAME.score++;beep(true)}else{beep(false);const c=$app.querySelector('.gq');if(c){c.classList.add('gshake')}if(g==='tildes'&&btn)btn.classList.add('bad')}
    GAME.i++;const el=document.getElementById('gsme');if(el)el.textContent=GAME.score;if(GAME.opp&&GAME.i%2===0)liveSend(opt.vs,'ans',{id:opt.id,score:GAME.score});setTimeout(next,ok?120:450)}
  async function finish(){if(GAME.done)return;GAME.done=true;const sc=GAME.score;if(GAME.opp)liveSend(opt.vs,'ans',{id:opt.id,score:sc,done:true});
    let rec=null;try{rec=await API.send('/api/live','POST',{action:'score',student:API.sid,game:g,score:sc})}catch(e){}S.gems+=Math.min(15,Math.round(sc/3));Store.saveState(S);BOARD=null;
    if(GAME.opp&&!GAME.opp.done){$app.innerHTML=`<div class="card result"><div style="font-size:54px">⏳</div><h2>¡Tiempo! Tienes ${sc}</h2><p class="muted" style="font-weight:700">Esperando a ${esc(fname(opt.vs))}…</p></div>`;
      const w=setInterval(()=>{if(!GAME||GAME.opp.done){clearInterval(w);result(sc,rec)}},500);setTimeout(()=>{if(GAME&&!GAME.opp.done){GAME.opp.done=true}},12000);return}
    result(sc,rec)}
  function result(sc,rec){const o=GAME&&GAME.opp;const win=o?sc>o.score:false,tie=o?sc===o.score:false;GAME=null;
    $app.innerHTML=`<div class="card result"><div style="font-size:66px">${o?(win?'🏆':tie?'🤝':'💪'):(rec&&rec.record?'🏆':'⭐')}</div><h2>${o?(win?'¡Has ganado!':tie?'¡Empate!':'¡Buena partida!'):(rec&&rec.record?'¡Nuevo récord!':'¡Bien jugado!')}</h2>
     <div class="stats3"><div><b>${sc}</b>${GAMES[g].unit}</div>${o?`<div><b>${o.score}</b>${esc(fname(opt.vs))}</div>`:`<div><b>${rec&&rec.prev>=0?rec.prev:'—'}</b>récord anterior</div>`}<div><b>+${Math.min(15,Math.round(sc/3))}</b>gemas</div></div>
     <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="gh">Inicio</button><button class="btn" style="flex:1;background:#ffd23f;color:#6b4a00;box-shadow:0 5px 0 #d9a800" id="gb">🏆 Ver ranking</button><button class="btn green" style="flex:1" id="ga">Otra</button></div></div>`;
    beep('win');if(win||(rec&&rec.record))try{burst()}catch(e){}
    document.getElementById('gh').onclick=home;document.getElementById('gb').onclick=boardView;document.getElementById('ga').onclick=()=>o?gameInvite(g,opt.vs):playGame(g,{seed:Date.now()})}}
window.playGame=playGame;
function playMemoryX(){return playMemory()}
function playMemory(){const R=rng(Date.now());const pick8=MEM.slice().sort(()=>R()-0.5).slice(0,8);const cards=pick8.flatMap(([w,e],i)=>[{k:i,t:w,w:1},{k:i,t:e,w:0}]).sort(()=>R()-0.5);
  let open=[],found=0,moves=0,t0=Date.now(),lock=false;
  const draw=()=>{$app.innerHTML=`<div class="qtop"><button class="xbtn" id="gq">✕</button><div style="flex:1;font-weight:800;text-align:center">🧠 Memory en inglés · ${found}/8</div></div><div class="gsc"><div class="me"><small>Movimientos</small><b>${moves}</b></div><div class="op"><small>Tiempo</small><b id="mt">0</b></div></div>
    <div class="memg">${cards.map((c,i)=>`<button data-i="${i}" class="mc ${c.f?'f':''} ${c.o?'o':''}"><span>${c.o||c.f?esc(c.t):'🎄'}</span></button>`).join('')}</div>`;
    document.getElementById('gq').onclick=()=>{clearInterval(tk);home()};
    $app.querySelectorAll('.mc').forEach(b=>b.onclick=()=>{const c=cards[+b.dataset.i];if(lock||c.f||c.o)return;c.o=1;open.push(c);beep(true);
      if(open.length===2){moves++;lock=true;const [a,bb]=open;if(a.k===bb.k&&a.w!==bb.w){a.f=bb.f=1;found++;open=[];lock=false;draw();if(found===8)return end()}else setTimeout(()=>{a.o=bb.o=0;open=[];lock=false;draw()},800)}draw()})};
  const tk=setInterval(()=>{const e=document.getElementById('mt');if(e)e.textContent=Math.round((Date.now()-t0)/1000)},500);draw();
  async function end(){clearInterval(tk);const secs=Math.round((Date.now()-t0)/1000);const sc=Math.max(10,300-secs*2-Math.max(0,moves-8)*8);let rec=null;
    try{rec=await API.send('/api/live','POST',{action:'score',student:API.sid,game:'memory',score:sc})}catch(e){}S.gems+=10;Store.saveState(S);BOARD=null;
    $app.innerHTML=`<div class="card result"><div style="font-size:66px">${rec&&rec.record?'🏆':'⭐'}</div><h2>${rec&&rec.record?'¡Nuevo récord!':'¡Lo has completado!'}</h2>
     <div class="stats3"><div><b>${sc}</b>puntos</div><div><b>${secs}s</b>${moves} movimientos</div><div><b>+10</b>gemas</div></div>
     <div class="card" style="text-align:left;margin-top:10px;background:#f3f1ff">${pick8.map(([w,e])=>`<div style="font-weight:800">${e} <b>${esc(w)}</b></div>`).join('')}</div>
     <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="gh">Inicio</button><button class="btn" style="flex:1;background:#ffd23f;color:#6b4a00;box-shadow:0 5px 0 #d9a800" id="gb">🏆 Ranking</button><button class="btn green" style="flex:1" id="ga">Otra</button></div></div>`;
    beep('win');try{burst()}catch(e){}document.getElementById('gh').onclick=home;document.getElementById('gb').onclick=boardView;document.getElementById('ga').onclick=playMemory}}

/* ---------- cuenta atrás: Papá Noel y Reyes ---------- */
function dleft(m,d){const n=new Date();n.setHours(0,0,0,0);let t=new Date(n.getFullYear(),m-1,d);if(t<n&&!(n.getMonth()===m-1&&n.getDate()===d)){t=new Date(n.getFullYear()+1,m-1,d)}if(m===1&&n.getMonth()===11)t=new Date(n.getFullYear()+1,0,d);return Math.round((t-n)/86400000)}
function countdown(){const el=document.getElementById('xcount');if(!el)return;const n=new Date(),md=(n.getMonth()+1)*100+n.getDate();const pn=dleft(12,25),rm=dleft(1,6);const out=[];
  if(md>=1201&&md<=1225)out.push(md===1224?`<div class="xcd big">🎅 <b>¡Esta noche viene Papá Noel!</b></div>`:md===1225?`<div class="xcd big">🎁 <b>¡Feliz Navidad! Papá Noel ya ha pasado</b></div>`:`<div class="xcd">🎅 <span>Faltan</span><b>${pn}</b><span>${pn===1?'día':'días'} para Papá Noel</span></div>`);
  out.push(md===105?`<div class="xcd big">👑 <b>¡Esta noche vienen los Reyes Magos!</b></div>`:md===106?`<div class="xcd big">👑 <b>¡Feliz día de Reyes!</b></div>`:`<div class="xcd">👑 <span>Faltan</span><b>${rm}</b><span>${rm===1?'día':'días'} para los Reyes</span></div>`);
  el.innerHTML=out.join('')}
// regalo especial el 25 de diciembre y el 6 de enero
function xmasGift(){if(!isKid())return;const n=new Date(),md=(n.getMonth()+1)*100+n.getDate();if(md!==1225&&md!==106)return;const key='gift'+n.getFullYear()+md;if(S[key])return;
  if(document.querySelector('.modal')){setTimeout(xmasGift,1500);return}
  const who=md===1225?['🎅','Papá Noel']:['👑','Los Reyes Magos'];
  const rares=seasonStickers(curSeason().id).filter(k=>isRareStk(k)&&!S.stickers[k]);const k=rares.length?pick(rares):(pickSticker()||null);
  const m=document.createElement('div');m.className='modal';m.style.zIndex=95;
  m.innerHTML=`<div class="card" style="text-align:center;max-width:420px"><div style="font-size:50px">${who[0]}</div><h3 style="font-family:'Baloo 2';font-size:26px;margin:2px 0">¡${who[1]} ${md===1225?'ha pasado':'han pasado'} por tu galaxia!</h3><p class="muted" style="font-weight:700">Te han dejado un regalo. ¡Tócalo para abrirlo!</p>
   <button class="xgift" id="xgb">🎁</button><div id="xgo"></div></div>`;
  document.body.appendChild(m);beep(true);
  m.querySelector('#xgb').onclick=()=>{const b=m.querySelector('#xgb');b.classList.add('open');S[key]=1;S.gems+=50;if(k)S.stickers[k]=(S.stickers[k]||0)+1;Store.saveState(S);beep('win');try{burst()}catch(e){}
    setTimeout(()=>{b.remove();m.querySelector('#xgo').innerHTML=`${k?`<div style="display:flex;justify-content:center">${baby(k,150)}</div><h3 style="font-family:'Baloo 2';font-size:24px;margin:2px 0">¡${stickerName(k)}!</h3>`:''}<div class="reward" style="justify-content:center">💎 +50 gemas</div><button class="btn green" style="width:100%;margin-top:10px" id="xgok">¡Gracias!</button>`;m.querySelector('#xgok').onclick=()=>{m.remove();home()}},600)}}

/* ---------- mi árbol de Navidad con los mini bebés ---------- */
const SLOTS=[[50,26],[38,40],[62,40],[30,55],[50,52],[70,55],[22,70],[40,68],[60,68],[78,70]];
async function treeView(fr){const mine=!fr;const tree=mine?(S.tree=S.tree||[]):(fr.tree||[]);if(FRIENDS===null&&mine)loadFriends().then(()=>{const b=document.getElementById('trfr');if(b&&FRIENDS&&FRIENDS[0])b.style.display=''});
  const who=mine?'Mi árbol de Navidad':'El árbol de '+fr.name;const n=tree.filter(Boolean).length;
  $app.innerHTML=header(who)+`<p style="font-weight:700;opacity:.85;margin:0">${mine?'Toca una bola para colgar uno de tus mini bebés.':esc(fr.name)+' lo ha decorado con sus mini bebés.'} ${n}/10 adornos.</p>
   <div class="trw"><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="trsvg"><defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3ddc97"/><stop offset="1" stop-color="#1d7a4c"/></linearGradient></defs>
     <polygon points="50,14 70,40 30,40" fill="url(#tg)"/><polygon points="50,26 80,58 20,58" fill="url(#tg)"/><polygon points="50,40 90,78 10,78" fill="url(#tg)"/><rect x="45" y="78" width="10" height="10" fill="#8a5a2b"/>
     ${Array.from({length:22},(_,i)=>{const y=20+i*2.7,w=(y-12)*0.55;const x=50+((i%2?1:-1)*w*0.7);return `<circle cx="${x}" cy="${y}" r="1.1" fill="${['#ffd23f','#ff4d6d','#4cc9f0','#c77dff'][i%4]}" class="trl" style="animation-delay:${(i*0.17)%1.4}s"/>`}).join('')}</svg>
     <div class="trstar">⭐</div>
     ${SLOTS.map(([x,y],i)=>`<button class="trs ${tree[i]?'on':''}" style="left:${x}%;top:${y}%" data-s="${i}" ${mine?'':'disabled'}>${tree[i]?baby(tree[i],56):(mine?'+':'')}</button>`).join('')}
     <div class="trgifts">🎁🎁🎁</div></div>
   ${mine?`<button class="btn" id="trfr" style="width:100%;margin-top:12px;background:#ff7a59;box-shadow:0 5px 0 #d9573a;${FRIENDS&&FRIENDS[0]?'':'display:none'}">👀 Ver el árbol de ${FRIENDS&&FRIENDS[0]?esc(FRIENDS[0].name):'tu amiga'}</button>`:`<button class="btn green" id="trmine" style="width:100%;margin-top:12px">🎄 Volver a mi árbol</button>`}`;
  document.getElementById('back').onclick=home;
  if(mine){$app.querySelectorAll('.trs').forEach(b=>b.onclick=()=>treePick(+b.dataset.s));const f=document.getElementById('trfr');if(f)f.onclick=async()=>{FRIENDS=null;await loadFriends();if(FRIENDS[0])treeView(FRIENDS[0])}}
  else document.getElementById('trmine').onclick=()=>treeView()}
function treePick(i){const mine=Object.keys(S.stickers||{}).filter(k=>parseStk(k)&&!(S.tree||[]).includes(k));const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="card" style="max-width:460px;text-align:center"><h3 style="font-family:'Baloo 2';margin:0 0 6px">Elige un bebé para el árbol</h3>${mine.length?`<div class="pickg">${mine.map(k=>`<button data-k="${k}">${baby(k,58)}</button>`).join('')}</div>`:'<p class="muted">Ya has colgado todos tus bebés. ¡Consigue más!</p>'}
   <div class="row" style="gap:8px;margin-top:10px">${S.tree&&S.tree[i]?'<button class="btn ghost" style="flex:1;background:#ffe3e3;color:#c43b3b;box-shadow:0 5px 0 #f3c6c6" id="trq">Quitar</button>':''}<button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="trx">Cerrar</button></div></div>`;
  document.body.appendChild(m);m.querySelector('#trx').onclick=()=>m.remove();const q=m.querySelector('#trq');if(q)q.onclick=()=>{S.tree[i]=null;Store.saveState(S);m.remove();treeView()};
  m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{S.tree=S.tree||[];S.tree[i]=b.dataset.k;Store.saveState(S);m.remove();beep(true);treeView();if(S.tree.filter(Boolean).length===10)setTimeout(()=>{try{burst()}catch(e){}toast('🎄 ¡Árbol completo! Qué bonito.')},300)})}

/* ---------- juego: reparte regalos con Papá Noel ---------- */
function playSanta(){$app.innerHTML=`<div class="qtop"><button class="xbtn" id="gq">✕</button><div style="flex:1;font-weight:800;text-align:center">🎅 Reparte con Papá Noel</div></div>
  <div class="sbar"><div>🎁 <b id="ssc">0</b></div><div id="sq" class="sq">…</div><div>⏱ <b id="stt">60</b></div></div><canvas id="scv" class="scv"></canvas><p class="muted" style="text-align:center;font-weight:700;margin:6px 0 0">Toca la pantalla para soltar el regalo</p>`;
  const cv=document.getElementById('scv'),cx=cv.getContext('2d');const W=cv.width=Math.min(560,cv.clientWidth*(devicePixelRatio>1?1.5:1)),H=cv.height=Math.round(W*1.25);const sx=W/380;
  let score=0,t0=0,end=0,run=true,speed=2.1*sx,q=null,houses=[],gifts=[],fx=[],stars=Array.from({length:40},()=>[Math.random()*W,Math.random()*H*0.5,Math.random()*1.5+0.5]),snow=Array.from({length:50},()=>[Math.random()*W,Math.random()*H,Math.random()*2+1]);
  const newQ=()=>{const r=Math.random();let a,b,t,v;if(r<0.55){a=2+Math.floor(Math.random()*9);b=2+Math.floor(Math.random()*9);t=`${a} × ${b}`;v=a*b}else if(r<0.8){a=5+Math.floor(Math.random()*40);b=3+Math.floor(Math.random()*40);t=`${a} + ${b}`;v=a+b}else{a=20+Math.floor(Math.random()*60);b=2+Math.floor(Math.random()*(a-2));t=`${a} − ${b}`;v=a-b}q={t,v};document.getElementById('sq').textContent='Regalo para: '+t;houses.forEach(h=>{if(h.x>W*0.45)h.n=nearNum(v)});};
  const nearNum=v=>{const d=[1,2,-1,-2,10,-10,3];const n=v+d[Math.floor(Math.random()*d.length)];return n>0?n:v+1};
  let since=0;const addHouse=x=>{since++;const good=q&&(since>=3||Math.random()<0.35);if(good)since=0;houses.push({x,w:(80+Math.random()*30)*sx,h:(60+Math.random()*50)*sx,c:['#e5484d','#4f8cff','#ffb02e','#9b5de5','#2fa36b'][Math.floor(Math.random()*5)],n:q?(good?q.v:nearNum(q.v)):0})};
  newQ();for(let x=W*0.55;x<W*2;x+=140*sx)addHouse(x);
  cv.onpointerdown=e=>{if(!run||Date.now()<t0)return;gifts.push({x:95*sx,y:105*sx,vy:0});beep(true)};
  document.getElementById('gq').onclick=()=>{run=false;home()};
  t0=Date.now()+300;end=t0+60000;
  const sleighY=()=>90*sx+Math.sin(Date.now()/300)*6*sx;
  function frame(){if(!run)return;const now=Date.now();const left=Math.max(0,Math.ceil((end-now)/1000));document.getElementById('stt').textContent=left;
    // fondo
    const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1440');g.addColorStop(1,'#3b2a7a');cx.fillStyle=g;cx.fillRect(0,0,W,H);
    cx.fillStyle='#fff';stars.forEach(s=>{cx.globalAlpha=0.5+Math.sin(now/400+s[0])*0.4;cx.fillRect(s[0],s[1],s[2],s[2])});cx.globalAlpha=1;
    cx.fillStyle='#fff8d6';cx.beginPath();cx.arc(W*0.82,H*0.12,26*sx,0,7);cx.fill();
    // casas
    houses.forEach(h=>h.x-=speed);houses=houses.filter(h=>h.x+h.w>-10);while(houses.length&&houses[houses.length-1].x<W*1.6)addHouse(houses[houses.length-1].x+(120+Math.random()*50)*sx);
    const gy=H-40*sx;cx.fillStyle='#eef6ff';cx.fillRect(0,gy,W,H-gy);
    houses.forEach(h=>{const top=gy-h.h;cx.fillStyle=h.c;cx.fillRect(h.x,top,h.w,h.h);cx.fillStyle='#ffe08a';cx.fillRect(h.x+h.w*0.2,top+h.h*0.35,h.w*0.22,h.h*0.25);cx.fillRect(h.x+h.w*0.58,top+h.h*0.35,h.w*0.22,h.h*0.25);
      cx.fillStyle='#5c2a1a';cx.beginPath();cx.moveTo(h.x-6*sx,top);cx.lineTo(h.x+h.w/2,top-34*sx);cx.lineTo(h.x+h.w+6*sx,top);cx.fill();cx.fillStyle='#fff';cx.fillRect(h.x-6*sx,top-4*sx,h.w+12*sx,6*sx);
      h.cx=h.x+h.w*0.68;h.cy=top-40*sx;h.cw=22*sx;cx.fillStyle='#8a3b2a';cx.fillRect(h.cx-h.cw/2,h.cy,h.cw,30*sx);cx.fillStyle='#fff';cx.fillRect(h.cx-h.cw/2-3*sx,h.cy-4*sx,h.cw+6*sx,7*sx);
      cx.fillStyle='#fff';cx.beginPath();cx.arc(h.cx,h.cy-22*sx,15*sx,0,7);cx.fill();cx.fillStyle='#2a2238';cx.font=`800 ${15*sx}px sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(h.n,h.cx,h.cy-21*sx)});
    // trineo
    const sy=sleighY();cx.font=`${30*sx}px serif`;cx.textAlign='center';cx.fillText('🦌',150*sx,sy-4*sx);cx.fillText('🦌',185*sx,sy-8*sx);cx.font=`${40*sx}px serif`;cx.fillText('🛷',95*sx,sy+8*sx);cx.font=`${30*sx}px serif`;cx.fillText('🎅',90*sx,sy-14*sx);
    cx.strokeStyle='#ffd23f';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(110*sx,sy);cx.lineTo(140*sx,sy-6*sx);cx.stroke();
    // regalos
    gifts.forEach(p=>{p.vy+=0.35*sx;p.y+=p.vy;cx.font=`${24*sx}px serif`;cx.fillText('🎁',p.x,p.y);
      const h=houses.find(h=>Math.abs(p.x-h.cx)<h.cw/2+8*sx&&p.y>h.cy-30*sx&&p.y<h.cy+10*sx);
      if(h&&!p.done){p.done=true;if(h.n===q.v){score++;document.getElementById('ssc').textContent=score;fx.push({x:h.cx,y:h.cy-40*sx,t:'¡Bien! 🎉',c:'#3ddc97',l:40});beep(true);speed+=0.08*sx;newQ()}else{fx.push({x:h.cx,y:h.cy-40*sx,t:'Era '+q.v,c:'#ff5d6d',l:40});beep(false)}}
      if(p.y>gy)p.done=true});gifts=gifts.filter(p=>!p.done||p.y<gy&&false);
    fx.forEach(f=>{f.l--;f.y-=1;cx.globalAlpha=Math.max(0,f.l/40);cx.fillStyle=f.c;cx.font=`800 ${18*sx}px sans-serif`;cx.fillText(f.t,f.x,f.y)});cx.globalAlpha=1;fx=fx.filter(f=>f.l>0);
    cx.fillStyle='#fff';snow.forEach(s=>{s[1]+=s[2]*0.6;s[0]-=speed*0.3;if(s[1]>H)s[1]=0;if(s[0]<0)s[0]=W;cx.globalAlpha=0.8;cx.beginPath();cx.arc(s[0],s[1],s[2],0,7);cx.fill()});cx.globalAlpha=1;
    if(now>=end){run=false;return fin()}requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
  async function fin(){let rec=null;try{rec=await API.send('/api/live','POST',{action:'score',student:API.sid,game:'santa',score})}catch(e){}const gm=Math.min(15,score);S.gems+=gm;Store.saveState(S);BOARD=null;
    $app.innerHTML=`<div class="card result"><div style="font-size:66px">${rec&&rec.record?'🏆':'🎅'}</div><h2>${rec&&rec.record?'¡Nuevo récord!':'¡Ho, ho, ho!'}</h2><div class="stats3"><div><b>${score}</b>regalos repartidos</div><div><b>${rec&&rec.prev>=0?rec.prev:'—'}</b>récord anterior</div><div><b>+${gm}</b>gemas</div></div>
     <div class="row" style="gap:10px;margin-top:12px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="gh">Inicio</button><button class="btn" style="flex:1;background:#ffd23f;color:#6b4a00;box-shadow:0 5px 0 #d9a800" id="gb">🏆 Ranking</button><button class="btn green" style="flex:1" id="ga">Otra</button></div></div>`;
    beep('win');if(rec&&rec.record)try{burst()}catch(e){}document.getElementById('gh').onclick=home;document.getElementById('gb').onclick=boardView;document.getElementById('ga').onclick=playSanta}}

/* ---------- partidas en directo ---------- */
let GPEND=null;
function gameInvite(g,fid){const id='g'+Date.now();const seed=Math.floor(Math.random()*1e9);GPEND={id,g,seed,fid};liveSend(fid,'invite',{id,game:g,seed});livePing();
  const m=document.createElement('div');m.className='modal dwait';m.innerHTML=`<div class="card" style="text-align:center"><div style="font-size:54px">${GAMES[g].ico}</div><h3 style="font-family:'Baloo 2';font-size:24px">Esperando a ${esc(fname(fid))}…</h3><button class="btn ghost" style="width:100%;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="gwx">Cancelar</button></div>`;
  document.body.appendChild(m);m.querySelector('#gwx').onclick=()=>{GPEND=null;m.remove()};setTimeout(()=>{if(GPEND&&GPEND.id===id){GPEND=null;m.remove();toast(fname(fid)+' no ha contestado')}},45000)}
const _lm=liveMsg;
liveMsg=function(m){const d=m.data||{};
  if(m.kind==='invite'&&d.game){if(Date.now()-m.ts>45000)return;if(GAME){liveSend(m.from_sid,'decline',{id:d.id});return}const G=GAMES[d.game];if(!G)return;const who=fname(m.from_sid);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}beep(true);
    const md=document.createElement('div');md.className='modal';md.style.zIndex=85;md.innerHTML=`<div class="card" style="text-align:center;max-width:420px"><div style="font-size:60px">${G.ico}</div><h3 style="font-family:'Baloo 2';font-size:25px;margin:4px 0">¡${esc(who)} te reta a ${G.name}!</h3><p class="muted" style="font-weight:700">60 segundos, las mismas preguntas para las dos.</p>
     <div class="row" style="gap:10px"><button class="btn ghost" style="flex:1;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="gno">Ahora no</button><button class="btn green" style="flex:1" id="gsi">¡Vamos!</button></div></div>`;
    document.body.appendChild(md);const t=setTimeout(()=>md.remove(),40000);
    md.querySelector('#gno').onclick=()=>{clearTimeout(t);md.remove();liveSend(m.from_sid,'decline',{id:d.id})};
    md.querySelector('#gsi').onclick=()=>{clearTimeout(t);md.remove();if(typeof Z!=='undefined'&&Z)Z=null;liveSend(m.from_sid,'accept',{id:d.id});playGame(d.game,{seed:d.seed,vs:m.from_sid,id:d.id})};return}
  if(m.kind==='accept'&&GPEND&&GPEND.id===d.id){const p=GPEND;GPEND=null;document.querySelectorAll('.modal.dwait').forEach(x=>x.remove());playGame(p.g,{seed:p.seed,vs:p.fid,id:p.id});return}
  if(m.kind==='decline'&&GPEND&&GPEND.id===d.id){GPEND=null;document.querySelectorAll('.modal.dwait').forEach(x=>x.remove());toast(fname(m.from_sid)+' ahora no puede jugar');return}
  if(m.kind==='ans'&&GAME&&GAME.opp&&GAME.opt.id===d.id){GAME.opp.score=Number(d.score)||0;if(d.done)GAME.opp.done=true;const e=document.getElementById('gsop');if(e)e.textContent=GAME.opp.score;return}
  if(m.kind==='quit'&&GAME&&GAME.opp&&GAME.opt.id===d.id){GAME.opp.done=true;toast(fname(m.from_sid)+' ha salido');return}
  return _lm(m)};
const _lb=liveBar;liveBar=function(){_lb();const b=document.getElementById('livebar');if(b&&(window.GAME||document.querySelector('.chatv')))b.style.display='none'};

/* ---------- clasificación ---------- */
async function boardView(){$app.innerHTML=header('Clasificación')+'<p style="font-weight:700;opacity:.8">Cargando…</p>';document.getElementById('back').onclick=home;await loadBoard();
  const fr=(LIVE.friends||[])[0];
  $app.innerHTML=header('Clasificación')+`<p style="font-weight:700;opacity:.85;margin:0">Mejor puntuación de cada una. Si no estáis a la vez, ¡intenta batir el récord de la otra cuando quieras!</p>`+
  Object.entries(GAMES).map(([k,G])=>{const rows=(BOARD||[]).filter(r=>r.game===k).sort((a,b)=>b.best-a.best);const me=rows.find(r=>r.student_id===API.sid),top=rows[0];
    return `<div class="card" style="margin-top:12px;padding:14px"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:28px">${G.ico}</span><b style="font-family:'Baloo 2';font-size:19px;flex:1">${G.name}</b><button class="btn sm green" data-g="${k}">Jugar</button></div>
    ${rows.length?rows.map((r,i)=>`<div class="brow ${r.student_id===API.sid?'me':''}"><span class="bpos">${i===0?'🥇':i===1?'🥈':'🥉'}</span><b style="flex:1">${esc(r.name)}</b><span class="muted" style="font-size:12px;font-weight:700">hoy ${r.today??'—'} · ${r.plays} partidas</span><span class="bsc">${r.best}</span></div>`).join(''):'<p class="muted" style="font-weight:700;margin:6px 0 0">Aún nadie ha jugado. ¡Sé la primera!</p>'}
    ${fr&&me&&top&&isKid()?`<button class="btn sm" data-reto="${k}" style="width:100%;margin-top:8px;background:#ff7ab6;box-shadow:0 4px 0 #d94f8f">💌 Retar a ${esc(fr.name)} a superar tus ${me.best}</button>`:''}</div>`}).join('');
  document.getElementById('back').onclick=home;$app.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>gameIntro(b.dataset.g));
  $app.querySelectorAll('[data-reto]').forEach(b=>b.onclick=async()=>{const k=b.dataset.reto,me=(BOARD||[]).find(r=>r.game===k&&r.student_id===API.sid);await chatSendText(fr.id,`${GAMES[k].ico} ¡Te reto a superar mis ${me.best} ${GAMES[k].unit} en ${GAMES[k].name}!`);toast('Reto enviado por el chat 💌')})}
window.boardView=boardView;

/* ---------- chat ---------- */
function friendStrip(){const el=document.getElementById('xfriend');if(!el)return;const fr=(LIVE.friends||[])[0];if(!fr||!isKid()){el.style.display='none';return}el.style.display='';
  const ago=fr.seen?rel(fr.seen):'';
  el.className='xfriend '+(fr.online?'on':'');
  el.innerHTML=`<div class="xfav">${fr.online?'🟢':'⚪'}</div><div style="flex:1;min-width:0"><b style="font-size:18px">${esc(fr.name)} ${fr.online?'está conectada ahora':'no está ahora'}</b><div style="font-size:13px;font-weight:700;opacity:.9">${fr.online?'¡Escríbele o jugad juntas en directo!':'Déjale un mensaje y lo verá al entrar'+(ago?' · última vez '+ago:'')}</div></div>
   <div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm" id="xfc" style="background:#fff;color:#0b6e8f;box-shadow:0 4px 0 #bfe7f5">💬 Hablar${CHAT.unread?` <span class="xbadge">${CHAT.unread}</span>`:''}</button>${fr.online?`<button class="btn sm" id="xfp" style="background:#ffd23f;color:#6b4a00;box-shadow:0 4px 0 #d9a800">⚔️ Jugar</button>`:''}</div>`;
  el.querySelector('#xfc').onclick=()=>chatView();const p=el.querySelector('#xfp');if(p)p.onclick=()=>friendPanel(fr.id)}
function fab(){if(!isKid()||!HOLI())return;let f=document.getElementById('xfab');const show=!!document.getElementById('pa')||!!document.querySelector('.album');
  if(!f){f=document.createElement('button');f.id='xfab';f.onclick=()=>chatView();document.body.appendChild(f)}
  const fr=(LIVE.friends||[])[0];f.style.display=show&&fr?'':'none';if(!fr)return;
  f.innerHTML=`💬<span class="xfdot ${fr.online?'on':''}"></span>${CHAT.unread?`<span class="xfn">${CHAT.unread}</span>`:''}`}
setInterval(fab,1500);
window.xmasPing=function(r){try{friendStrip();fab()}catch(e){}if(!isKid())return;const list=r.chat||[];if(!list.length)return;const firstLoad=!CHAT.last;
  for(const m of list){if(CHAT.msgs.some(x=>x.id===m.id))continue;CHAT.msgs.push(m);CHAT.last=Math.max(CHAT.last,m.id);
    if(!firstLoad&&m.from_sid!==API.sid){if(CHAT.open===m.from_sid&&document.querySelector('.chatv'))continue;CHAT.unread++;floatEmo('💬',fname(m.from_sid)+': '+m.text.slice(0,30));beep(true)}}
  if(firstLoad){const seen=S.chatSeen||0;CHAT.unread=CHAT.msgs.filter(m=>m.from_sid!==API.sid&&m.id>seen).length}
  const u=document.getElementById('xunread');if(u){u.textContent=CHAT.unread;u.style.display=CHAT.unread?'inline-block':'none'}friendStrip();fab();
  if(document.querySelector('.chatv'))drawChat()};
async function chatSendText(to,text){const r=await API.send('/api/live','POST',{action:'chatSend',student:API.sid,to,text});if(r.msg&&!CHAT.msgs.some(x=>x.id===r.msg.id)){CHAT.msgs.push(r.msg);CHAT.last=Math.max(CHAT.last,r.msg.id)}return r}
function drawChat(){const box=document.getElementById('chatbox');if(!box)return;const fid=CHAT.open;const ms=CHAT.msgs.filter(m=>m.from_sid===fid||m.to_sid===fid);
  const atBottom=box.scrollHeight-box.scrollTop-box.clientHeight<60;
  box.innerHTML=ms.length?ms.map(m=>{const mine=m.from_sid===API.sid;const t=new Date(Number(m.ts));return `<div class="cm ${mine?'mine':''}"><div class="cb">${/^STK:b\d\d-\w+$/.test(m.text)?baby(m.text.slice(4),90):esc(m.text)}</div><small>${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}</small></div>`}).join(''):`<p class="muted" style="text-align:center;font-weight:700;margin-top:30px">¡Escribe el primer mensaje! 👋</p>`;
  if(atBottom||!drawChat.done)box.scrollTop=box.scrollHeight;drawChat.done=true;
  const mx=Math.max(0,...ms.map(m=>m.id));if(mx>(S.chatSeen||0)){S.chatSeen=mx;Store.saveState(S)}CHAT.unread=0}
function chatView(){if(!isKid()){toast('El chat es para las alumnas');return}const fr=(LIVE.friends||[])[0];if(!fr){toast('Aún no hay amigas en la app');return}CHAT.open=fr.id;drawChat.done=false;
  $app.innerHTML=`<div class="chatv"><div class="qtop"><button class="xbtn" id="cx">✕</button><div style="flex:1;font-weight:800;text-align:center">💬 ${esc(fr.name)} ${fr.online?'<span style="color:#3ddc97">● conectada</span>':'<span style="opacity:.6">● no está</span>'}</div></div>
   <div id="chatbox" class="chatbox"></div>
   <div class="cquick">${['👋','😂','😍','🥳','🎄','🎁','⛄','❤️'].map(e=>`<button data-e="${e}">${e}</button>`).join('')}<button id="cstk">👶</button></div>
   <form id="cf" class="cform"><input id="ci" maxlength="240" placeholder="Escribe un mensaje…" autocomplete="off"><button class="btn sm green">Enviar</button></form>
   <p class="muted" style="font-size:11px;text-align:center;margin:6px 0 0">Recuerda: escribe con cariño. Papá y mamá pueden leer el chat.</p></div>`;
  drawChat();document.getElementById('cx').onclick=()=>{CHAT.open=null;home()};
  const send=async t=>{if(!t.trim())return;try{await chatSendText(fr.id,t);drawChat.done=false;drawChat()}catch(e){toast(e.message)}};
  document.getElementById('cf').onsubmit=e=>{e.preventDefault();const i=document.getElementById('ci');const t=i.value;i.value='';send(t)};
  $app.querySelectorAll('.cquick [data-e]').forEach(b=>b.onclick=()=>send(b.dataset.e));
  document.getElementById('cstk').onclick=()=>{const mine=Object.keys(S.stickers||{}).filter(k=>parseStk(k));if(!mine.length)return toast('Aún no tienes bebés');const m=document.createElement('div');m.className='modal';
    m.innerHTML=`<div class="card" style="max-width:460px;text-align:center"><h3 style="font-family:'Baloo 2';margin:0 0 6px">Manda un mini bebé</h3><div class="pickg">${mine.map(k=>`<button data-k="${k}">${baby(k,58)}</button>`).join('')}</div><button class="btn ghost" style="width:100%;margin-top:10px;background:#efeaff;color:#5b3fd6;box-shadow:0 5px 0 #d8cfff" id="sx">Cerrar</button></div>`;
    document.body.appendChild(m);m.querySelector('#sx').onclick=()=>m.remove();m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{m.remove();send('STK:'+b.dataset.k)})};
  liveBar();livePing()}
window.chatView=chatView;

/* ---------- admin: ver el chat ---------- */
const _av=adminView;adminView=async function(tab){await _av.apply(this,arguments);const tabs=$app.querySelector('.tabs');if(!tabs||document.getElementById('adchat'))return;
  const b=document.createElement('button');b.id='adchat';b.textContent='Chat';tabs.appendChild(b);
  b.onclick=()=>{tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));adminChat(document.getElementById('ab'))}};
async function adminChat(el){el.innerHTML='<div class="card">Cargando…</div>';let rows=[];try{rows=(await API.admin('chatLog',{})).rows}catch(e){el.innerHTML=`<div class="card">${esc(e.message)}</div>`;return}
  el.innerHTML=`<div class="card"><h3 style="margin:0 0 4px">💬 Chat entre las alumnas</h3><p class="muted" style="font-size:13px;margin:0 0 8px">Últimos ${rows.length} mensajes, del más nuevo al más antiguo. Las palabrotas se cambian solas por 💖.</p>${rows.length?rows.map(r=>`<div style="padding:7px 0;border-top:1px solid #e4e0fa;font-size:14px"><b>${esc(r.from_name)}</b> → ${esc(r.to_name)} <span class="muted" style="font-size:12px">${new Date(Number(r.ts)).toLocaleString('es-ES')}</span><div>${/^STK:/.test(r.text)?'(mini bebé)':esc(r.text)}</div></div>`).join(''):'<p class="muted">Aún no hay mensajes.</p>'}</div>`}

(function(){const st=document.createElement('style');st.textContent=`.xhub{margin-top:14px;padding:14px;border-radius:24px;background:linear-gradient(135deg,#145c38,#1f8a55 60%,#2fa36b);border:3px solid #ffd23f88;box-shadow:0 6px 0 #0b3a22,0 14px 30px #0004;color:#fff}
.xhtitle{font-family:'Baloo 2';font-weight:800;font-size:24px;margin-bottom:8px}.xgames{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.xg{border:0;border-radius:18px;background:#ffffffee;color:var(--ink);padding:10px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;box-shadow:0 4px 0 #0002;font-family:inherit}
.xg span{font-size:32px}.xg b{font-size:13px;line-height:1.15;text-align:center}.xg small{font-size:11px;font-weight:800;color:#c43b3b}
.xfriend{display:flex;align-items:center;gap:12px;margin-top:14px;padding:12px 14px;border-radius:22px;background:#ffffff1f;border:3px solid #ffffff40;color:#fff}
.xfriend.on{background:linear-gradient(135deg,#0fb37d,#22c7a0);border-color:#7dffcb;box-shadow:0 0 0 0 #3ddc97aa;animation:xfp 2s infinite}@keyframes xfp{0%{box-shadow:0 0 0 0 #3ddc9788}70%{box-shadow:0 0 0 12px #3ddc9700}100%{box-shadow:0 0 0 0 #3ddc9700}}
.xfav{font-size:30px}
#xfab{position:fixed;right:16px;bottom:70px;z-index:45;width:62px;height:62px;border-radius:50%;border:0;background:#4cc9f0;font-size:30px;box-shadow:0 6px 0 #2a9fc2,0 10px 24px #0005;cursor:pointer}
#xfab .xfdot{position:absolute;left:4px;top:4px;width:14px;height:14px;border-radius:50%;background:#9b97b8;border:2px solid #fff}#xfab .xfdot.on{background:#3ddc97}
#xfab .xfn{position:absolute;right:-2px;top:-4px;background:#e5484d;color:#fff;font:800 13px inherit;font-family:inherit;border-radius:12px;padding:1px 7px}
.xcount{display:flex;gap:8px;margin-bottom:10px}.xcd{flex:1;background:#ffffff26;border-radius:16px;padding:8px;text-align:center;font-weight:800;font-size:12px;display:flex;flex-direction:column;align-items:center}
.xcd b{font-family:'Baloo 2';font-size:30px;line-height:1}.xcd.big{font-size:15px;justify-content:center}.xcd.big b{font-size:16px;font-family:inherit}
.xgames{grid-template-columns:repeat(2,1fr)!important}
.xtreeb{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;border:0;border-radius:18px;padding:10px 14px;background:#fff4d6;color:#5c4200;box-shadow:0 4px 0 #d9a800;font-family:inherit;text-align:left;cursor:pointer}.xtreeb span{font-size:34px}.xtreeb small{display:block;font-weight:700;font-size:12px;opacity:.8}
.trw{position:relative;width:100%;max-width:440px;margin:12px auto 0;aspect-ratio:1/1.1;background:radial-gradient(circle at 50% 30%,#2a2468,#120f33);border-radius:26px;overflow:hidden;box-shadow:inset 0 -40px 0 #eef6ff}
.trsvg{position:absolute;inset:0;width:100%;height:100%}.trl{animation:xtw2 1.4s ease-in-out infinite}@keyframes xtw2{0%,100%{opacity:1}50%{opacity:.25}}
.trstar{position:absolute;left:50%;top:6%;transform:translateX(-50%);font-size:40px;filter:drop-shadow(0 0 12px #ffd23f);animation:xsw 2.4s ease-in-out infinite}
.trs{position:absolute;transform:translate(-50%,-50%);width:58px;height:58px;border-radius:50%;border:3px dashed #ffffff88;background:#ffffff18;color:#fff;font-size:26px;font-weight:800;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer}
.trs.on{border:3px solid #ffd23f;background:#fff;box-shadow:0 0 14px #ffd23f88;animation:petb 2.4s ease-in-out infinite}.trs:disabled{cursor:default}
.trgifts{position:absolute;bottom:3%;left:50%;transform:translateX(-50%);font-size:34px;letter-spacing:4px}
.xgift{font-size:110px;border:0;background:none;cursor:pointer;animation:wob 1s ease-in-out infinite}.xgift.open{animation:pop .6s reverse}
.sbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0;font-weight:800}.sbar b{font-family:'Baloo 2';font-size:24px}.sq{flex:1;text-align:center;background:#ffd23f;color:#5c4200;border-radius:14px;padding:6px;font-family:'Baloo 2';font-size:20px}
.scv{width:100%;border-radius:20px;touch-action:manipulation;display:block}
.xrow{display:flex;gap:8px;margin-top:10px}.xbadge{background:#e5484d;color:#fff;border-radius:10px;padding:0 7px;font-size:12px;margin-left:4px}
.xrep{margin-top:14px;background:#ffffff12;border-radius:18px;padding:8px 12px}.xrep summary{font-weight:800;cursor:pointer;padding:6px 0;opacity:.85}
.gcount{font-family:'Baloo 2';font-size:140px;text-align:center;margin-top:24vh;animation:pop .6s}
.gtime{height:12px;border-radius:7px;background:#ffffff22;overflow:hidden;margin:6px 0}.gtime i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3ddc97,#ffd23f,#ff5d6d);border-radius:7px}
.gsc{display:flex;gap:8px;margin:8px 0}.gsc>div{flex:1;border-radius:16px;padding:6px 10px;text-align:center;background:#ffffff1c}.gsc .me{background:#3ddc9733}.gsc .op{background:#ff7a5933}.gsc small{display:block;font-weight:800;opacity:.8}.gsc b{font-family:'Baloo 2';font-size:30px}
.gq{text-align:center;padding:18px}.gop{font-family:'Baloo 2';font-size:44px;font-weight:800;margin-bottom:12px}.gkp{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.gkp button{font:800 26px inherit;font-family:'Baloo 2';border:0;border-radius:16px;padding:12px 0;background:#efeaff;color:#5b3fd6;box-shadow:0 4px 0 #d8cfff}
.gkp button[data-k="✓"]{background:#3ddc97;color:#fff;box-shadow:0 4px 0 #1fa06c}
.gtw{display:grid;gap:12px}.gtw button{font:800 30px inherit;font-family:'Baloo 2';border:0;border-radius:20px;padding:18px;background:#efeaff;color:var(--ink);box-shadow:0 5px 0 #d8cfff;cursor:pointer}.gtw button.bad{background:#ffd6d6}
.gshake{animation:shk .12s linear 3}
.memg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}.mc{aspect-ratio:1;border:0;border-radius:16px;background:linear-gradient(135deg,#2f8f5b,#3ddc97);color:#fff;font:800 15px inherit;font-family:inherit;box-shadow:0 4px 0 #1d6b42;display:flex;align-items:center;justify-content:center;padding:4px;cursor:pointer}
.mc span{font-size:15px;line-height:1.1}.mc.o{background:#fff;color:var(--ink)}.mc.o span,.mc.f span{font-size:20px}.mc.f{background:#ffd23f;color:#5c4200;box-shadow:0 4px 0 #d9a800}
.brow{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#f3f1ff;margin-top:6px}.brow.me{background:#e3f8ef}.bpos{font-size:22px}.bsc{font-family:'Baloo 2';font-size:24px;font-weight:800;color:#5b3fd6;min-width:40px;text-align:right}
.chatbox{height:calc(100vh - 290px);min-height:240px;overflow-y:auto;background:#ffffff12;border-radius:20px;padding:10px;margin-top:6px}
.cm{display:flex;flex-direction:column;align-items:flex-start;margin:6px 0}.cm.mine{align-items:flex-end}.cb{max-width:78%;background:#fff;color:var(--ink);border-radius:18px 18px 18px 4px;padding:8px 12px;font-weight:700;word-wrap:break-word}
.cm.mine .cb{background:#3ddc97;color:#05381f;border-radius:18px 18px 4px 18px}.cm small{font-size:10px;opacity:.6;margin:2px 6px}
.cquick{display:flex;gap:4px;margin-top:8px;overflow-x:auto}.cquick button{font-size:22px;border:0;background:#ffffff22;border-radius:12px;padding:4px 8px;cursor:pointer}
.cform{display:flex;gap:6px;margin-top:8px}.cform input{flex:1;border:0;border-radius:16px;padding:12px 14px;font:700 16px inherit;font-family:inherit}`;document.head.appendChild(st)})();
})();
/* ---------- tema rojo Navidad con luces en toda la app ---------- */
(function(){if(!(function(){const d=new Date(),v=(d.getMonth()+1)*100+d.getDate();return v>=1219||v<=107})())return;
  document.documentElement.classList.add('xmasT');
  const st=document.createElement('style');st.textContent=`html.xmasT{--bg1:#5c0a17!important;--bg2:#2e0510!important;--accent:#e5484d!important;--accent2:#2fa36b!important}
html.xmasT body{background:radial-gradient(1100px 650px at 85% -10%,#c8102e 0%,transparent 60%),radial-gradient(900px 600px at -10% 110%,#0f6b40 0%,transparent 55%),repeating-linear-gradient(135deg,#ffffff05 0 14px,transparent 14px 28px),linear-gradient(180deg,#5c0a17,#2e0510)!important;background-attachment:fixed!important}
html.xmasT .card,html.xmasT .goal,html.xmasT .mission,html.xmasT .quests{box-shadow:0 0 0 3px #ffd23f55,0 10px 30px #0005}
html.xmasT .mission{background:linear-gradient(135deg,#1d7a4c,#2fa36b)!important}
html.xmasT .tile{background:linear-gradient(135deg,#ffffff1f,#ffffff0d)!important;border:2px solid #ffd23f44}
#xtop{position:fixed;left:0;right:0;top:0;height:26px;z-index:30;pointer-events:none}
#xtop i{position:absolute;top:8px;width:9px;height:13px;border-radius:50% 50% 45% 45%;background:var(--c);box-shadow:0 0 9px 2px var(--c);animation:xtw 1.6s ease-in-out infinite}
#xtop svg{position:absolute;inset:0;width:100%;height:20px}`;document.head.appendChild(st);
  const put=()=>{if(document.getElementById('xtop')||!document.body)return;const d=document.createElement('div');d.id='xtop';
    d.innerHTML='<svg viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0,4 Q12,16 25,6 Q37,16 50,6 Q62,16 75,6 Q87,16 100,6 Q112,16 125,6 Q137,16 150,6 Q162,16 175,6 Q187,16 200,6 Q212,16 225,6 Q237,16 250,6 Q262,16 275,6 Q287,16 300,6 Q312,16 325,6 Q337,16 350,6 Q362,16 375,6 Q387,16 400,4" stroke="#1d4a2e" stroke-width="2" fill="none"/></svg>'+
      Array.from({length:24},(_,i)=>`<i style="left:${2+i*4.15}%;--c:${['#ff4d6d','#ffd23f','#3ddc97','#4cc9f0','#ff8c42'][i%5]};animation-delay:${(i*0.21)%1.6}s"></i>`).join('');document.body.appendChild(d)};
  if(document.body)put();else document.addEventListener('DOMContentLoaded',put)})();
