
/* ===================== utilidades ===================== */
const R=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const NB=' ';
function fmt(n){
  if(typeof n!=='number')return String(n);
  const neg=n<0;n=Math.abs(n);
  let s=(Math.round(n*100)/100).toString();let [i,d]=s.split('.');
  if(i.length>=5)i=i.replace(/\B(?=(\d{3})+(?!\d))/g,NB);
  return (neg?'−':'')+i+(d?','+d:'');
}
const eur=n=>(Math.round(n*100)/100).toFixed(2).replace('.',',')+NB+'€';
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function opts(correct,distractors,n=4){
  const out=[String(correct)];
  for(const d of shuffle(distractors)){const s=String(d);if(out.length>=n)break;if(!out.includes(s))out.push(s)}
  return shuffle(out);
}
function nearNums(x,cands){return cands.filter(v=>v!==x&&v>=0)}
const NAMES=['Lucía','Hugo','Martina','Leo','Sofía','Mateo','Valeria','Daniel','Julia','Pablo','Alba','Marcos','Irene','Javi','Noa','Diego','Vega','Álex'];
const nm=()=>pick(NAMES);

/* ===================== números en letras ===================== */
const U=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
const T=['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
const C=['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];
function w99(n){if(n<30)return U[n];const t=Math.floor(n/10),u=n%10;return T[t]+(u?' y '+U[u]:'')}
function w999(n){if(n===100)return 'cien';const c=Math.floor(n/100),r=n%100;const p=[];if(c)p.push(C[c]);if(r)p.push(w99(r));return p.join(' ')}
function apoc(s){return s.replace(/veintiuno$/,'veintiún').replace(/uno$/,'un')}
function words(n){
  if(n===0)return 'cero';const out=[];
  const m=Math.floor(n/1e6),k=Math.floor(n/1000)%1000,r=n%1000;
  if(m)out.push(m===1?'un millón':apoc(w999(m))+' millones');
  if(k)out.push(k===1?'mil':apoc(w999(k))+' mil');
  if(r)out.push(w999(r));
  return out.join(' ');
}
const POS=['unidades','decenas','centenas','unidades de millar','decenas de millar','centenas de millar','unidades de millón'];
const POS1=['unidad','decena','centena','unidad de millar','decena de millar','centena de millar','unidad de millón'];

/* ===================== romanos y ordinales ===================== */
function roman(n){const v=[[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const [a,b] of v){while(n>=a){s+=b;n-=a}}return s}
const ORD=['','primero','segundo','tercero','cuarto','quinto','sexto','séptimo','octavo','noveno','décimo','undécimo','duodécimo','decimotercero','decimocuarto','decimoquinto','decimosexto','decimoséptimo','decimoctavo','decimonoveno','vigésimo','vigesimoprimero','vigesimosegundo','vigesimotercero','vigesimocuarto','vigesimoquinto','vigesimosexto','vigesimoséptimo','vigesimoctavo','vigesimonoveno','trigésimo'];

/* ===================== visuales ===================== */
function vert(a,b,op){
  const A=String(a),B=String(b),w=Math.max(A.length,B.length+1);
  const row=(s,pre)=>'<div class="r">'+(pre?'<span>'+pre+'</span>':'')+s.padStart(pre?w-1:w,' ').split('').map(c=>'<span>'+(c===' '?'&nbsp;':c)+'</span>').join('')+'</div>';
  return '<div class="vert">'+row(A,'')+row(B,op)+'<div class="line"></div></div>';
}
function svgAngle(deg){
  const cx=130,cy=120,L=95,a0=R(0,359)*Math.PI/180,a1=a0+deg*Math.PI/180;
  const P=(a,r)=>[cx+r*Math.cos(a),cy-r*Math.sin(a)];
  const [x0,y0]=P(a0,L),[x1,y1]=P(a1,L);let arc='';
  if(deg===90){const r=20,u=[Math.cos(a0),-Math.sin(a0)],v=[Math.cos(a1),-Math.sin(a1)];
    arc=`<path d="M${cx+u[0]*r},${cy+u[1]*r} L${cx+u[0]*r+v[0]*r},${cy+u[1]*r+v[1]*r} L${cx+v[0]*r},${cy+v[1]*r}" fill="#ffe7a3" stroke="#e09a00" stroke-width="3"/>`;}
  else{const r=30,[s0,t0]=P(a0,r),[s1,t1]=P(a1,r);arc=`<path d="M${cx},${cy} L${s0},${t0} A${r},${r} 0 ${deg>180?1:0} 0 ${s1},${t1} Z" fill="#ffe7a3" stroke="#e09a00" stroke-width="3"/>`}
  return `<svg viewBox="0 0 260 240" width="260">${arc}<line x1="${cx}" y1="${cy}" x2="${x0}" y2="${y0}" stroke="#4b33b8" stroke-width="6" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${x1}" y2="${y1}" stroke="#4b33b8" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="7" fill="#ff5fa2"/></svg>`;
}
function svgLines(kind){
  const cx=130,cy=110,th=R(0,179)*Math.PI/180,L=140;
  const seg=(t,ox,oy,col)=>`<line x1="${cx+ox-L*Math.cos(t)}" y1="${cy+oy+L*Math.sin(t)}" x2="${cx+ox+L*Math.cos(t)}" y2="${cy+oy-L*Math.sin(t)}" stroke="${col}" stroke-width="6" stroke-linecap="round"/>`;
  let s='';
  if(kind==='paralelas'){const d=R(32,48),nx=-Math.sin(th)*d,ny=-Math.cos(th)*d;s=seg(th,nx,ny,'#4b33b8')+seg(th,-nx,-ny,'#ff5fa2')}
  else if(kind==='perpendiculares'){s=seg(th,0,0,'#4b33b8')+seg(th+Math.PI/2,0,0,'#ff5fa2')}
  else{const d=(R(0,1)?R(30,55):R(125,150))*Math.PI/180;s=seg(th,0,0,'#4b33b8')+seg(th+d,0,0,'#ff5fa2')}
  return `<svg viewBox="0 0 260 220" width="260"><defs><clipPath id="cl"><rect x="6" y="6" width="248" height="208" rx="18"/></clipPath></defs><rect x="6" y="6" width="248" height="208" rx="18" fill="#f6f4ff"/><g clip-path="url(#cl)">${s}</g></svg>`;
}
function svgTri(a,b,c){
  const x=(b*b+c*c-a*a)/(2*c),y=Math.sqrt(Math.max(b*b-x*x,0));
  let pts=[[0,0],[c,0],[x,y]];
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const minx=Math.min(...xs),maxx=Math.max(...xs),maxy=Math.max(...ys);
  const sc=Math.min(200/(maxx-minx),150/maxy);
  pts=pts.map(p=>[30+(p[0]-minx)*sc,190-p[1]*sc]);
  const cxm=(pts[0][0]+pts[1][0]+pts[2][0])/3,cym=(pts[0][1]+pts[1][1]+pts[2][1])/3;
  const lab=(p,q,t)=>{let mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;const dx=mx-cxm,dy=my-cym,d=Math.hypot(dx,dy)||1;mx+=dx/d*20;my+=dy/d*20;return `<text x="${mx}" y="${my+6}" text-anchor="middle" font-family="Baloo 2" font-weight="700" font-size="19" fill="#1d1b3a">${t} cm</text>`};
  return `<svg viewBox="0 0 260 220" width="260"><polygon points="${pts.map(p=>p.join(',')).join(' ')}" fill="#ffd6e8" stroke="#ff5fa2" stroke-width="5" stroke-linejoin="round"/>${lab(pts[0],pts[1],c)}${lab(pts[1],pts[2],a)}${lab(pts[2],pts[0],b)}</svg>`;
}
const QUADS={
  'cuadrado':[[70,30],[190,30],[190,150],[70,150]],
  'rectángulo':[[25,50],[235,50],[235,140],[25,140]],
  'rombo':[[130,10],[195,90],[130,170],[65,90]],
  'romboide':[[80,40],[235,40],[180,140],[25,140]],
  'trapecio':[[85,40],[175,40],[230,140],[30,140]],
  'trapezoide':[[60,30],[195,60],[215,150],[35,130]]
};
function svgQuad(name){
  const p=QUADS[name],rot=R(-12,12);let marks='';
  if(name==='cuadrado'||name==='rectángulo'){for(let i=0;i<4;i++){const A=p[i],B=p[(i+1)%4],D=p[(i+3)%4];const r=14;const u=[(B[0]-A[0]),(B[1]-A[1])],v=[(D[0]-A[0]),(D[1]-A[1])];const lu=Math.hypot(...u),lv=Math.hypot(...v);const a=[A[0]+u[0]/lu*r,A[1]+u[1]/lu*r],c=[A[0]+v[0]/lv*r,A[1]+v[1]/lv*r];const b=[a[0]+v[0]/lv*r,a[1]+v[1]/lv*r];marks+=`<polyline points="${a.join(',')} ${b.join(',')} ${c.join(',')}" fill="none" stroke="#7b5cff" stroke-width="2.5"/>`}}
  return `<svg viewBox="0 0 260 180" width="270"><g transform="rotate(${rot} 130 90)"><polygon points="${p.map(q=>q.join(',')).join(' ')}" fill="#e6dcff" stroke="#7b5cff" stroke-width="5" stroke-linejoin="round"/>${marks}</g></svg>`;
}
function svgPizza(d,k){
  const cx=100,cy=100,r=85;let s='';
  for(let i=0;i<d;i++){const a0=-Math.PI/2+i*2*Math.PI/d,a1=a0+2*Math.PI/d;
    s+=`<path d="M${cx},${cy} L${cx+r*Math.cos(a0)},${cy+r*Math.sin(a0)} A${r},${r} 0 0 1 ${cx+r*Math.cos(a1)},${cy+r*Math.sin(a1)} Z" fill="${i<k?'#ffb347':'#fff4e0'}" stroke="#c46a00" stroke-width="4"/>`}
  return `<svg viewBox="0 0 200 200" width="190">${s}</svg>`;
}
function svgBars(cats,vals,ylabel){
  const W=320,H=230,x0=40,y0=190,top=20,max=Math.max(...vals),step=max>10?2:1,ymax=Math.ceil((max+1)/step)*step;
  const sy=(y0-top)/ymax,bw=Math.min(46,(W-x0-10)/cats.length-12);let g='';
  for(let v=0;v<=ymax;v++){const y=y0-v*sy;g+=`<line x1="${x0}" x2="${W-6}" y1="${y}" y2="${y}" stroke="${v%step===0?'#d8d3f3':'#efedf9'}" stroke-width="1.5"/>`;if(v%step===0)g+=`<text x="${x0-8}" y="${y+5}" text-anchor="end" font-size="13" font-weight="700" fill="#6b6890" font-family="Nunito">${v}</text>`}
  const cols=['#4f8cff','#ff8a3d','#22b996','#a66bff','#ff5fa2','#f2b31b'];
  cats.forEach((c,i)=>{const cw=(W-x0-10)/cats.length,x=x0+8+i*cw+(cw-bw)/2,h=vals[i]*sy;g+=`<rect x="${x}" y="${y0-h}" width="${bw}" height="${h}" rx="6" fill="${cols[i%6]}"/><text x="${x+bw/2}" y="${y0+18}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d1b3a" font-family="Nunito">${c}</text>`});
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}">${g}<line x1="${x0}" x2="${x0}" y1="${top-6}" y2="${y0}" stroke="#1d1b3a" stroke-width="2"/><line x1="${x0}" x2="${W-6}" y1="${y0}" y2="${y0}" stroke="#1d1b3a" stroke-width="2"/></svg>`;
}
function svgThermo(v){
  const top=20,bot=260,min=-20,max=20,sy=(bot-top)/(max-min),y=t=>bot-(t-min)*sy;let g='';
  for(let t=min;t<=max;t+=5){g+=`<line x1="78" x2="${t%10===0?100:92}" y1="${y(t)}" y2="${y(t)}" stroke="#1d1b3a" stroke-width="2"/><text x="108" y="${y(t)+5}" font-size="14" font-weight="800" fill="#1d1b3a" font-family="Nunito">${t>0?'+'+t:t===0?'0':'−'+(-t)}</text>`}
  for(let t=min;t<=max;t++){if(t%5)g+=`<line x1="78" x2="86" y1="${y(t)}" y2="${y(t)}" stroke="#9a96c0" stroke-width="1.2"/>`}
  return `<svg viewBox="0 0 160 300" width="140"><rect x="52" y="${top-10}" width="24" height="${bot-top+24}" rx="12" fill="#eef1ff" stroke="#9fb3ff" stroke-width="3"/><rect x="58" y="${y(v)}" width="12" height="${bot-y(v)+20}" fill="#ef5a5a"/><circle cx="64" cy="${bot+28}" r="18" fill="#ef5a5a" stroke="#9fb3ff" stroke-width="3"/>${g}</svg>`;
}
function svgRect(w,h,grid,unit){
  const s=Math.min(220/w,150/h,40),W=w*s,H=h*s,x=(280-W)/2,y=20;let g='';
  if(grid){for(let i=1;i<w;i++)g+=`<line x1="${x+i*s}" x2="${x+i*s}" y1="${y}" y2="${y+H}" stroke="#7fd3b9" stroke-width="1.5"/>`;for(let j=1;j<h;j++)g+=`<line x1="${x}" x2="${x+W}" y1="${y+j*s}" y2="${y+j*s}" stroke="#7fd3b9" stroke-width="1.5"/>`}
  return `<svg viewBox="0 0 280 ${H+70}" width="280"><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#d9f6ec" stroke="#22b996" stroke-width="4" rx="3"/>${g}<text x="${x+W/2}" y="${y+H+28}" text-anchor="middle" font-family="Baloo 2" font-weight="700" font-size="20" fill="#1d1b3a">${w} ${unit}</text><text x="${x+W+10}" y="${y+H/2+6}" font-family="Baloo 2" font-weight="700" font-size="20" fill="#1d1b3a">${h} ${unit}</text></svg>`;
}

/* ===================== generadores por concepto ===================== */
function numQ(text,answer,explain,o={}){return Object.assign({kind:'num',text,answer,explain,keys:{neg:answer<0,dec:!Number.isInteger(answer)}},o)}
function mcQ(text,answer,options,explain,o={}){return Object.assign({kind:'mc',text,answer:String(answer),options,explain},o)}

const G={};
G.valor=(lv)=>{
  const len=lv===1?R(4,5):lv===2?6:7;
  if(Math.random()<0.4){
    const parts=[];for(let p=len-1;p>=0;p--){if(p===len-1||Math.random()<0.7){parts.push(R(1,9)*Math.pow(10,p))}}
    const ans=parts.reduce((a,b)=>a+b,0);const sh=lv>1?shuffle(parts):parts;
    return numQ(`Escribe el número:<span class="big">${sh.map(fmt).join(' + ')}</span>`,ans,`Juntamos cada parte en su lugar: ${fmt(ans)}.`,{plain:sh.map(fmt).join(' + ')});
  }
  const p=R(0,len-1),d=R(1,9);const digs=[];
  for(let i=0;i<len;i++){if(i===p)digs.push(d);else{let x;do{x=R(i===len-1?1:0,9)}while(x===d);digs.push(x)}}
  const n=digs.reduce((a,x,i)=>a+x*Math.pow(10,i),0);const val=d*Math.pow(10,p);
  const ds=[];for(const q of [p-1,p+1,p+2,p-2])if(q>=0&&q<=6&&q!==p)ds.push(fmt(d*Math.pow(10,q)));ds.push(fmt(d));
  return mcQ(`¿Qué valor tiene la cifra <b>${d}</b> en este número?<span class="big">${fmt(n)}</span>`,fmt(val),opts(fmt(val),ds),`El ${d} está en las <b>${POS[p]}</b>, así que vale ${fmt(val)}.`,{plain:`Valor de la cifra ${d} en ${fmt(n)}`});
};
G.letras=(lv)=>{
  const len=lv===1?4:lv===2?R(5,6):7;const n=R(Math.pow(10,len-1),Math.pow(10,len)-1);
  const ds=new Set();let guard=0;
  while(ds.size<5&&guard++<50){const s=String(n).split('');const i=R(0,s.length-1);let nd;do{nd=R(i===0?1:0,9)}while(String(nd)===s[i]);s[i]=String(nd);ds.add(+s.join(''))}
  const dl=[...ds];
  if(Math.random()<0.5){
    return mcQ(`¿Cómo se escribe con letras?<span class="big">${fmt(n)}</span>`,cap(words(n)),opts(cap(words(n)),dl.map(x=>cap(words(x)))),`${fmt(n)} se lee: ${words(n)}.`,{wide:true,plain:`Escribir ${fmt(n)} con letras`});
  }
  return mcQ(`¿Qué número es?<br><span style="display:block;margin:12px 0;font-size:24px;color:#4b33b8">«${cap(words(n))}»</span>`,fmt(n),opts(fmt(n),dl.map(fmt)),`Es el ${fmt(n)}.`,{plain:`Número de «${words(n)}»`});
};
G.comparar=(lv)=>{
  const t=Math.random();
  if(lv>=2&&t>0.82){const len=lv===2?R(3,4):R(4,6);const ns=new Set();const base=R(Math.pow(10,len-1),Math.pow(10,len)-1);while(ns.size<5){ns.add(Math.max(1,base+R(-1,1)*R(1,9)*Math.pow(10,R(0,len-2))))}const asc=Math.random()<0.5;const arr=[...ns].sort((a,b)=>asc?a-b:b-a);return {kind:'order',text:`Ordena los números de <b>${asc?'menor a mayor':'mayor a menor'}</b>:`,items:arr.map(fmt),explain:`Compara cifra a cifra desde la izquierda: ${arr.map(fmt).join(asc?' < ':' > ')}.`,plain:`Ordenar ${asc?'asc':'desc'}: ${arr.map(fmt).join(', ')}`}}
  if(t<0.35){
    const k=lv===1?2:lv===2?3:R(4,5);const digs=Array.from({length:k},()=>R(1,9));const mayor=Math.random()<0.5;
    const s=digs.slice().sort((a,b)=>mayor?b-a:a-b).join('');
    return numQ(`¿Cuál es el número <b>${mayor?'MAYOR':'MENOR'}</b> que puedes formar con estas cifras?<span class="big">${digs.join(', ')}</span>`,+s,`Para el ${mayor?'mayor':'menor'}, ordena las cifras de ${mayor?'mayor a menor':'menor a mayor'}: ${fmt(+s)}.`,{plain:`${mayor?'Mayor':'Menor'} número con ${digs.join(', ')}`});
  }
  if(t<0.7||lv===1){
    let a,b;
    if(Math.random()<0.5){const x=R(20,lv===1?99:999),y=R(2,lv===1?20:99);a=`${fmt(x)} + ${y}`;const eq=Math.random()<0.3;const k=R(1,Math.min(5,y-1));const op=pick(['+','−']);
      if(eq){b=`${fmt(x+k)} + ${y-k}`}else{const z=x+y+R(-12,12);if(op==='+'){const p2=R(1,9);b=`${fmt(z-p2)} + ${p2}`}else{const p2=R(1,9);b=`${fmt(z+p2)} − ${p2}`}}
      const va=evalE(a),vb=evalE(b);const ans=va<vb?'<':va>vb?'>':'=';
      if(lv>=2&&Math.random()<0.4){const a2=va===vb?'=':'≠';return mcQ(`¿Es igual o distinto?<span class="big">${a} <span class="nbox">?</span> ${b}</span>`,a2,['=','≠'],`${a} = ${fmt(va)} y ${b} = ${fmt(vb)}.`,{cmp:true,plain:`${a} ? ${b}`})}
      return mcQ(`Elige el signo correcto:<span class="big">${a} <span class="nbox">?</span> ${b}</span>`,ans,['<','=','>'],`${a} = ${fmt(va)} y ${b} = ${fmt(vb)}, así que ${a} ${ans} ${b}.`,{cmp:true,plain:`${a} ? ${b}`});
    }
    const lenx=lv===1?3:lv===2?4:R(5,6);const x=R(Math.pow(10,lenx-1),Math.pow(10,lenx)-1);let y;
    const r=Math.random();if(r<0.2)y=x;else if(r<0.6){const s=String(x).split('');const i=R(1,s.length-1),j=R(0,s.length-1);[s[i],s[j]]=[s[j],s[i]];y=+s.join('');if(String(y).length<lenx)y=x+R(1,9)}else y=x+R(-50,50)*(lv===1?1:10);
    if(y<=0)y=x+1;
    const ans=x<y?'<':x>y?'>':'=';
    return mcQ(`Elige el signo correcto:<span class="big">${fmt(x)} <span class="nbox">?</span> ${fmt(y)}</span>`,ans,['<','=','>'],`Compara cifra a cifra empezando por la izquierda: ${fmt(x)} ${ans} ${fmt(y)}.`,{cmp:true,plain:`${fmt(x)} ? ${fmt(y)}`});
  }
  // acertijo del scape room
  const target=R(12,22);let good;do{const d=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,4);if(d.reduce((a,b)=>a+b,0)===target)good=+d.join('')}while(!good);
  const bad=[];let g2=0;while(bad.length<3&&g2++<500){const kind=bad.length;let n;
    if(kind===0){const d=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,3);if(d.reduce((a,b)=>a+b,0)===target)n=+d.join('')}
    else if(kind===1){const a=R(1,9),b=R(1,9);const rest=target-2*a-b;if(rest>=1&&rest<=9&&a!==b)n=+[a,b,a,rest].join('')}
    else{const d=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,4);const s=d.reduce((a,b)=>a+b,0);if(s!==target)n=+d.join('')}
    if(n)bad.push(n)}
  return mcQ(`Acertijo: ¿qué número tiene <b>cuatro cifras</b>, todas distintas, que suman <b>${target}</b>?`,fmt(good),opts(fmt(good),bad.map(fmt)),`${String(good).split('').join(' + ')} = ${target}, tiene 4 cifras y ninguna se repite.`,{plain:`Número de 4 cifras distintas que suman ${target}`});
};
function evalE(s){return s.replace(/ /g,'').split(/\s+/).reduce((acc,tok,i,arr)=>{if(i===0)return +tok;if(tok==='+'||tok==='−')return acc;const op=arr[i-1];return op==='+'?acc+(+tok):acc-(+tok)},0)}
G.series=(lv)=>{
  if(lv>=2&&Math.random()<0.2){const step=pick([2,5,10,100]);const asc=Math.random()<0.5;let start=R(10,900);const seq=Array.from({length:6},(_,i)=>asc?start+i*step:start+50*step-i*step);const parts=[];seq.forEach((v,i)=>{if(i)parts.push(', ');parts.push((i===2||i===4)?{a:[String(v),fmt(v)]}:fmt(v))});return {kind:'blanks',text:`Completa la serie (${asc?'ascendente':'descendente'}):`,parts,write:true,bank:[],explain:`Va ${asc?'sumando':'restando'} ${step} cada vez.`,plain:`Serie con huecos: ${seq.map((v,i)=>(i===2||i===4)?'_':fmt(v)).join(', ')}`}}
  const step=pick(lv===1?[1,2,10]:lv===2?[2,5,10,100]:[25,50,100,1000]);
  const asc=Math.random()<0.5;const len=6;
  let start=lv===1?R(20,900):lv===2?R(100,9000):R(1000,99000);start=Math.round(start/ (step>=100?step:1))*(step>=100?step:1);
  if(!asc)start+=step*len;
  const seq=Array.from({length:len},(_,i)=>asc?start+i*step:start-i*step);const h=R(2,len-1);
  const vis=seq.map((v,i)=>i===h?'<span class="q">?</span>':`<span>${fmt(v)}</span>`).join('');
  return numQ(`Completa la serie en orden <b>${asc?'ascendente':'descendente'}</b>:<div class="series">${vis}</div>`,seq[h],`Cada número ${asc?'suma':'resta'} ${fmt(step)}: falta el ${fmt(seq[h])}.`,{plain:`Serie ${seq.map((v,i)=>i===h?'?':fmt(v)).join(', ')}`});
};
G.romanos=(lv)=>{
  if(Math.random()<0.2){const max=lv===1?20:lv===2?50:100;const ns=new Set();while(ns.size<4)ns.add(R(1,max));const pr=[...ns].map(n=>[String(n),roman(n)]);return {kind:'match',text:'Relaciona cada número con su número romano:',pairs:pr,explain:pr.map(p=>p[0]+' = '+p[1]).join(' · '),plain:'Relacionar romanos: '+pr.map(p=>p[0]).join(', ')}}
  const max=lv===1?20:lv===2?50:100;const n=R(lv===1?1:4,max);const r=roman(n);
  const ctx=pick([`Luis <b>${r}</b> fue un rey de Francia.`,`Estoy leyendo el capítulo <b>${r}</b>.`,`El reloj de la torre marca las <b>${r}</b>.`,`Han llegado los <b>${r}</b> Juegos de la escuela.`,`El barco lleva el número <b>${r}</b>.`]);
  if(Math.random()<0.55){
    return numQ(`${ctx}<br>¿Qué número es <b>${r}</b>?<span class="big">${r}</span>`,n,`${r} = ${explRoman(n)} = ${n}.`,{plain:`${r} en arábigo`});
  }
  const bad=[roman(n+1),roman(Math.max(1,n-1)),roman(n+10>100?n-10:n+10)];
  const err=r.replace('IV','IIII').replace('IX','VIIII').replace('XL','XXXX').replace('XC','LXXXX');if(err!==r)bad.unshift(err);
  return mcQ(`¿Cómo se escribe <b>${n}</b> en números romanos?`,r,opts(r,bad.filter(x=>x&&x!==r)),`${n} = ${explRoman(n)} → ${r}. Recuerda: no se repite una letra más de tres veces.`,{plain:`${n} en romanos`});
};
function explRoman(n){const v=[[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];const p=[];for(const [a,b] of v){while(n>=a){p.push(b+' ('+a+')');n-=a}}return p.join(' + ')}
G.ordinales=(lv)=>{
  if(Math.random()<0.2){const ns=new Set();while(ns.size<4){const n=R(1,lv===1?10:30);if(n!==11&&n!==12)ns.add(n)}const pr=[...ns].map(n=>[n+'.º',ORD[n]]);return {kind:'match',text:'Relaciona cada ordinal con cómo se lee:',pairs:pr,explain:pr.map(p=>p[0]+' = '+p[1]).join(' · '),plain:'Relacionar ordinales: '+pr.map(p=>p[0]).join(', ')}}
  const max=lv===1?10:30;let n;do{n=R(1,max)}while(n===11||n===12);
  const t=Math.random();
  if(t<0.4){const ds=[];for(const d of [n-1,n+1,n+10,n-10,n+2])if(d>=1&&d<=30&&d!==11&&d!==12&&d!==n)ds.push(ORD[d]);
    return mcQ(`¿Cómo se lee este ordinal?<span class="big">${n}.º</span>`,ORD[n],opts(ORD[n],ds),`${n}.º se lee «${ORD[n]}».`,{plain:`Leer ${n}.º`})}
  if(t<0.75){const ds=[];for(const d of [n-1,n+1,n+10,n-10])if(d>=1&&d<=30&&d!==n)ds.push(d+'.º');
    return mcQ(`En una carrera, ${nm()} ha llegado en el puesto <b>${ORD[n]}</b>. ¿Qué número es?`,n+'.º',opts(n+'.º',ds),`${cap(ORD[n])} = ${n}.º`,{plain:`Ordinal «${ORD[n]}»`})}
  const tot=R(8,lv===1?12:25),p=R(2,tot-1);const name=nm();
  return numQ(`En una fila hay ${tot} niños. ${name} está en el puesto ${p}.º empezando por delante. ¿En qué puesto está contando desde atrás?`,tot-p+1,`Desde atrás: ${tot} − ${p} + 1 = ${tot-p+1}. Es el ${ORD[tot-p+1]||(tot-p+1)+'.º'}.`,{plain:`Fila de ${tot}, puesto ${p} por delante → por detrás`});
};
G.negativos=(lv)=>{
  const t=Math.random();
  if(lv===1&&t<0.5){const v=R(-4,4)*5;return numQ(`¿Qué temperatura marca el termómetro? (en grados)`,v,`El rojo llega hasta ${v<0?'−'+(-v):v} grados${v<0?': está bajo cero':''}.`,{vis:svgThermo(v),keys:{neg:true,dec:false},plain:`Termómetro marca ${v}`})}
  if(lv===1||t<0.25){const a=R(-20,10),b=R(-20,10);if(a===b)return G.negativos(lv);const ans=Math.min(a,b);
    return mcQ(`Por la mañana hay <b>${fmt(a)}°</b> y por la noche <b>${fmt(b)}°</b>. ¿Qué temperatura es más fría?`,fmt(ans)+'°',[fmt(a)+'°',fmt(b)+'°'],`Cuanto más «menos» tiene un número, más frío: ${fmt(ans)}° es más frío.`,{plain:`¿Más frío ${a} o ${b}?`})}
  if(lv===2||t<0.6){const forms=[()=>{const a=R(1,9)*10,b=a+R(1,9)*10;return [`${a} − ${b}`,a-b]},()=>{const a=-R(1,20),b=R(1,40);return [`${fmt(a)} + ${b}`,a+b]},()=>{const a=R(1,9),b=a+R(1,6);return [`${a} − ${b}`,a-b]},()=>{const a=-R(1,9)*10,b=R(1,5)*10;return [`${fmt(a)} − ${b}`,a-b]}];
    const [e,ans]=pick(forms)();return numQ(`Calcula:<span class="big">${e} =</span>`,ans,`${e} = ${fmt(ans)}. Piensa en la recta numérica: sumar es ir a la derecha y restar, a la izquierda.`,{keys:{neg:true,dec:false},plain:e})}
  if(t<0.8){const a=-R(1,9),k=R(2,4),s=R(1,3);let e=`${fmt(a)}`;let v=a;for(let i=0;i<k;i++){e+=` − ${s}`;v-=s}return numQ(`Calcula:<span class="big">${e} =</span>`,v,`${e} = ${fmt(v)}.`,{keys:{neg:true,dec:false},plain:e})}
  const an=[['el pez globo',R(1,4)*10],['el cangrejo',R(1,3)*5],['la medusa',R(5,9)*10],['el pez de rayas',R(10,30)*10]];const [A,B]=shuffle(an).slice(0,2);
  return numQ(`${cap(A[0])} está a <b>−${A[1]} m</b> de profundidad y ${B[0]} a <b>−${B[1]} m</b>. ¿Cuántos metros de diferencia hay entre los dos?`,Math.abs(A[1]-B[1]),`De −${Math.min(A[1],B[1])} a −${Math.max(A[1],B[1])} hay ${Math.abs(A[1]-B[1])} m.`,{unit:'m',plain:`Diferencia entre −${A[1]} m y −${B[1]} m`});
};
G.sumas=(lv)=>{
  let a,b;if(lv===1){a=R(100,699);b=R(10,299)}else if(lv===2){a=R(300,999);b=R(150,999)}else{a=R(1000,7999);b=R(500,4999)}
  const s=a+b;if(Math.random()<0.6)return numQ(`Resuelve:`,s,`${fmt(a)} + ${fmt(b)} = ${fmt(s)}. Empieza por las unidades y no olvides las que te llevas.`,{vis:vert(a,b,'+'),plain:`${a} + ${b}`});
  return numQ(`Resuelve:<span class="big">${fmt(a)} + ${fmt(b)} =</span>`,s,`${fmt(a)} + ${fmt(b)} = ${fmt(s)}.`,{plain:`${a} + ${b}`});
};
G.restas=(lv)=>{
  let a,b;if(lv===1){a=R(40,199);b=R(11,a-5)}else if(lv===2){a=R(300,999);b=R(100,a-20)}else{a=pick([R(2000,9999),R(1,9)*1000+R(0,9)])+(Math.random()<.3?0:0);if(a<1500)a+=2000;b=R(500,a-100)}
  const s=a-b;if(Math.random()<0.6)return numQ(`Resuelve:`,s,`${fmt(a)} − ${fmt(b)} = ${fmt(s)}. Si arriba hay menos, pide prestado a la cifra de la izquierda. Comprueba: ${fmt(s)} + ${fmt(b)} = ${fmt(a)}.`,{vis:vert(a,b,'−'),plain:`${a} − ${b}`});
  return numQ(`Resuelve:<span class="big">${fmt(a)} − ${fmt(b)} =</span>`,s,`${fmt(a)} − ${fmt(b)} = ${fmt(s)}.`,{plain:`${a} − ${b}`});
};
G.tablas=(lv)=>{
  if(lv>=2&&Math.random()<0.2){const set=lv===2?[6,7,8,9]:[3,4,6,7,8,9,11,12];const pr=[];const seen=new Set();let g=0;while(pr.length<4&&g++<100){const a=pick(set),b=R(2,10);if(!seen.has(a*b)){seen.add(a*b);pr.push([`${a} × ${b}`,String(a*b)])}}return {kind:'match',text:'Relaciona cada operación con su resultado:',pairs:pr,explain:pr.map(p=>p[0]+' = '+p[1]).join(' · '),plain:'Relacionar: '+pr.map(p=>p[0]).join(', ')}}
  const set=lv===1?[2,3,4,5,10]:lv===2?[6,7,8,9]:[3,4,6,7,8,9,11,12];
  let a=pick(set),b=R(2,10);if(lv===3&&a>10)b=R(2,9);if(Math.random()<0.5)[a,b]=[b,a];
  const p=a*b;
  if(Math.random()<0.25){const ds=[p+a,p-a,p+b,p-b,p+1,p+10].filter(x=>x>0&&x!==p);
    return mcQ(`Elige el resultado:<span class="big">${a} × ${b} =</span>`,p,opts(p,ds),`${a} × ${b} = ${p}.`,{plain:`${a} × ${b}`,meta:{a,b}})}
  return numQ(`Calcula mentalmente:<span class="big">${a} × ${b} =</span>`,p,`${a} × ${b} = ${p}. ${a<=10&&b<=10?'Truco: '+(Math.min(a,b))+' veces '+Math.max(a,b)+'.':''}`,{plain:`${a} × ${b}`,meta:{a,b}});
};
G.multiplicar=(lv)=>{
  if(lv===3&&Math.random()<0.5){const x=R(2,9),y=R(2,9);const forms=[[x*10,y],[x,y*100],[x*10,y*10],[x*100,y]];const [a,b]=pick(forms);
    return numQ(`Calcula mentalmente:<span class="big">${fmt(a)} × ${fmt(b)} =</span>`,a*b,`${x} × ${y} = ${x*y} y luego añadimos los ceros: ${fmt(a*b)}.`,{plain:`${a} × ${b}`})}
  const a=lv===1?R(12,49):lv===2?R(51,99):R(102,599),b=R(2,9),p=a*b;
  let ex=`${fmt(a)} × ${b} = ${fmt(p)}.`;
  if(a<100){const d=Math.floor(a/10)*10,u=a%10;ex=`Descompón: ${d} × ${b} = ${d*b} y ${u} × ${b} = ${u*b}. ${d*b} + ${u*b} = ${p}.`}
  return numQ(`Resuelve:`,p,ex,{vis:vert(a,b,'×'),plain:`${a} × ${b}`});
};
G.dividir=(lv)=>{
  if(lv>=2&&Math.random()<0.3){const g=Math.random()<0.5;const k=R(2,6),per=R(2,8),tot=k*per;
    const txt=g?`Hay ${tot} zumos y los guardamos en cajas de ${per}. ¿Cuántas cajas necesitamos? ¿Hemos repartido o agrupado?`:`Hay ${tot} zumos y los damos por igual a ${k} hermanas. ¿Hemos repartido o agrupado?`;
    return mcQ(txt,g?'Agrupado':'Repartido',['Repartido','Agrupado'],g?`Hacemos grupos de ${per}: es <b>agrupar</b>. ${tot} : ${per} = ${k} cajas.`:`Damos lo mismo a cada una: es <b>repartir</b>. ${tot} : ${k} = ${per} para cada una.`,{plain:'¿Repartir o agrupar?'})}
  const d=lv===1?R(2,5):R(2,9),q=lv===3?R(4,12):R(2,10),n=d*q;
  if(lv===3&&Math.random()<0.4){const qq=R(11,40),dd=pick([2,3,4]);return numQ(`Divide:<span class="big">${qq*dd} : ${dd} =</span>`,qq,`${qq*dd} : ${dd} = ${qq}, porque ${qq} × ${dd} = ${qq*dd}.`,{plain:`${qq*dd} : ${dd}`})}
  return numQ(`Divide:<span class="big">${n} : ${d} =</span>`,q,`${n} : ${d} = ${q}, porque ${q} × ${d} = ${n}. Dividir es la operación contraria a multiplicar.`,{plain:`${n} : ${d}`});
};
G.valorn=(lv)=>{
  const box='<span class="nbox">n</span>';const max=lv===1?20:lv===2?99:99;
  const forms=lv===1?['a+n','a-n','a+b']:lv===2?['a+n','a-n','n+a','a×n','a-b']:['a×n','n×a','a+n','a-n','a×b'];
  const f=pick(forms);let e,ans,ex;
  if(f==='a+n'||f==='n+a'){const a=R(2,max-10),c=R(a+1,Math.min(max,a+40));ans=c-a;e=f==='a+n'?`${a} + ${box} = ${c}`:`${box} + ${a} = ${c}`;ex=`n = ${c} − ${a} = ${ans}.`}
  else if(f==='a-n'){const a=R(8,max),c=R(1,a-1);ans=a-c;e=`${a} − ${box} = ${c}`;ex=`n = ${a} − ${c} = ${ans}.`}
  else if(f==='a×n'||f==='n×a'){const a=R(2,lv===3?12:9),b=R(2,10);ans=b;const c=a*b;e=f==='a×n'?`${a} × ${box} = ${c}`:`${box} × ${a} = ${c}`;ex=`¿Qué número por ${a} da ${c}? ${c} : ${a} = ${b}.`}
  else if(f==='a+b'){const a=R(2,12),b=R(2,9);ans=a+b;e=`${a} + ${b} = ${box}`;ex=`${a} + ${b} = ${ans}.`}
  else if(f==='a-b'){const a=R(20,70),b=R(2,9);ans=a-b;e=`${a} − ${b} = ${box}`;ex=`${a} − ${b} = ${ans}.`}
  else{const a=R(3,9),b=R(3,9);ans=a*b;e=`${a} × ${b} = ${box}`;ex=`${a} × ${b} = ${ans}.`}
  return numQ(`Encuentra el valor de <b>n</b>:<span class="big">${e}</span>`,ans,ex,{plain:e.replace(/<[^>]+>/g,'').replace('n','n')});
};
G.problemas=(lv)=>{
  const P1=[
    ()=>{const a=R(5,12),n=nm();return [`${n} tiene ${a} años y su hermana tiene el <b>doble</b>. ¿Cuántos años tiene su hermana?`,2*a,`El doble es multiplicar por 2: ${a} × 2 = ${2*a}.`,'años']},
    ()=>{const c=2*R(3,12);return [`${nm()} cuenta ${c} calcetines en su cajón. ¿Cuántos <b>pares</b> de calcetines tiene?`,c/2,`Un par son 2: ${c} : 2 = ${c/2}.`,'pares']},
    ()=>{const a=R(3,15),b=R(3,12),x=nm(),y=nm();return [`${x} tiene ${a} globos y ${y} tiene ${b} <b>más</b> que ${x}. ¿Cuántos globos tiene ${y}?`,a+b,`${a} + ${b} = ${a+b}.`,'globos']},
    ()=>{const k=R(2,6),m=R(2,9);return [`${k} amigos tienen ${m} cromos cada uno. ¿Cuántos cromos tienen en total?`,k*m,`${k} × ${m} = ${k*m}.`,'cromos']},
    ()=>{const a=R(2,8),b=R(1,6),c=R(1,5),t=a+b+c+R(1,10);return [`En la cocina hay ${t} huevos. ${nm()} usa ${a}, ${nm()} coge ${b} y ${nm()} coge ${c}. ¿Cuántos huevos quedan?`,t-a-b-c,`${t} − ${a} − ${b} − ${c} = ${t-a-b-c}.`,'huevos']},
    ()=>{const k=R(2,7);return [`Si cada día camino ${k} km, ¿cuántos kilómetros caminaré en ${R(0,1)?'una semana (7 días)':'5 días'}?`,null,null,'km',k]},
  ];
  const P2=[
    ()=>{const d=R(120,899);return [`${nm()} ha viajado en autobús a una ciudad que está a ${d} km. ¿Cuántos kilómetros recorre entre la ida y la vuelta?`,2*d,`Ida y vuelta es dos veces: ${d} × 2 = ${2*d}.`,'km']},
    ()=>{const y=R(400,900),x=R(150,y-50);return [`${nm()} ahorra para un viaje que cuesta ${y} €. Ya tiene ${x} €. ¿Cuánto le falta?`,y-x,`${y} − ${x} = ${y-x} €.`,'€']},
    ()=>{const a=R(500,999),b=R(100,a-100);return [`Tenía ${a} € ahorrados y me compré una tele. Ahora me quedan ${b} €. ¿Cuánto costó la tele?`,a-b,`${a} − ${b} = ${a-b} €.`,'€']},
    ()=>{const k=R(2,8);return [`${nm()} compra ${k} docenas de huevos. ¿Cuántos huevos tiene?`,12*k,`Una docena son 12: ${k} × 12 = ${12*k}.`,'huevos']},
    ()=>{const k=R(2,9),p=R(3,9);return [`Hay que repartir ${k*p} balones en ${k} cestas por igual. ¿Cuántos balones van en cada cesta?`,p,`${k*p} : ${k} = ${p}.`,'balones']},
    ()=>{const d=R(4,10),p=R(2,4);return [`${nm()} tiene un paquete de ${d*p} galletas y se come ${p} cada día. ¿Para cuántos días tiene?`,d,`${d*p} : ${p} = ${d} días.`,'días']},
    ()=>{const m=R(2,6);return [`Tengo ${m} manzanas y me como media cada día. ¿Cuántos días me duran?`,2*m,`Cada manzana da para 2 días: ${m} × 2 = ${2*m}.`,'días']},
  ];
  const P3=[
    ()=>{const s=R(105,299);return [`La granja de mi tía es un cuadrado de ${s} m de lado. ¿Cuántos metros de valla necesita para rodearla?`,4*s,`Un cuadrado tiene 4 lados iguales: ${s} × 4 = ${4*s} m.`,'m']},
    ()=>{const a=R(15,30);return [`En los dardos he hecho ${a} puntos tres veces. ¿Cuántos puntos me faltan para llegar a 100?`,100-3*a,`${a} × 3 = ${3*a}; 100 − ${3*a} = ${100-3*a}.`,'puntos']},
    ()=>{const w=R(2,5),p=R(100,450),B=w*p+R(50,600);return [`${nm()} tiene ${B} € y se apunta a un curso de ${w} semanas que cuesta ${p} € cada semana. ¿Cuánto dinero le sobra?`,B-w*p,`${p} × ${w} = ${w*p}; ${B} − ${w*p} = ${B-w*p} €.`,'€']},
    ()=>{const pi=R(4,9),ma=R(1,3);return [`Una piña y una manzana cuestan ${pi+ma} €. Dos piñas y una manzana cuestan ${2*pi+ma} €. ¿Cuánto cuesta una piña?`,pi,`La diferencia entre las dos compras es una piña: ${2*pi+ma} − ${pi+ma} = ${pi} €.`,'€']},
    ()=>{const [a,b]=pick([[2,5],[2,3],[3,4],[3,5]]),N=pick([30,40,60]);const l=a*b;return [`Un conejo sube una escalera de ${N} escalones saltando de ${a} en ${a} y una liebre de ${b} en ${b}. ¿En cuántos escalones pisan los dos?`,Math.floor(N/l),`Coinciden en los múltiplos de ${l}: ${Array.from({length:Math.floor(N/l)},(_,i)=>(i+1)*l).join(', ')}.`,'escalones']},
    ()=>{const k=R(2,5);return [`¿Cuántos <b>cuartos</b> de pizza hay en ${k} pizzas y media?`,4*k+2,`Cada pizza tiene 4 cuartos: ${k} × 4 = ${4*k}, y media pizza son 2 cuartos más: ${4*k+2}.`,'cuartos']},
  ];
  const pool=lv===1?P1:lv===2?P1.concat(P2,P2):P2.concat(P3,P3);
  let [t,ans,ex,unit,extra]=pick(pool)();
  if(ans===null){const days=t.includes('7 días')?7:5;ans=extra*days;ex=`${extra} × ${days} = ${ans} km.`}
  return numQ(t,ans,ex,{unit,plain:t.replace(/<[^>]+>/g,'')});
};
G.dinero=(lv)=>{
  if(lv===1){const t=Math.random();
    if(t<0.4){const c=R(1,9)*50+pick([0,0,10,20]);return numQ(`¿Cuántos euros son <b>${c} céntimos</b>?`,c/100,`100 céntimos = 1 €. ${c} cts. = ${fmt(c/100)} €.`,{unit:'€',keys:{neg:false,dec:true},plain:`${c} cts. en €`})}
    if(t<0.7){const e=R(1,5),c=pick([10,20,25,50,75]);return numQ(`¿Cuántos céntimos son <b>${e},${String(c).padStart(2,'0')} €</b>?`,e*100+c,`1 € = 100 cts.: ${e} × 100 + ${c} = ${e*100+c} cts.`,{unit:'cts.',plain:`${e},${c} € en céntimos`})}
    const e=R(1,8),c=pick([50,20,10]);return numQ(`Escribe en euros: <b>${e} € y ${c} cts.</b>`,e+c/100,`${e} € y ${c} cts. = ${fmt(e+c/100)} €.`,{unit:'€',keys:{neg:false,dec:true},plain:`${e} € y ${c} cts.`})}
  if(lv===2){const a=R(10,199)/10,b=R(10,199)/10;const plus=Math.random()<0.6;const [x,y]=plus?[a,b]:[Math.max(a,b),Math.min(a,b)];const ans=Math.round((plus?x+y:x-y)*10)/10;
    return numQ(`Resuelve:<span class="big">${fmt(x)} ${plus?'+':'−'} ${fmt(y)} =</span>`,ans,`Coloca la coma debajo de la coma: ${fmt(x)} ${plus?'+':'−'} ${fmt(y)} = ${fmt(ans)}.`,{keys:{neg:false,dec:true},plain:`${fmt(x)} ${plus?'+':'−'} ${fmt(y)}`})}
  if(Math.random()<0.5){const p=R(105,495)/100,pay=pick([5,10]);const ans=Math.round((pay-p)*100)/100;
    return numQ(`${nm()} compra una agenda que cuesta <b>${eur(p)}</b> y paga con un billete de ${pay} €. ¿Cuánto le devuelven?`,ans,`${pay} − ${fmt(p)} = ${fmt(ans)} € (${Math.round(ans*100)} cts.).`,{unit:'€',keys:{neg:false,dec:true},plain:`Cambio de ${pay} € pagando ${fmt(p)} €`})}
  const a=R(100,2000)/100,b=R(100,999)/100;const plus=Math.random()<0.6;const [x,y]=plus?[a,b]:[Math.max(a,b),Math.min(a,b)];const ans=Math.round((plus?x+y:x-y)*100)/100;
  return numQ(`Resuelve:<span class="big">${fmt(x)} ${plus?'+':'−'} ${fmt(y)} =</span>`,ans,`Coma debajo de coma: ${fmt(x)} ${plus?'+':'−'} ${fmt(y)} = ${fmt(ans)}.`,{keys:{neg:false,dec:true},plain:`${fmt(x)} ${plus?'+':'−'} ${fmt(y)}`});
};
G.fracciones=(lv)=>{
  if(lv===1){
    if(Math.random()<0.6){const d=pick([2,3,4,6,8]),k=R(1,d-1);const ds=[`${d-k}/${d}`,`${k}/${d+1}`,`${d}/${k}`,`${k+1}/${d}`].filter(x=>x!==`${k}/${d}`);
      return mcQ(`¿Qué fracción de la pizza está coloreada?`,`${k}/${d}`,opts(`${k}/${d}`,ds),`Hay ${d} trozos iguales y ${k} coloreados: ${k}/${d}.`,{vis:svgPizza(d,k),plain:`Pizza ${k}/${d}`})}
    const h=pick([2,4]),x=h*R(2,10);return numQ(`¿Cuánto es ${h===2?'la <b>mitad</b>':'<b>un cuarto</b>'} de ${x}?`,x/h,`${h===2?'La mitad':'Un cuarto'} es dividir entre ${h}: ${x} : ${h} = ${x/h}.`,{plain:`${h===2?'Mitad':'Cuarto'} de ${x}`})}
  if(lv===2){const t=Math.random();
    if(t<0.35){const k=R(1,5);return numQ(`¿Cuántas <b>mitades</b> hay en ${k} naranjas y media?`,2*k+1,`Cada naranja tiene 2 mitades: ${k} × 2 = ${2*k}, más la media: ${2*k+1}.`,{plain:`Mitades en ${k} naranjas y media`})}
    if(t<0.65){const k=R(1,3);return numQ(`Si de una tarta te comes ${k===1?'un cuarto':k===2?'dos cuartos':'tres cuartos'}, ¿cuántos cuartos te quedan?`,4-k,`Una tarta entera tiene 4 cuartos: 4 − ${k} = ${4-k}.`,{plain:`Cuartos que quedan tras comer ${k}`})}
    const [f,c]=pick([['1/2',50],['1/4',25],['3/4',75],['1/5',20],['2/5',40],['1/10',10]]);return numQ(`¿Cuántos céntimos son <b>${f}</b> de euro?`,c,`1 € = 100 cts. ${f} de 100 = ${c} cts.`,{unit:'cts.',plain:`${f} de euro en céntimos`})}
  if(Math.random()<0.5){const s=R(60,85);const reb=100-s;const yes=reb>25;
    return mcQ(`Una bici costaba <b>100 €</b> y en rebajas cuesta <b>${s} €</b>. ¿Está rebajada <b>más de una cuarta parte</b> de su precio?`,yes?'Sí':'No',['Sí','No'],`Un cuarto de 100 es 25. Le han quitado ${reb} €, que es ${yes?'más':'menos'} de 25.`,{plain:`Rebaja de 100 a ${s}: ¿más de 1/4?`})}
  const tot=pick([100,80,60,200]),left=R(2,Math.floor(tot*0.9/10))*10;const yes=left<tot/2;
  return mcQ(`${nm()} va en coche a una ciudad a <b>${tot} km</b>. Le quedan <b>${left} km</b>. ¿Ha recorrido más de la mitad del camino?`,yes?'Sí':'No',['Sí','No'],`La mitad de ${tot} es ${tot/2}. Ha recorrido ${tot-left} km, que es ${yes?'más':tot-left===tot/2?'justo la mitad, no más':'menos'} de ${tot/2}.`,{plain:`${tot} km, quedan ${left}: ¿más de la mitad?`});
};
function hm(m){m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function dur(m){const h=Math.floor(m/60),mi=m%60;return (h?h+' h':'')+(h&&mi?' y ':'')+(mi?mi+' min':'')||'0 min'}
const HOURW=['doce','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once'];
function horaTxt(h){h=((h%12)+12)%12;return (h===1?'la ':'las ')+HOURW[h]}
function timeWords(h,m){
  if(m===0)return cap(horaTxt(h))+' en punto';
  if(m<=30)return cap(horaTxt(h))+' y '+(m===15?'cuarto':m===30?'media':w99(m));
  return cap(horaTxt(h+1))+' menos '+(m===45?'cuarto':w99(60-m));
}
const h12=(h,m)=>(((h%12)||12)+':'+String(m).padStart(2,'0'));
function svgClock(h,m,size=210){
  const c=110,r=96;let g='';
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180,big=i%5===0;const r1=big?82:88;g+=`<line x1="${c+r1*Math.sin(a)}" y1="${c-r1*Math.cos(a)}" x2="${c+92*Math.sin(a)}" y2="${c-92*Math.cos(a)}" stroke="${big?'#1d1b3a':'#b9b4dc'}" stroke-width="${big?3.5:1.5}"/>`}
  for(let n=1;n<=12;n++){const a=n*30*Math.PI/180;g+=`<text x="${c+68*Math.sin(a)}" y="${c-68*Math.cos(a)+7}" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="20" fill="#1d1b3a">${n}</text>`}
  const ha=((h%12)+m/60)*30*Math.PI/180,ma=m*6*Math.PI/180;
  return `<svg viewBox="0 0 220 220" width="${size}" class="clock"><circle cx="${c}" cy="${c}" r="${r+6}" fill="#7b5cff"/><circle cx="${c}" cy="${c}" r="${r}" fill="#fff"/>${g}
  <line class="hh" x1="${c}" y1="${c}" x2="${c+45*Math.sin(ha)}" y2="${c-45*Math.cos(ha)}" stroke="#ff5fa2" stroke-width="9" stroke-linecap="round"/>
  <line class="mh" x1="${c}" y1="${c}" x2="${c+74*Math.sin(ma)}" y2="${c-74*Math.cos(ma)}" stroke="#4b33b8" stroke-width="6" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="7" fill="#1d1b3a"/></svg>`;
}
function hmBlanks(H,M){return [{a:[String(H)]},' h  y  ',{a:[String(M),String(M).padStart(2,'0')]},' min']}
G.tiempo=(lv)=>{
  const t=Math.random();
  if(lv===1){
    if(t<0.35){const [txt,v]=pick([['1 hora',60],['media hora',30],['un cuarto de hora',15],['1 h y cuarto',75],['1 h y media',90],['2 horas',120],['tres cuartos de hora',45]]);return numQ(`¿Cuántos minutos son <b>${txt}</b>?`,v,`1 hora = 60 minutos. ${cap(txt)} = ${v} min.`,{unit:'min',plain:`${txt} en minutos`,meta:{min:v}})}
    if(t<0.65){const every=R(3,15),st=R(8,19)*60+R(0,11)*5;const ans=hm(st+every);
      return mcQ(`Un autobús pasa cada <b>${every} minutos</b>. Son las <b>${hm(st)}</b> y acaba de irse uno. ¿A qué hora llega el siguiente?`,ans,opts(ans,[hm(st+every+5),hm(st+every-1),hm(st+every*2),hm(st+60+every)]),`${hm(st)} + ${every} min = ${ans}.`,{plain:`Bus cada ${every} min desde ${hm(st)}`,meta:{start:st,dur:every}})}
    const H=R(1,3),M=pick([10,20,30,40,45,50]);return numQ(`¿Cuántos minutos son <b>${H} h y ${M} min</b>?`,H*60+M,`${H} h = ${H*60} min. ${H*60} + ${M} = ${H*60+M} min.`,{unit:'min',plain:`${H} h ${M} min en minutos`,meta:{min:H*60+M}});
  }
  if(lv===2){
    if(t<0.35){const st=R(9,20)*60+pick([0,15,30,45]),d=pick([45,60,75,90,105,120,135]);const ans=hm(st+d);const what=pick(['La película empieza','El partido empieza','La excursión sale','La clase de natación empieza']);
      return mcQ(`${what} a las <b>${hm(st)}</b> y dura <b>${dur(d)}</b>. ¿A qué hora termina?`,ans,opts(ans,[hm(st+d+15),hm(st+d-15),hm(st+d+60),hm(st+d-10)]),`${hm(st)} + ${dur(d)} = ${ans}.`,{plain:`${hm(st)} + ${dur(d)}`,meta:{start:st,dur:d}})}
    if(t<0.7){const a=pick([25,35,40,45,50,55]),b=pick([20,25,30,35,40,45,50]);const s=a+b;
      return {kind:'blanks',text:`Suma los minutos y escribe el resultado en horas y minutos:<span class="big">${a} min + ${b} min</span>`,parts:hmBlanks(Math.floor(s/60),s%60),write:true,bank:[],explain:`${a} + ${b} = ${s} min. Como 60 min son 1 hora: ${s} min = ${Math.floor(s/60)} h y ${s%60} min.`,plain:`${a} min + ${b} min en h y min`,meta:{a,b,op:'+'}}}
    const mins=R(65,190);return {kind:'blanks',text:`Pasa a horas y minutos:<span class="big">${mins} minutos</span>`,parts:hmBlanks(Math.floor(mins/60),mins%60),write:true,bank:[],explain:`En ${mins} min caben ${Math.floor(mins/60)} veces 60 (${Math.floor(mins/60)} h) y sobran ${mins%60} min.`,plain:`${mins} min en h y min`,meta:{min:mins}};
  }
  if(t<0.3){const a=R(1,2)*60+pick([15,25,30,40,45]),b=R(0,1)*60+pick([20,35,40,50]);const s=a+b;
    return {kind:'blanks',text:`Viajo <b>${dur(a)}</b> en tren y luego <b>${dur(b)}</b> en autobús. ¿Cuánto tiempo he estado viajando?`,parts:hmBlanks(Math.floor(s/60),s%60),write:true,bank:[],explain:`Horas con horas y minutos con minutos. Si los minutos pasan de 60, son 1 h más: ${dur(s)}.`,plain:`${dur(a)} + ${dur(b)}`,meta:{a,b,op:'+'}}}
  if(t<0.55){const st=R(8,17)*60+pick([10,20,40,45,50]),d=R(45,150);const en=st+d;
    return {kind:'blanks',text:`El tren sale a las <b>${hm(st)}</b> y llega a las <b>${hm(en)}</b>. ¿Cuánto dura el viaje?`,parts:hmBlanks(Math.floor(d/60),d%60),write:true,bank:[],explain:`De ${hm(st)} a ${hm(en)} hay ${dur(d)}. Truco: ve primero hasta la hora en punto y suma lo que queda.`,plain:`De ${hm(st)} a ${hm(en)}`,meta:{start:st,end:en}}}
  if(t<0.8){const a=R(1,2)*60+pick([0,15,30]),b=a+pick([25,35,45,65,70]);const d=b-a;
    return mcQ(`La familia de ${nm()} condujo <b>${dur(a)}</b> y la de ${nm()} <b>${dur(b)}</b>. ¿Cuánto tiempo más condujo la segunda?`,dur(d),opts(dur(d),[dur(d+10),dur(d+60),dur(Math.max(5,d-10)),dur(d+5)]),`${dur(b)} − ${dur(a)} = ${dur(d)}.`,{plain:`${dur(b)} − ${dur(a)}`,meta:{a:b,b:a,op:'-'}})}
  const ps=[15,50,10];const s=ps.reduce((x,y)=>x+y,0);
  return mcQ(`En el cole salen al patio 15 min por la mañana, 50 min después de comer y 10 min por la tarde. ¿Salen más de 1 hora en total?`,'Sí',['Sí','No'],`15 + 50 + 10 = ${s} min, que es más de 60 min: ${dur(s)}.`,{plain:'Recreos 15+50+10 > 1 h',meta:{a:65,b:10,op:'+'}});
};
G.reloj=(lv)=>{
  const t=Math.random();
  if(lv===1){const h=R(1,12),m=pick([0,15,30,45]);
    if(t<0.6){const right=timeWords(h,m);const ds=[timeWords(h,(m+15)%60),timeWords(h%12+1,m),timeWords(m===0?3:(m/5)%12||12,(h%12)*5),timeWords(h,(m+30)%60)];
      return mcQ('¿Qué hora marca el reloj?',right,opts(right,ds),`La aguja corta (rosa) marca la hora y la larga (morada) los minutos. ${right}.`,{vis:svgClock(h,m),plain:`Leer reloj ${h12(h,m)}`,meta:{h,m}})}
    return {kind:'clock',text:`Pon el reloj a <b>${timeWords(h,m).toLowerCase()}</b>.`,target:{h,m},explain:`La aguja larga va al ${m===0?12:m/5} y la corta ${m===0?'justo en el':'cerca del'} ${h}.`,plain:`Poner reloj a ${h12(h,m)}`,meta:{h,m}};
  }
  if(lv===2){const h=R(1,12),m=R(0,11)*5;
    if(t<0.45){const right=h12(h,m);const ds=[h12((m/5)||12,(h%12)*5),h12(h,(m+5)%60),h12(h===1?12:h-1,m),h12(h,(m+55)%60)];
      return mcQ('¿Qué hora marca el reloj?',right,opts(right,ds),`La aguja larga señala el ${m===0?12:m/5}: son ${m} minutos (cuenta de 5 en 5). La corta ha pasado el ${h}. Son las ${right} (${timeWords(h,m).toLowerCase()}).`,{vis:svgClock(h,m),plain:`Leer reloj ${right}`,meta:{h,m}})}
    if(t<0.75)return {kind:'clock',text:`Pon el reloj a las <b>${h12(h,m)}</b>.`,target:{h,m},explain:`Minutos: ${m} → la aguja larga en el ${m===0?12:m/5} (cada número son 5 min). Hora: la corta cerca del ${h}.`,plain:`Poner reloj a ${h12(h,m)}`,meta:{h,m}};
    const H=R(13,22),M=pick([0,15,30,45]);const right=timeWords(H-12,M)+' de la '+(H<21?'tarde':'noche');
    return mcQ(`En el horario pone <b>${H}:${String(M).padStart(2,'0')}</b>. ¿Cómo se dice?`,right,opts(right,[timeWords(H-10,M)+' de la tarde',timeWords(H-12,(M+30)%60)+' de la '+(H<21?'tarde':'noche'),timeWords(H-11,M)+' de la '+(H<21?'tarde':'noche')]),`A partir de las 12, resta 12: ${H} − 12 = ${H-12}.`,{plain:`${H}:${M} en palabras`,meta:{h:H,m:M}});
  }
  const h=R(1,11),m=R(0,11)*5;
  if(t<0.4){const add=pick([20,25,35,40,45,50,70,85]);const tot=h*60+m+add;const nh=Math.floor(tot/60)%12||12,nmn=tot%60;const right=h12(nh,nmn);
    return mcQ(`El reloj marca esta hora. ¿Qué hora será dentro de <b>${dur(add)}</b>?`,right,opts(right,[h12(nh,(nmn+10)%60),h12(nh===1?12:nh-1,nmn),h12(nh%12+1,nmn),h12(nh,(nmn+50)%60)]),`Ahora son las ${h12(h,m)}. Sumo ${dur(add)}: ${right}.`,{vis:svgClock(h,m),plain:`Reloj ${h12(h,m)} + ${dur(add)}`,meta:{h,m,add}})}
  if(t<0.7){const add=pick([25,40,55,75,90]);const tot=h*60+m+add;const nh=Math.floor(tot/60)%12||12,nmn=tot%60;
    return {kind:'clock',text:`Son las <b>${h12(h,m)}</b>. Pon en el reloj la hora que será dentro de <b>${dur(add)}</b>.`,target:{h:nh,m:nmn},start:{h,m},explain:`${h12(h,m)} + ${dur(add)} = ${h12(nh,nmn)}.`,plain:`Poner ${h12(h,m)} + ${dur(add)}`,meta:{h:nh,m:nmn}}}
  const target=(h+1)*60;const now=h*60+m+(m===0?R(1,9)*5:0);const left=target-now;
  return numQ(`Son las <b>${hm(now)}</b>. ¿Cuántos minutos faltan para las <b>${hm(target)}</b>?`,left,`De ${hm(now)} a ${hm(target)} faltan ${left} min (60 − ${now%60}).`,{unit:'min',vis:svgClock(Math.floor(now/60),now%60,170),plain:`Minutos de ${hm(now)} a ${hm(target)}`,meta:{start:now,end:target}});
};
const UNITS={l:['metro','centímetro','kilómetro'],m:['gramo','kilogramo'],c:['litro','mililitro']};
const UOBJ=[['la longitud de un lápiz','centímetro',['kilómetro','kilogramo','litro']],['la altura de una puerta','metro',['kilómetro','gramo','mililitro']],['la distancia de Ávila a Madrid','kilómetro',['centímetro','kilogramo','litro']],['la masa de un perro','kilogramo',['gramo','metro','litro']],['la masa de una goma de borrar','gramo',['kilogramo','metro','litro']],['el agua de una piscina','litro',['mililitro','kilómetro','kilogramo']],['la medicina de una cucharita','mililitro',['litro','metro','kilogramo']],['la longitud de un autobús','metro',['kilómetro','centímetro','litro']],['la masa de una sandía','kilogramo',['gramo','litro','metro']],['la longitud de una hormiga','centímetro',['metro','kilómetro','gramo']],['el zumo de una botella grande','litro',['mililitro','metro','gramo']]];
G.unidades=(lv)=>{
  if(Math.random()<0.18){const cats=['Longitud','Masa','Capacidad'];const pool=[['metro',0],['kilómetro',0],['centímetro',0],['milímetro',0],['gramo',1],['kilogramo',1],['litro',2],['mililitro',2],['centilitro',2]];const it=shuffle(pool).slice(0,6);return {kind:'classify',text:'¿Qué mide cada unidad?',cats,items:it.map(([t,c])=>({t:cap(t),c:cats[c]})),explain:'Longitud: metro, kilómetro, centímetro, milímetro. Masa: gramo, kilogramo. Capacidad: litro, mililitro, centilitro.',plain:'Clasificar unidades'}}
  const t=Math.random();
  if(lv===1||t<0.25){const [o,u,w]=pick(UOBJ);return mcQ(`¿Qué unidad usarías para medir <b>${o}</b>?`,cap(u),opts(cap(u),w.map(cap)),`Para ${o} lo más adecuado es el ${u}.`,{plain:`Unidad para ${o}`})}
  if(t<0.45){const [s,ok,bad]=pick([['Una pecera contiene 3 ml de agua.','litros',['mililitros','kilogramos','metros']],['Una niña pesa 26 g.','kilogramos',['gramos','litros','metros']],['Laura mide 1,50 km de altura.','metros',['kilómetros','litros','gramos']],['Una cuerda mide 30 km de largo.','metros',['kilómetros','gramos','litros']],['Hay 33 l de zumo en una lata.','centilitros',['litros','kilómetros','kilogramos']],['Un elefante pesa 5000 g.','kilogramos',['gramos','metros','litros']]]);
    return mcQ(`Esta frase tiene una unidad equivocada:<br><i>«${s}»</i><br>¿Qué unidad sería la correcta?`,cap(ok),opts(cap(ok),bad.map(cap)),`Lo lógico es medirlo en ${ok}.`,{plain:`Unidad incorrecta: ${s}`})}
  if(t<0.6){const [q,a,b]=pick([['¿Qué significa el prefijo <b>kilo-</b>?','Mil veces','Una centésima parte'],['¿Qué significa el prefijo <b>centi-</b>?','Una centésima parte','Mil veces'],['¿Qué significa el prefijo <b>mili-</b>?','Una milésima parte','Cien veces'],['¿Con qué instrumento medirías la masa de un perro?','Báscula','Cinta métrica'],['¿Con qué instrumento medirías la longitud de un lápiz?','Regla','Jarra medidora'],['¿Con qué instrumento medirías la capacidad de un jarrón?','Jarra medidora','Regla'],['¿Con qué instrumento medirías la longitud de un autobús?','Cinta métrica','Báscula']]);
    return mcQ(q,a,opts(a,[b,pick(['Termómetro','Reloj','Calculadora']),pick(['Diez veces','Brújula'])]),`La respuesta es: ${a.toLowerCase()}.`,{plain:q.replace(/<[^>]+>/g,'')})}
  const conv=lv===2?[['km','m',1000],['m','cm',100],['kg','g',1000],['l','ml',1000],['l','cl',100]]:[['m','cm',100],['l','ml',1000],['kg','g',1000],['km','m',1000]];
  const [a,b,f]=pick(conv);
  if(lv===3&&Math.random()<0.6){const x=pick([0.5,1.5,2.5,0.25]);if(Math.random()<0.5)return numQ(`Completa:<span class="big">${fmt(x)} ${a} = ? ${b}</span>`,x*f,`1 ${a} = ${fmt(f)} ${b}, así que ${fmt(x)} ${a} = ${fmt(x*f)} ${b}.`,{unit:b,plain:`${x} ${a} en ${b}`});
    return numQ(`Completa:<span class="big">${fmt(x*f)} ${b} = ? ${a}</span>`,x,`${fmt(f)} ${b} = 1 ${a}, así que ${fmt(x*f)} ${b} = ${fmt(x)} ${a}.`,{unit:a,keys:{neg:false,dec:true},plain:`${x*f} ${b} en ${a}`})}
  const x=R(2,40);return numQ(`Completa:<span class="big">${x} ${a} = ? ${b}</span>`,x*f,`1 ${a} = ${fmt(f)} ${b}: ${x} × ${fmt(f)} = ${fmt(x*f)} ${b}.`,{unit:b,plain:`${x} ${a} en ${b}`});
};
G.area=(lv)=>{
  if(lv===1){const w=R(2,7),h=R(2,5);return numQ(`¿Cuál es el <b>área</b> de este rectángulo? Cada cuadradito mide 1 cm².`,w*h,`Área = largo × ancho = ${w} × ${h} = ${w*h} cm².`,{vis:svgRect(w,h,true,'cm'),unit:'cm²',plain:`Área ${w}×${h} cm`})}
  if(lv===2){if(Math.random()<0.6){const w=R(2,9),h=R(2,6),u=pick(['cm','m']);return numQ(`Calcula el área del rectángulo.`,w*h,`Área = ${w} × ${h} = ${w*h} ${u}².`,{vis:svgRect(w,h,false,u),unit:u+'²',plain:`Área ${w}×${h} ${u}`})}
    const w=R(3,9),h=R(2,6);return numQ(`Calcula el <b>perímetro</b> del rectángulo (lo que mide todo el borde).`,2*(w+h),`Perímetro = ${w} + ${h} + ${w} + ${h} = ${2*(w+h)} cm.`,{vis:svgRect(w,h,false,'cm'),unit:'cm',plain:`Perímetro ${w}×${h}`})}
  const t=Math.random();
  if(t<0.4){const w=R(2,4),h=R(1,3),p=R(3,9);return numQ(`${nm()} quiere una puerta de madera de ${w} m por ${h} m. Si cada metro cuadrado cuesta ${p} €, ¿cuánto pagará?`,w*h*p,`Área = ${w} × ${h} = ${w*h} m². Precio = ${w*h} × ${p} = ${w*h*p} €.`,{vis:svgRect(w,h,true,'m'),unit:'€',plain:`Puerta ${w}×${h} m a ${p} €/m²`})}
  if(t<0.75){const w=R(3,9),h=R(2,8);return numQ(`Un rectángulo tiene un área de <b>${w*h} cm²</b> y uno de sus lados mide <b>${w} cm</b>. ¿Cuánto mide el otro lado?`,h,`${w} × ? = ${w*h} → ${w*h} : ${w} = ${h} cm.`,{unit:'cm',plain:`Área ${w*h}, lado ${w}: otro lado`})}
  const s=R(3,12);return numQ(`Un cuadrado tiene ${s} cm de lado. ¿Cuál es su área?`,s*s,`Área = ${s} × ${s} = ${s*s} cm².`,{unit:'cm²',plain:`Área cuadrado lado ${s}`});
};
G.angulos=(lv)=>{
  const t=Math.random();
  if(t<0.45||lv===1){const kind=pick(['agudo','recto','obtuso','llano']);const deg=kind==='agudo'?R(25,70):kind==='recto'?90:kind==='obtuso'?R(110,160):180;
    const ex={agudo:'Un ángulo <b>agudo</b> es más pequeño que un recto (menos de 90°).',recto:'El ángulo <b>recto</b> mide 90°, como la esquina de un folio.',obtuso:'Un ángulo <b>obtuso</b> es mayor que un recto pero menor que un llano.',llano:'El ángulo <b>llano</b> mide 180°: sus lados forman una línea recta.'}[kind];
    return mcQ(`¿Qué tipo de ángulo es?`,cap(kind),['Agudo','Recto','Obtuso','Llano'],ex,{vis:svgAngle(deg),plain:`Ángulo de ${deg}°`})}
  if(t<0.85){const kind=pick(['paralelas','perpendiculares','oblicuas']);
    const ex={paralelas:'Las rectas <b>paralelas</b> nunca se cortan, siempre están a la misma distancia.',perpendiculares:'Las rectas <b>perpendiculares</b> se cortan formando cuatro ángulos rectos.',oblicuas:'Las rectas <b>oblicuas</b> se cortan pero sin formar ángulos rectos.'}[kind];
    return mcQ(`¿Cómo son estas dos rectas?`,cap(kind),['Paralelas','Perpendiculares','Oblicuas'],ex,{vis:svgLines(kind),plain:`Rectas ${kind}`})}
  const [q,a,o]=pick([['Si trazo dos rectas perpendiculares a una misma recta, ¿cómo son esas dos entre sí?','Paralelas',['Perpendiculares','Oblicuas']],['¿Cuántos ángulos rectos forman dos rectas perpendiculares al cortarse?','4',['1','2','3']],['¿Cuántos grados mide un ángulo recto?','90°',['45°','180°','100°']],['¿Cuántos grados mide un ángulo llano?','180°',['90°','360°','100°']],['Si dos rectas se cortan y uno de los ángulos es recto, ¿cómo son los otros tres?','También rectos',['Agudos','Obtusos']]]);
  return mcQ(q,a,opts(a,o),`La respuesta es: ${a}.`,{plain:q});
};
G.triangulos=(lv)=>{
  if(lv>=2&&Math.random()<0.25){const cats=['Equilátero','Isósceles','Escaleno'];const mk=k=>{if(k===0){const s=R(3,9);return [s,s,s]}if(k===1){const e=R(4,9);let b;do{b=R(2,2*e-2)}while(b===e);return shuffle([e,e,b])}let a,b,c;do{[a,b,c]=[R(3,10),R(3,10),R(3,10)]}while(a===b||b===c||a===c||Math.max(a,b,c)>=a+b+c-Math.max(a,b,c));return [a,b,c]};const ks=shuffle([0,1,2,R(0,2)]);return {kind:'classify',text:'Clasifica cada triángulo según la medida de sus lados:',cats,items:ks.map(k=>({t:mk(k).join(', ')+' cm',c:cats[k]})),explain:'Equilátero: 3 lados iguales. Isósceles: 2 iguales. Escaleno: todos distintos.',plain:'Clasificar triángulos por lados'}}
  const kind=pick(['equilátero','isósceles','escaleno']);
  if(lv>=2&&Math.random()<0.3){const def={equilátero:'Tiene los tres lados iguales',isósceles:'Tiene dos lados iguales',escaleno:'Tiene los tres lados distintos'};
    return mcQ(`¿Qué es un triángulo <b>${kind}</b>?`,def[kind],shuffle(Object.values(def)),`El triángulo ${kind}: ${def[kind].toLowerCase()}.`,{plain:`Definición de ${kind}`,wide:true})}
  let a,b,c;
  if(kind==='equilátero'){a=b=c=R(3,9)}
  else if(kind==='isósceles'){const e=R(4,9);let base;do{base=R(2,2*e-2)}while(base===e);a=e;b=e;c=base;if(Math.random()<.5)[a,c]=[c,a]}
  else{do{[a,b,c]=[R(3,10),R(3,10),R(3,10)]}while(a===b||b===c||a===c||Math.max(a,b,c)>=a+b+c-Math.max(a,b,c)-1)}
  const ex={equilátero:'Los tres lados miden lo mismo: es <b>equilátero</b>.',isósceles:'Tiene dos lados iguales y uno distinto: es <b>isósceles</b>.',escaleno:'Los tres lados miden distinto: es <b>escaleno</b>.'}[kind];
  return mcQ(`Mira la medida de los lados. ¿Qué tipo de triángulo es?`,cap(kind),['Equilátero','Isósceles','Escaleno'],ex,{vis:svgTri(a,b,c),plain:`Triángulo ${a}, ${b}, ${c} cm`});
};
G.cuadrilateros=(lv)=>{
  if(lv>=2&&Math.random()<0.25){const cats=['Lados paralelos dos a dos','Un par de lados paralelos','Ningún lado paralelo'];const map={'cuadrado':0,'rectángulo':0,'rombo':0,'romboide':0,'trapecio':1,'trapezoide':2};const ks=shuffle(Object.keys(map)).slice(0,5);return {kind:'classify',text:'Clasifica cada cuadrilátero según el paralelismo de sus lados:',cats,items:ks.map(k=>({t:cap(k),c:cats[map[k]]})),explain:'Cuadrado, rectángulo, rombo y romboide: paralelos dos a dos (paralelogramos). Trapecio: un par. Trapezoide: ninguno.',plain:'Clasificar cuadriláteros por paralelismo'}}
  const all=Object.keys(QUADS);const set=lv===1?['cuadrado','rectángulo','rombo','trapecio']:all;
  const t=Math.random();
  if(lv===1||t<0.55){const k=pick(set);const exs={'cuadrado':'4 lados iguales y 4 ángulos rectos.','rectángulo':'lados iguales dos a dos y 4 ángulos rectos.','rombo':'4 lados iguales pero sin ángulos rectos.','romboide':'lados paralelos dos a dos, sin ángulos rectos y lados iguales dos a dos.','trapecio':'solo dos lados paralelos.','trapezoide':'ningún lado paralelo.'};
    return mcQ(`¿Cómo se llama este cuadrilátero?`,cap(k),opts(cap(k),set.filter(x=>x!==k).map(cap)),`Es un <b>${k}</b>: ${exs[k]}`,{vis:svgQuad(k),plain:`Nombre de ${k}`})}
  if(t<0.8){const k=pick(all);const n={'cuadrado':2,'rectángulo':2,'rombo':2,'romboide':2,'trapecio':1,'trapezoide':0}[k];
    return mcQ(`¿Cuántos <b>pares de lados paralelos</b> tiene un ${k}?`,String(n),['0','1','2'],`El ${k} tiene ${n===2?'sus lados paralelos dos a dos (2 pares)':n===1?'solo un par de lados paralelos':'ningún lado paralelo'}.`,{vis:svgQuad(k),plain:`Pares de lados paralelos de ${k}`})}
  const [q,a,o]=pick([['¿En qué se parecen un cuadrado y un rombo?','Los dos tienen los 4 lados iguales',['Los dos tienen 4 ángulos rectos','No se parecen en nada']],['¿En qué se diferencian un cuadrado y un rombo?','El cuadrado tiene 4 ángulos rectos y el rombo no',['El rombo tiene 5 lados','El cuadrado no tiene lados paralelos']],['¿En qué se parecen un rectángulo y un romboide?','Tienen los lados paralelos dos a dos',['Tienen 4 lados iguales','Tienen 4 ángulos rectos']]]);
  return mcQ(q,a,shuffle([a,...o]),`${a}.`,{plain:q,wide:true});
};
const DSETS=[['¿Qué medio de comunicación usas?',['Tele','Radio','Internet','Prensa','Ninguno'],'personas'],['¿Cuál es tu fruta favorita?',['Fresa','Plátano','Manzana','Sandía','Uva'],'niños'],['¿Qué deporte practicas?',['Fútbol','Natación','Baile','Tenis','Bici'],'alumnos'],['¿Qué mascota tienes?',['Perro','Gato','Peces','Pájaro','Conejo'],'familias']];
const PLANETS=[['Mercurio',58],['Venus',108],['Tierra',150],['Marte',228],['Júpiter',778],['Saturno',1429],['Urano',2863],['Neptuno',4421]];
G.datos=(lv)=>{
  if(lv===3&&Math.random()<0.4){const i=R(0,6),j=i+R(1,7-i);const A=PLANETS[i],B=PLANETS[j];const d=B[1]-A[1];const r=d>=1000?Math.round(d/1000)*1000:Math.round(d/100)*100;
    const tbl='<table class="ptable" style="max-width:320px;margin:auto"><tr><th>Planeta</th><th>Distancia al Sol (millones de km)</th></tr>'+PLANETS.map(p=>`<tr><td>${p[0]}</td><td>${fmt(p[1])}</td></tr>`).join('')+'</table>';
    const ds=[r*2,r>=1000?r-1000||500:r+100,r>=1000?r+1000:Math.max(100,r-100),r*10].filter(x=>x!==r);
    return mcQ(`Aproximadamente, ¿cuántos millones de km más lejos del Sol está <b>${B[0]}</b> que <b>${A[0]}</b>?`,fmt(r)+' millones',opts(fmt(r)+' millones',ds.map(x=>fmt(x)+' millones')),`${fmt(B[1])} − ${fmt(A[1])} = ${fmt(d)}, que es aproximadamente ${fmt(r)} millones de km.`,{vis:tbl,plain:`Distancia ${B[0]} − ${A[0]}`})}
  const [title,cats0,who]=pick(DSETS);const n=lv===1?4:5;const cats=cats0.slice(0,n);let vals;
  do{vals=cats.map(()=>R(2,lv===1?10:15))}while(new Set(vals).size<n);
  const vis=`<div style="text-align:center"><div style="font-weight:800;margin-bottom:4px">${title}</div>${svgBars(cats,vals)}</div>`;
  const t=Math.random();const mi=vals.indexOf(Math.max(...vals)),mn=vals.indexOf(Math.min(...vals));
  if(t<0.25)return mcQ(`¿Cuál es la respuesta <b>más elegida</b>?`,cats[mi],cats.slice(),`La barra más alta es ${cats[mi]}, con ${vals[mi]}.`,{vis,plain:`Gráfico: más elegido`});
  if(t<0.4)return mcQ(`¿Cuál es la respuesta <b>menos elegida</b>?`,cats[mn],cats.slice(),`La barra más baja es ${cats[mn]}, con ${vals[mn]}.`,{vis,plain:`Gráfico: menos elegido`});
  if(t<0.6){const i=R(0,n-1);return numQ(`¿Cuántos ${who} han elegido <b>${cats[i]}</b>?`,vals[i],`La barra de ${cats[i]} llega hasta el ${vals[i]}.`,{vis,plain:`Gráfico: valor de ${cats[i]}`})}
  if(t<0.8||lv===1){const [i,j]=shuffle([...Array(n).keys()]).slice(0,2);const [a,b]=vals[i]>vals[j]?[i,j]:[j,i];return numQ(`¿Cuántos ${who} más han elegido <b>${cats[a]}</b> que <b>${cats[b]}</b>?`,vals[a]-vals[b],`${vals[a]} − ${vals[b]} = ${vals[a]-vals[b]}.`,{vis,plain:`Gráfico: diferencia ${cats[a]}−${cats[b]}`})}
  const s=vals.reduce((a,b)=>a+b,0);return numQ(`¿Cuántos ${who} han respondido en total a la encuesta?`,s,`Suma todas las barras: ${vals.join(' + ')} = ${s}.`,{vis,plain:`Gráfico: total`});
};

/* ===================== LENGUA ===================== */
const tagParse=s=>s.split(' ').map(x=>{const [w,t]=x.split('/');return {w,tag:t||'x'}});
const L_SUBJ=[
  ['Lucía/s','sg','p'],['Mi/d hermano/s','sg','p'],['La/d profesora/s','sg','p'],['El/d panadero/s','sg','p'],['Mi/d abuela/s','sg','p'],['El/d niño/s rubio/a','sg','p'],['La/d niña/s alegre/a','sg','p'],['Pablo/s','sg','p'],['El/d médico/s simpático/a','sg','p'],['Mi/d prima/s pequeña/a','sg','p'],
  ['Los/d niños/s','pl','p'],['Mis/d primos/s','pl','p'],['Las/d alumnas/s nuevas/a','pl','p'],['Mis/d padres/s','pl','p'],['Los/d bomberos/s valientes/a','pl','p'],['Las/d chicas/s','pl','p'],
  ['El/d perro/s','sg','a'],['Mi/d gato/s gris/a','sg','a'],['La/d tortuga/s','sg','a'],['El/d caballo/s blanco/a','sg','a'],['La/d ardilla/s','sg','a'],
  ['Los/d perros/s','pl','a'],['Las/d gallinas/s','pl','a'],['Los/d gatitos/s','pl','a'],['Los/d caballos/s salvajes/a','pl','a']
];
const L_VERBS=[
  {inf:'comer',p:['una/d manzana/s roja/a','pan/s con/p tomate/s','macarrones/s'],a:['su/d comida/s']},
  {inf:'beber',p:['agua/s fresca/a','un/d zumo/s de/p naranja/s'],a:['agua/s']},
  {inf:'correr',p:['por/p el/d parque/s','muy/x deprisa/x'],a:['por/p el/d campo/s','muy/x deprisa/x']},
  {inf:'saltar',p:['en/p la/d cama/s','a/p la/d comba/s'],a:['muy/x alto/x']},
  {inf:'dormir',p:['en/p el/d sofá/s','la/d siesta/s'],a:['en/p su/d cama/s','al/x sol/s']},
  {inf:'jugar',p:['en/p el/d parque/s','al/x fútbol/s'],a:['con/p una/d pelota/s','en/p el/d jardín/s']},
  {inf:'leer',p:['un/d libro/s divertido/a','un/d cuento/s']},
  {inf:'escribir',p:['una/d carta/s larga/a','en/p su/d cuaderno/s']},
  {inf:'pintar',p:['un/d dibujo/s precioso/a','la/d valla/s']},
  {inf:'cocinar',p:['una/d tortilla/s','la/d cena/s']},
  {inf:'cantar',p:['una/d canción/s alegre/a','en/p el/d coro/s']},
  {inf:'visitar',p:['a/p sus/d abuelos/s','el/d museo/s']},
  {inf:'comprar',p:['fruta/s fresca/a','un/d regalo/s']},
  {inf:'tocar',p:['la/d guitarra/s','el/d piano/s']},
  {inf:'nadar',p:['en/p la/d piscina/s'],a:['en/p el/d río/s']},
  {inf:'ver',p:['una/d película/s','los/d dibujos/s']}
];
const L_IRR={leer:{past:['leyó','leyeron']},ver:{pres:['ve','ven'],past:['vio','vieron']},dormir:{pres:['duerme','duermen'],past:['durmió','durmieron']},jugar:{pres:['juega','juegan']}};
function conj(inf){const t=inf.slice(-2),st=inf.slice(0,-2);const o={pres:t==='ar'?[st+'a',st+'an']:[st+'e',st+'en'],past:t==='ar'?[st+'ó',st+'aron']:[st+'ió',st+'ieron'],fut:[inf+'á',inf+'án'],nos:st+(t==='ar'?'amos':t==='er'?'emos':'imos')};return Object.assign(o,L_IRR[inf]||{})}
const L_MARK={pres:['Hoy/x','Ahora/x'],past:['Ayer/x','El/d domingo/s'],fut:['Mañana/x','El/d próximo/a sábado/s']};
const TENSE_NAME={pres:'presente',past:'pasado',fut:'futuro'};
function buildSentence(o={}){
  const [st,num,kind]=pick(L_SUBJ);const v=pick(L_VERBS.filter(x=>x[kind]));const comp=pick(v[kind]);const tense=o.tense||'pres';const f=conj(v.inf)[tense][num==='sg'?0:1];
  const S=tagParse(st).map(t=>Object.assign(t,{role:'S'}));const V={w:f,tag:'v',role:'P',verb:true};const C=tagParse(comp).map(t=>Object.assign(t,{role:'P'}));
  let toks;const invert=o.invert&&!o.marker&&['en','por'].includes(C[0].w);
  if(invert)toks=C.concat([V],S);else toks=S.concat([V],C);
  if(o.marker){const M=tagParse(pick(L_MARK[tense])).map(t=>Object.assign(t,{role:'P'}));toks=M.concat(toks)}
  toks=toks.map((t,i)=>{const proper=/^[A-ZÁÉÍÓÚ]/.test(t.w)&&t.tag==='s';let w=t.w;if(i===0)w=cap(w);else if(!proper)w=w.charAt(0).toLowerCase()+w.slice(1);return Object.assign({},t,{w})});
  toks[toks.length-1].w+='.';
  const subj=toks.filter(t=>t.role==='S').map(t=>t.w.replace('.','')).join(' ');const pred=toks.filter(t=>t.role==='P').map(t=>t.w.replace('.','')).join(' ');
  return {toks,subj,pred,verb:f,v,num,tense,text:toks.map(t=>t.w).join(' '),verbIdx:toks.findIndex(t=>t.verb),compText:C.map(t=>t.w).join(' ').replace('.','')};
}
function selQ(text,toks,target,explain,o={}){return Object.assign({kind:'select',text,tokens:toks.map(t=>({w:t.w})),target,explain},o)}
G.sujeto=(lv)=>{
  const t=Math.random();
  if(lv===3&&t<0.25){const v=pick(L_VERBS.filter(x=>x.p));const comp=tagParse(pick(v.p)).map(x=>x.w).join(' ');const f=conj(v.inf).nos;const s=cap(f)+' '+comp+'.';
    return mcQ(`¿Cuál es el sujeto de esta oración?<span class="big" style="font-size:28px">${esc(s)}</span>`,'Nosotros (sujeto omitido)',shuffle(['Nosotros (sujeto omitido)',comp,cap(f)]),`El sujeto no aparece escrito, pero el verbo «${f}» nos dice quién lo hace: <b>nosotros</b>. Es un sujeto omitido.`,{plain:`Sujeto de «${s}»`,meta:{omit:true,s,f}})}
  const B=buildSentence({tense:lv===1?'pres':pick(['pres','past','fut']),marker:lv>=2&&Math.random()<0.4,invert:lv===3&&Math.random()<0.5});
  const meta={toks:B.toks.map(x=>[x.w,x.role,x.tag]),verb:B.verb,subj:B.subj,pred:B.pred,inf:B.v.inf,num:B.num,tense:B.tense};
  const ex=`El verbo es «<b>${B.verb}</b>». Pregunto: ¿quién ${B.verb}? → <b>${esc(B.subj)}</b>. Eso es el sujeto. Todo lo demás (<i>${esc(B.pred)}</i>) es el predicado.`;
  if(lv>=2&&t<0.3){const opts2=shuffle([B.subj,B.compText,B.verb+' '+B.compText]);return mcQ(`¿Cuál es el sujeto de esta oración?<span class="big" style="font-size:26px">${esc(B.text)}</span>`,B.subj,opts2,ex,{plain:`Sujeto de «${B.text}»`,meta,wide:true})}
  if(lv>=2&&t<0.6){return selQ('Toca todas las palabras del <b style="color:#22b07d">predicado</b>:',B.toks,B.toks.map((x,i)=>x.role==='P'?i:-1).filter(i=>i>=0),ex,{plain:`Predicado de «${B.text}»`,meta,showAnswer:B.pred})}
  return selQ('Toca todas las palabras del <b style="color:#4f8cff">sujeto</b> (¿quién hace la acción?):',B.toks,B.toks.map((x,i)=>x.role==='S'?i:-1).filter(i=>i>=0),ex,{plain:`Sujeto de «${B.text}»`,meta,showAnswer:B.subj});
};
G.verbo=(lv)=>{
  const t=Math.random();
  if(lv===1||t<0.3){const B=buildSentence({tense:lv===1?'pres':pick(['pres','past','fut']),marker:lv>1&&Math.random()<0.5});
    return selQ('Toca el <b style="color:#e5484d">verbo</b> (la palabra que dice la acción):',B.toks,[B.verbIdx],`El verbo es «<b>${B.verb}</b>»: dice lo que hace ${esc(B.subj.toLowerCase())}. Su infinitivo es «${B.v.inf}».`,{single:true,plain:`Verbo de «${B.text}»`,meta:{toks:B.toks.map(x=>[x.w,x.role,x.tag]),verb:B.verb,inf:B.v.inf,num:B.num,tense:B.tense},showAnswer:B.verb})}
  if(t<0.55){const tense=pick(['pres','past','fut']);const B=buildSentence({tense,marker:lv===2});
    return mcQ(`¿En qué tiempo está el verbo «<b>${B.verb}</b>»?<span class="big" style="font-size:26px">${esc(B.text)}</span>`,cap(TENSE_NAME[tense]),['Pasado','Presente','Futuro'],`«${B.verb}» está en ${TENSE_NAME[tense]}. ${tense==='past'?'Ya ha pasado (ayer).':tense==='pres'?'Pasa ahora (hoy).':'Pasará más adelante (mañana).'}`,{plain:`Tiempo de «${B.verb}»`,meta:{verb:B.verb,inf:B.v.inf,num:B.num,tense,toks:B.toks.map(x=>[x.w,x.role,x.tag])}})}
  if(t<0.75||lv===2){const v=pick(L_VERBS);const c=conj(v.inf);const tense=pick(['pres','past','fut']);const f=c[tense][R(0,1)];const other=pick(L_VERBS.filter(x=>x!==v)).inf;
    return mcQ(`¿Cuál es el <b>infinitivo</b> de «${f}»?`,v.inf,opts(v.inf,[c.pres[0],c.past[1],other,c.fut[0]].filter(x=>x!==f)),`El infinitivo es el nombre del verbo, acaba en -ar, -er o -ir: «${f}» viene de <b>${v.inf}</b>.`,{plain:`Infinitivo de «${f}»`,meta:{verb:f,inf:v.inf,tense,num:'sg'}})}
  if(t<0.88){const cats=['Pasado','Presente','Futuro'];const items=[];const used=new Set();while(items.length<6){const v=pick(L_VERBS),k=['past','pres','fut'][items.length%3],f=conj(v.inf)[k][R(0,1)];if(!used.has(f)){used.add(f);items.push({t:f,c:cap(TENSE_NAME[k])})}}
    return {kind:'classify',text:'Clasifica cada verbo según su tiempo:',cats,items:shuffle(items),explain:'Pasado: ya ocurrió (ayer). Presente: ocurre ahora (hoy). Futuro: ocurrirá (mañana). El futuro suele acabar en -rá o -rán.',plain:'Clasificar verbos por tiempo',meta:{}}}
  const tense=pick(['past','pres','fut']);const B=buildSentence({tense,marker:true});const c=conj(B.v.inf);const parts=[];B.toks.forEach((x,i)=>{if(i)parts.push(' ');parts.push(x.verb?{a:[B.verb]}:x.w)});
  const bank=['past','pres','fut'].filter(k=>k!==tense).map(k=>c[k][B.num==='sg'?0:1]);
  return {kind:'blanks',text:'Elige la forma del verbo que encaja con la oración:',parts,bank,write:false,explain:`«${B.toks[0].w}» indica ${TENSE_NAME[tense]}, así que el verbo va en ${TENSE_NAME[tense]}: <b>${B.verb}</b>.`,plain:`Verbo en ${TENSE_NAME[tense]}: ${B.text}`,meta:{verb:B.verb,inf:B.v.inf,num:B.num,tense,toks:B.toks.map(x=>[x.w,x.role,x.tag])}};
};
const W_SUS=['casa','perro','mesa','árbol','libro','niña','ciudad','flor','montaña','zapato','Lucía','río','ventana','mochila'];
const W_ADJ=['grande','azul','alegre','pequeño','rápido','bonita','frío','simpático','redondo','suave','divertido','tranquila','oscuro'];
const W_VER=['corre','salta','cantamos','leía','escribir','dormirá','juegan','pinto','comer','miraba','nadan','subió'];
const TP={s:'Sustantivo',a:'Adjetivo',v:'Verbo'};
G.tipospal=(lv)=>{
  const t=Math.random();
  if(lv===1&&t<0.6||t<0.2){const k=pick(['s','a','v']);const w=pick(k==='s'?W_SUS:k==='a'?W_ADJ:W_VER);
    return mcQ(`¿Qué clase de palabra es <b>«${w}»</b>?`,TP[k],['Sustantivo','Adjetivo','Verbo'],{s:`«${w}» nombra una persona, animal, cosa o lugar: es un <b>sustantivo</b>.`,a:`«${w}» dice cómo es algo: es un <b>adjetivo</b>.`,v:`«${w}» expresa una acción: es un <b>verbo</b>.`}[k],{plain:`Clase de «${w}»`,meta:{w,k}})}
  if(lv===3&&t<0.55){const items=shuffle([...shuffle(W_SUS).slice(0,2).map(w=>({t:w,c:'Sustantivo'})),...shuffle(W_ADJ).slice(0,2).map(w=>({t:w,c:'Adjetivo'})),...shuffle(W_VER).slice(0,2).map(w=>({t:w,c:'Verbo'}))]);
    return {kind:'classify',text:'Clasifica cada palabra:',cats:['Sustantivo','Adjetivo','Verbo'],items,explain:'Sustantivo: nombra (perro, casa). Adjetivo: dice cómo es (grande, azul). Verbo: acción (corre, salta).',plain:'Clasificar sustantivos, adjetivos y verbos',meta:{}}}
  let B,k,tg;for(let g=0;g<30;g++){B=buildSentence({tense:pick(['pres','past'])});k=pick(['s','a','s','v']);tg=B.toks.map((x,i)=>(k==='v'?x.verb:x.tag===k)?i:-1).filter(i=>i>=0);if(tg.length)break}
  const name={s:'sustantivos (nombres)',a:'adjetivos (dicen cómo es algo)',v:'verbo'}[k];
  return selQ(`Toca ${k==='v'?'el':'todos los'} <b>${name}</b> de la oración:`,B.toks,tg,`${k==='v'?'El verbo es':'Los '+name.split(' ')[0]+' son'}: <b>${tg.map(i=>B.toks[i].w.replace('.','')).join(', ')}</b>.`,{single:k==='v',plain:`${cap(name.split(' ')[0])} en «${B.text}»`,meta:{toks:B.toks.map(x=>[x.w,x.role,x.tag]),k},showAnswer:tg.map(i=>B.toks[i].w.replace('.','')).join(', ')});
};
/* --- palabras: sílabas y tónica --- */
const L_WORDS='ca-mión:1 ár-bol:0 pá-ja-ro:0 me-sa:0 re-loj:1 pa-red:1 ven-ta-na:1 plá-ta-no:0 ra-tón:1 lá-piz:0 sá-ba-do:0 ca-sa:0 co-lor:1 mú-si-ca:0 so-fá:1 te-lé-fo-no:1 ma-ri-po-sa:2 e-le-fan-te:2 can-ción:1 fá-cil:0 di-fí-cil:1 mé-di-co:0 a-zú-car:1 tam-bién:1 des-pués:1 cés-ped:0 ál-bum:0 na-riz:1 re-ga-lo:1 pe-lo-ta:1 ca-fé:1 bal-cón:1 mur-cié-la-go:1 lám-pa-ra:0 pin-cel:1 jar-dín:1 ár-bo-les:0 e-xa-men:1 jo-ven:0 ciu-dad:1 or-de-na-dor:3 lá-gri-ma:0 tor-tu-ga:1 co-ra-zón:2 li-món:1 mó-vil:0 fút-bol:0 a-vión:1 bo-lí-gra-fo:1 ma-te-má-ti-cas:2 pe-que-ño:1 he-la-do:1 ver-dad:1 ca-ra-co-la:2 chu-che-ría:2'
  .split(' ').map(s=>{const [w,i]=s.split(':');const sy=w.split('-');const k=+i;const pos=sy.length-1-k;return {sy,word:sy.join(''),k,type:pos===0?'aguda':pos===1?'llana':'esdrújula',tilde:/[áéíóú]/.test(w)}});
const L_TYPES=['Aguda','Llana','Esdrújula'];
const noTilde=w=>w.normalize('NFD').replace(/́/g,'').normalize('NFC');
const TILDE_RULE={aguda:'Es aguda (fuerza en la última sílaba) y acaba en n, s o vocal',llana:'Es llana (fuerza en la penúltima) y no acaba en n, s ni vocal',esdrújula:'Es esdrújula (fuerza en la antepenúltima): siempre lleva tilde'};
function wrongTilde(w){const V='aeiou',A='áéíóú';const plain=noTilde(w);const idx=[];for(let i=0;i<plain.length;i++)if(V.includes(plain[i]))idx.push(i);const cur=[...w].findIndex(c=>A.includes(c));const cands=idx.filter(i=>i!==cur);if(!cands.length)return null;const i=pick(cands);return plain.slice(0,i)+A[V.indexOf(plain[i])]+plain.slice(i+1)}
const TILDE_TEXTS=['El {ratón} Pepito vive en un {árbol} del {jardín}. Cada {sábado} se come un {plátano} y bebe un poco de {café} con {azúcar}.','{Después} del cole, Marta canta con su {lápiz} como si fuera un {micrófono}. Su hermano {también} canta una {canción}.','En el {balcón} de mi casa hay una {lámpara} y un {sofá} muy {cómodo}.','El {médico} le dijo a Marta que el {fútbol} es un deporte {fácil} y divertido.','Mi abuela tiene un {teléfono} {móvil} nuevo y me manda fotos de los {pájaros} de su {jardín}.','Ayer vimos un {avión} enorme. Era {rápido} y {también} hacía mucho ruido.','En la clase de {matemáticas} usamos un {bolígrafo} azul y una regla.','El {murciélago} duerme en una cueva {húmeda} y sale de noche a cazar mosquitos por el {jardín}.'];
const CAP_TEXTS=['^ayer ^lucía y su perro ^toby fueron a ^ávila. ^el viaje duró una hora.','^mi tía ^carmen vive en ^sevilla. ^en agosto vamos a verla con mis primos.','^el río ^tajo pasa por ^toledo. ^es muy bonito en primavera.','^los sábados ^pablo juega al fútbol con sus amigos. ^después merienda en casa.','^hoy es lunes. ^la profesora ^ana nos ha leído un cuento muy divertido.','^mi gata se llama ^luna. ^le gusta dormir al sol en el mes de julio.'];
function textToks(text,mark){const out=[],target=[];text.split(' ').forEach((w,i)=>{if(mark==='{'){const m=w.match(/\{([^}]+)\}/);if(m){target.push(i);out.push({w:w.replace(/\{([^}]+)\}/,(_,x)=>noTilde(x)),fix:w.replace(/[{}]/g,'')})}else out.push({w})}else{if(w.startsWith('^')){target.push(i);const r=w.slice(1);out.push({w:r,fix:cap(r)})}else out.push({w})}});return {toks:out,target}}
G.tildes=(lv)=>{
  const t=Math.random();
  if(lv===1||t<0.25){const W=pick(L_WORDS);
    if(W.tilde){const wr=[noTilde(W.word),wrongTilde(W.word)].filter(Boolean);return mcQ(`¿Cuál está bien escrita?`,W.word,opts(W.word,wr,3),`Se escribe <b>${W.word}</b>. ${TILDE_RULE[W.type]}.`,{plain:`Escritura de «${W.word}»`,meta:{w:W}})}
    const wr=[wrongTilde(W.word)].filter(Boolean);return mcQ(`¿Cuál está bien escrita?`,W.word,opts(W.word,wr,3),`Se escribe <b>${W.word}</b>, sin tilde: ${W.type==='aguda'?'es aguda y no acaba en n, s ni vocal':W.type==='llana'?'es llana y acaba en n, s o vocal':''}.`,{plain:`Escritura de «${W.word}»`,meta:{w:W}})}
  if(lv===2&&t<0.6){const ws=shuffle(L_WORDS).slice(0,6);return {kind:'classify',text:'¿Dónde está la fuerza de la voz? Clasifica cada palabra:',cats:L_TYPES,items:ws.map(W=>({t:W.word,c:cap(W.type)})),explain:'Aguda: la fuerza en la última sílaba (ra-<b>tón</b>). Llana: en la penúltima (<b>me</b>-sa). Esdrújula: en la antepenúltima (<b>pá</b>-ja-ro).',plain:'Clasificar agudas, llanas y esdrújulas',meta:{}}}
  if(lv===2||t<0.45){const W=pick(L_WORDS.filter(x=>x.tilde));return mcQ(`¿Por qué lleva tilde «<b>${W.word}</b>»?`,TILDE_RULE[W.type],shuffle(Object.values(TILDE_RULE)),`${W.sy.join('-')}: la fuerza está en «${W.sy[W.k]}». ${TILDE_RULE[W.type]}.`,{plain:`Por qué lleva tilde «${W.word}»`,meta:{w:W},wide:true})}
  const txt=pick(TILDE_TEXTS);const {toks,target}=textToks(txt,'{');
  return selQ('A este texto le faltan las tildes. Toca las palabras que deberían llevar tilde:',toks,target,`Llevan tilde: <b>${target.map(i=>toks[i].fix.replace(/[.,]/g,'')).join(', ')}</b>.`,{plain:'Tildes en: '+txt.replace(/[{}]/g,''),showAnswer:target.map(i=>toks[i].fix.replace(/[.,]/g,'')).join(', '),meta:{words:target.map(i=>toks[i].fix.replace(/[.,]/g,''))}});
};
function badSplit(W){const out=new Set();for(let g=0;g<20&&out.size<2;g++){const s=W.sy.slice();if(s.length<2)break;const k=R(0,s.length-2);if(Math.random()<0.5&&s[k].length>1){s[k+1]=s[k].slice(-1)+s[k+1];s[k]=s[k].slice(0,-1)}else if(s[k+1].length>1){s[k]=s[k]+s[k+1][0];s[k+1]=s[k+1].slice(1)}else continue;const j=s.join('-');if(j!==W.sy.join('-'))out.add(j)}return [...out]}
G.silabas=(lv)=>{
  const W=pick(L_WORDS.filter(x=>lv===1?x.sy.length<=3:true));const t=Math.random();
  if(lv===1&&t<0.5)return numQ(`¿Cuántas sílabas tiene <b>«${W.word}»</b>?`,W.sy.length,`Da una palmada por cada golpe de voz: ${W.sy.join(' - ')} → ${W.sy.length} sílabas.`,{plain:`Sílabas de «${W.word}»`,meta:{w:W}});
  if(t<0.5){const r=W.sy.join('-');return mcQ(`¿Cómo se separa en sílabas <b>«${W.word}»</b>?`,r,opts(r,badSplit(W),3),`Se separa así: <b>${r}</b>.`,{plain:`Separar «${W.word}»`,meta:{w:W}})}
  return {kind:'select',single:true,syll:true,text:`Toca la <b>sílaba tónica</b> de «${W.word}» (la que suena más fuerte):`,tokens:W.sy.map(s=>({w:s})),target:[W.k],explain:`En ${W.sy.join('-')} la sílaba tónica es <b>${W.sy[W.k]}</b>: es una palabra ${W.type}.`,plain:`Sílaba tónica de «${W.word}»`,showAnswer:W.sy[W.k],meta:{w:W}};
};
const L_LETRAS=['ca[b|v]allo','[v|b]aca','juga[b|v]a','salta[b|v]a','escri[b|v]ir','su[b|v]ir','[b|v]lanco','[b|v]razo','nue[v|b]o','lle[v|b]ar','ca[m|n]po','ta[m|n]bién','ca[m|n]biar','ca[n|m]ción','[ll|y]ave','pla[y|ll]a','[ll|y]uvia','pa[y|ll]aso','po[ll|y]o','[y|ll]ema','[g|j]irasol','[j|g]irafa','[g|j]ente','ti[j|g]eras','via[j|g]e','má[g|j]ico','pe[rr|r]o','ca[rr|r]o','to[rr|r]e','pe[r|rr]a','co[m|n]pás','ho[m|n]bro'];
function letraRule(w,c){if(/aba$/.test(w.replace(/\[.*\]/,c))&&c==='b')return 'Los verbos que acaban en -aba se escriben con b: cantaba, jugaba.';
  const full=w.replace(/\[([^|]+)\|[^\]]+\]/,'$1');if(c==='m')return 'Antes de p y b siempre se escribe m: campo, también.';if(c==='n'&&/n[^pb]/.test(full))return 'Delante de letras que no son p ni b se escribe n.';
  if(/bir$/.test(full)&&c==='b')return 'Los verbos que acaban en -bir se escriben con b (escribir, subir), menos hervir, servir y vivir.';if(/^b[lr]/.test(full)||/b[lr]/.test(full)&&c==='b')return 'Delante de l y r se escribe b: blanco, brazo.';
  if(c==='rr')return 'Entre dos vocales, el sonido fuerte de la r se escribe rr.';if(c==='r')return 'Entre vocales, si el sonido es suave, se escribe una sola r (pera, cara).';return 'Esta no tiene regla: fíjate bien en cómo se escribe y repásala.'}
G.letras_l=(lv)=>{
  if(lv>=2&&Math.random()<0.35){const txt=pick(CAP_TEXTS);const {toks,target}=textToks(txt,'^');
    return selQ('Toca las palabras que deberían empezar con <b>mayúscula</b>:',toks,target,`Van con mayúscula la primera palabra de cada oración (y después de punto) y los nombres propios de personas, animales y lugares: <b>${target.map(i=>toks[i].fix.replace(/[.,]/g,'')).join(', ')}</b>. Los días y los meses van en minúscula.`,{plain:'Mayúsculas en: '+txt.replace(/\^/g,''),showAnswer:target.map(i=>toks[i].fix.replace(/[.,]/g,'')).join(', '),meta:{}})}
  const n=lv===1?1:2;const ws=shuffle(L_LETRAS).slice(0,n);const parts=[];const rules=[];
  ws.forEach((w,i)=>{if(i)parts.push('   ·   ');const m=w.match(/^(.*)\[([^|]+)\|([^\]]+)\](.*)$/);parts.push(m[1]);parts.push({a:[m[2]],opts:[m[2],m[3]]});parts.push(m[4]);rules.push(`<b>${m[1]+m[2]+m[4]}</b>: ${letraRule(w,m[2])}`)});
  return {kind:'blanks',text:'Elige la letra que falta:',parts,bank:[],perBlank:true,write:false,explain:rules.join('<br>'),plain:'Letra que falta: '+ws.map(w=>w.replace(/\[([^|]+)\|[^\]]+\]/,'_')).join(', '),meta:{words:ws}};
};
/* --- comprensión lectora --- */
const L_TEXTS=[
 {t:'El huerto de la abuela',x:'La abuela Rosa tiene un huerto detrás de su casa. Allí planta tomates, lechugas y fresas. Todas las mañanas, antes de desayunar, riega las plantas con una regadera verde. Este verano, Nico la ha ayudado a quitar las malas hierbas. Un día encontraron un erizo escondido entre las fresas. Nico quería llevárselo a casa, pero la abuela le explicó que el erizo vive mejor en el campo y que además ayuda al huerto porque se come los caracoles.',
  q:[{p:'¿Qué planta la abuela en el huerto?',o:['Tomates, lechugas y fresas','Patatas y cebollas','Solo flores']},{p:'¿Cuándo riega las plantas?',o:['Por la mañana, antes de desayunar','Por la noche, antes de dormir','Solo los domingos']},{vf:'Nico se llevó el erizo a su casa.',r:false},{p:'¿Por qué el erizo ayuda al huerto?',o:['Porque se come los caracoles','Porque riega las plantas','Porque quita las malas hierbas']},{sel:'Toca en el texto la palabra que dice de qué color es la regadera.',w:['verde']}]},
 {t:'La excursión al museo',x:'El jueves, la clase de cuarto fue de excursión al museo de ciencias. Viajaron en autobús durante una hora. Lo que más les gustó fue la sala de los dinosaurios, donde había un esqueleto enorme de más de diez metros. La guía les contó que algunos dinosaurios tenían plumas, como los pájaros. Al salir, comieron los bocadillos en el jardín del museo y volvieron al colegio cantando.',
  q:[{p:'¿Qué día fue la excursión?',o:['El jueves','El lunes','El sábado']},{p:'¿Cómo viajaron?',o:['En autobús','En tren','Andando']},{vf:'Algunos dinosaurios tenían plumas.',r:true},{p:'¿Cuánto medía el esqueleto?',o:['Más de diez metros','Dos metros','Cien metros']},{sel:'Toca la palabra que dice cómo era el esqueleto.',w:['enorme']}]},
 {t:'Lola y la tormenta',x:'A Lola le daban miedo las tormentas. Cuando oía un trueno, se escondía debajo de la manta. Una noche, su padre se sentó a su lado y le enseñó un truco: contar los segundos entre el relámpago y el trueno. «Si cuentas más números, la tormenta está más lejos», le dijo. Lola empezó a contar: uno, dos, tres... Cada vez contaba más. Al final, la tormenta se fue y Lola se quedó dormida tranquila.',
  q:[{p:'¿Qué le daba miedo a Lola?',o:['Las tormentas','La oscuridad','Los perros']},{p:'¿Qué truco le enseñó su padre?',o:['Contar los segundos entre el relámpago y el trueno','Cantar una canción','Encender todas las luces']},{vf:'Si cuentas más números, la tormenta está más cerca.',r:false},{p:'¿Cómo se quedó Lola al final?',o:['Dormida y tranquila','Asustada','Enfadada con su padre']},{sel:'Toca todas las veces que aparece el nombre de la protagonista.',w:['Lola']}]},
 {t:'Los pingüinos emperador',x:'Los pingüinos emperador viven en la Antártida, el lugar más frío del planeta. No pueden volar, pero son unos nadadores excelentes. Para protegerse del viento helado, se juntan muchos en grupo y se van turnando: los que están fuera pasan al centro para calentarse. La madre pone un solo huevo y el padre lo cuida durante dos meses encima de sus patas, sin comer nada.',
  q:[{p:'¿Dónde viven los pingüinos emperador?',o:['En la Antártida','En la selva','En el desierto']},{vf:'Los pingüinos emperador pueden volar.',r:false},{p:'¿Quién cuida el huevo?',o:['El padre','La madre','Todo el grupo']},{p:'¿Para qué se juntan en grupo?',o:['Para protegerse del frío','Para jugar','Para buscar comida']},{sel:'Toca la palabra que dice cómo nadan los pingüinos.',w:['excelentes.','excelentes']}]},
 {t:'El invento de Mateo',x:'Mateo quería tener su habitación siempre ordenada, pero le daba mucha pereza recoger. Así que inventó una máquina con una caja de cartón, cuerdas y un viejo cochecito. La máquina debía recoger los juguetes del suelo. El primer día, la máquina tiró una torre de piezas y despertó al gato. Mateo se rió mucho y pensó que, quizás, era más rápido recoger él solo.',
  q:[{p:'¿Por qué inventó Mateo una máquina?',o:['Porque le daba pereza recoger','Porque quería un coche nuevo','Para un concurso del cole']},{p:'¿Con qué hizo la máquina?',o:['Con una caja de cartón, cuerdas y un cochecito','Con madera y clavos','Con papel y pegamento']},{vf:'La máquina funcionó perfectamente el primer día.',r:false},{p:'¿Qué pensó Mateo al final?',o:['Que era más rápido recoger él solo','Que haría otra máquina más grande','Que el gato le ayudaría']},{sel:'Toca el animal que aparece en el texto.',w:['gato.','gato']}]},
 {t:'El faro',x:'En lo alto de una roca, junto al mar, hay un faro blanco y rojo. Por la noche, su luz gira y gira para avisar a los barcos de que hay rocas cerca. Hace muchos años, un farero vivía dentro y subía cada tarde los ciento veinte escalones para encender la lámpara. Hoy el faro funciona solo, con electricidad, pero la gente sigue visitándolo para ver la puesta de sol.',
  q:[{p:'¿Para qué sirve la luz del faro?',o:['Para avisar a los barcos de que hay rocas','Para iluminar la playa','Para las fiestas del pueblo']},{p:'¿Cuántos escalones subía el farero?',o:['Ciento veinte','Doce','Mil']},{vf:'Hoy el faro sigue necesitando un farero para encender la luz.',r:false},{p:'¿De qué colores es el faro?',o:['Blanco y rojo','Azul y blanco','Verde y amarillo']},{sel:'Toca la palabra que nombra a la persona que cuidaba el faro.',w:['farero']}]},
 {t:'Una amiga nueva',x:'Cuando Aisha llegó al colegio, no conocía a nadie y solo hablaba un poco de español. En el recreo se quedó sola junto a la valla. Irene se acercó y le ofreció la mitad de su bocadillo. No necesitaron muchas palabras: jugaron a la comba y se rieron un montón. Ahora Aisha le enseña palabras en árabe a Irene, e Irene le enseña canciones en español.',
  q:[{p:'¿Cómo estaba Aisha el primer día en el recreo?',o:['Sola, porque no conocía a nadie','Jugando al fútbol','Enfadada con Irene']},{p:'¿Qué le ofreció Irene?',o:['La mitad de su bocadillo','Un juguete','Un libro']},{p:'¿A qué jugaron?',o:['A la comba','Al escondite','Al fútbol']},{vf:'Aisha le enseña palabras en árabe a Irene.',r:true},{sel:'Toca la palabra que dice junto a qué se quedó Aisha.',w:['valla.','valla']}]},
 {t:'La lechuza del campanario',x:'En el campanario de la iglesia del pueblo vive una lechuza. Durante el día duerme quieta entre las campanas, y cuando se hace de noche sale a cazar ratones por los campos. Los vecinos la quieren mucho porque, gracias a ella, hay menos ratones en los graneros. Su vuelo es tan silencioso que casi nadie la ha oído nunca.',
  q:[{p:'¿Dónde vive la lechuza?',o:['En el campanario','En un granero','En una cueva']},{p:'¿Cuándo sale a cazar?',o:['De noche','Por la mañana','Al mediodía']},{vf:'El vuelo de la lechuza hace mucho ruido.',r:false},{p:'¿Por qué la quieren los vecinos?',o:['Porque caza los ratones','Porque canta muy bien','Porque toca las campanas']},{sel:'Toca la palabra que dice cómo es su vuelo.',w:['silencioso']}]}
];
G.lectura=()=>{
  const T=pick(L_TEXTS);const q=pick(T.q);const head=`<div class="lectura"><div class="lt">📖 ${esc(T.t)}</div>`;
  if(q.sel){const toks=T.x.split(' ').map(w=>({w}));const tg=toks.map((x,i)=>q.w.includes(x.w)||q.w.includes(x.w.replace(/[.,;:»«]/g,''))?i:-1).filter(i=>i>=0);
    return {kind:'select',single:tg.length===1,text:head+'</div><b>'+esc(q.sel)+'</b>',tokens:toks,target:tg,explain:`La respuesta es «${q.w[q.w.length-1].replace('.','')}». Vuelve a leer la frase donde aparece.`,plain:`[${T.t}] ${q.sel}`,showAnswer:q.w[q.w.length-1].replace('.',''),meta:{text:T.t}}}
  const body=head+`<p>${esc(T.x)}</p></div>`;
  if(q.vf!==undefined){const a=q.r?'Verdadero':'Falso';return mcQ(body+`<b>¿Verdadero o falso?</b> ${esc(q.vf)}`,a,['Verdadero','Falso'],`Es ${a.toLowerCase()}. Búscalo en el texto.`,{plain:`[${T.t}] V/F: ${q.vf}`,meta:{text:T.t}})}
  return mcQ(body+`<b>${esc(q.p)}</b>`,q.o[0],shuffle(q.o),`La respuesta es: ${esc(q.o[0])}.`,{plain:`[${T.t}] ${q.p}`,wide:true,meta:{text:T.t}});
};
/* --- vocabulario --- */
const L_SIN=[['contento','alegre'],['rápido','veloz'],['bonito','precioso'],['empezar','comenzar'],['enfadado','enojado'],['cara','rostro'],['miedo','temor'],['regalo','obsequio'],['andar','caminar'],['mirar','observar'],['grande','enorme'],['hablar','charlar']];
const L_ANT=[['alto','bajo'],['frío','caliente'],['día','noche'],['abrir','cerrar'],['subir','bajar'],['lleno','vacío'],['rápido','lento'],['mucho','poco'],['encender','apagar'],['ganar','perder'],['limpio','sucio'],['viejo','nuevo'],['dentro','fuera'],['triste','alegre']];
const L_FAM=[['pan',['panadero','panadería','empanada'],'pantalón'],['flor',['florero','floristería','florecer'],'flojo'],['mar',['marinero','marea','marino'],'marrón'],['zapato',['zapatero','zapatería','zapatilla'],'zanahoria'],['libro',['librería','librero','librito'],'libre'],['leche',['lechero','lechería','lechecita'],'lechuga'],['papel',['papelera','papelería','papelito'],'papá'],['casa',['casita','caserón','casero'],'cascada']];
G.vocab=(lv)=>{
  const t=Math.random();
  if(lv>=2&&t<0.35){const ant=Math.random()<0.5;const pr=shuffle(ant?L_ANT:L_SIN).slice(0,4);return {kind:'match',text:`Relaciona cada palabra con su <b>${ant?'antónimo (lo contrario)':'sinónimo (significa lo mismo)'}</b>:`,pairs:pr.map(p=>[p[0],p[1]]),explain:pr.map(p=>p[0]+' → '+p[1]).join(' · '),plain:`${ant?'Antónimos':'Sinónimos'}: ${pr.map(p=>p[0]).join(', ')}`,meta:{ant}}}
  if(lv===3&&t<0.7||lv===2&&t<0.55){const [root,fam,intr]=pick(L_FAM);return mcQ(`¿Qué palabra <b>NO</b> es de la familia de «${root}»?`,intr,shuffle([intr,...fam]),`«${fam.join('», «')}» vienen de «${root}». «${intr}» se parece, pero no tiene nada que ver con ${root==='leche'?'la':'el'} ${root}.`,{plain:`Familia de «${root}»`,meta:{root}})}
  const ant=Math.random()<0.5;const L=ant?L_ANT:L_SIN;const [a,b]=pick(L);const ds=shuffle(L.filter(p=>p[0]!==a)).slice(0,3).map(p=>p[1]).filter(x=>x!==b);if(ant)ds.push(pick(L_SIN.filter(p=>p[0]===a||p[1]===a).map(p=>p[0]===a?p[1]:p[0]).concat(['igual'])));
  return mcQ(`¿Cuál es el <b>${ant?'antónimo':'sinónimo'}</b> de «${a}»?`,b,opts(b,ds),`${ant?'Antónimo: significa lo contrario':'Sinónimo: significa lo mismo'}. «${a}» → <b>${b}</b>.`,{plain:`${ant?'Antónimo':'Sinónimo'} de «${a}»`,meta:{ant}});
};

/* ===================== LENGUA: ACENTOS ===================== */
const L_WORDS_EXTRA='le-ón:1 bom-bón:1 me-lón:1 ta-pón:1 com-pás:1 in-glés:1 por-tu-gués:2 fran-cés:1 co-mió:1 can-tó:1 be-bé:1 me-nú:1 sar-tén:1 a-de-más:2 vol-cán:1 a-trás:1 a-quí:1 a-llí:1 ja-más:1 sa-lón:1 ma-má:1 pa-pá:1 bo-tón:1 bo-ti-quín:2 a-mor:1 ca-lor:1 me-tal:1 fe-liz:1 pa-pel:1 ju-gar:1 co-mer:1 vi-vir:1 a-zul:1 a-ni-mal:2 hos-pi-tal:2 mu-jer:1 can-tar:1 es-pa-ñol:2 ú-til:0 ca-rác-ter:1 már-mol:0 frá-gil:0 dé-bil:0 á-gil:0 cón-dor:0 li-bro:0 co-che:0 flo-res:0 lu-nes:0 mar-tes:0 za-pa-to:1 ca-mi-sa:1 re-su-men:1 cri-sis:0 co-mi-da:1 can-tan:0 vi-vi-mos:1 mi-cró-fo-no:1 rá-pi-do:0 pá-gi-na:0 nú-me-ro:0 pi-ja-ma:1 cá-ma-ra:0 brú-ju-la:0 sím-bo-lo:0 pi-rá-mi-de:1 lá-pi-ces:0 e-xá-me-nes:1 jó-ve-nes:0 prín-ci-pe:0 ú-ni-co:0 fá-bri-ca:0 có-mo-do:0 pá-ja-ros:0 hú-me-da:0';
L_WORDS_EXTRA.split(' ').forEach(s=>{const [w,i]=s.split(':');const sy=w.split('-');const k=+i;if(L_WORDS.some(x=>x.word===sy.join('')))return;const pos=sy.length-1-k;L_WORDS.push({sy,word:sy.join(''),k,type:pos===0?'aguda':pos===1?'llana':'esdrújula',tilde:/[áéíóú]/.test(w)})});
const findW=w=>L_WORDS.find(x=>x.word===String(w).toLowerCase().replace(/[.,;:¡!¿?«»]/g,''));
const POSN=['última','penúltima','antepenúltima','anterior a la antepenúltima'];
function endsNSV(W){return /[nsaeiouáéíóú]$/.test(W.word)}
function whyShort(W){const end=W.word.slice(-1);const p=POSN[W.sy.length-1-W.k];
  if(W.type==='esdrújula')return `${W.sy.join('-')}: suena fuerte «${W.sy[W.k]}», la ${p} sílaba → esdrújula. Las esdrújulas <b>siempre</b> llevan tilde.`;
  if(W.type==='aguda')return `${W.sy.join('-')}: suena fuerte «${W.sy[W.k]}», la última sílaba → aguda. Termina en «${noTilde(end)}», ${endsNSV(W)?'que es n, s o vocal → <b>lleva tilde</b>':'que no es n, s ni vocal → <b>no lleva tilde</b>'}.`;
  return `${W.sy.join('-')}: suena fuerte «${W.sy[W.k]}», la penúltima sílaba → llana. Termina en «${noTilde(end)}», ${endsNSV(W)?'que es n, s o vocal → <b>no lleva tilde</b>':'que no es n, s ni vocal → <b>lleva tilde</b>'}.`}
G.acentos=(lv)=>{
  const t=Math.random();
  const W=pick(lv===1?L_WORDS.filter(x=>x.sy.length<=3):L_WORDS);const bare=noTilde(W.word);
  if(lv===1||t<0.35)return mcQ(`¿Lleva tilde esta palabra?<span class="big">${esc(bare)}</span>`,W.tilde?'Sí':'No',['Sí','No'],`Se escribe <b>${W.word}</b>. ${whyShort(W)}`,{plain:`¿Lleva tilde «${bare}»?`,say:W.word,meta:{w:W}});
  if(lv===2||t<0.75)return {kind:'accent',text:'Pon la tilde donde haga falta. Toca la vocal que la lleva o pulsa «No lleva tilde».',word:W.word,bare,explain:`Se escribe <b>${W.word}</b>. ${whyShort(W)}`,plain:`Poner tilde a «${bare}»`,say:W.word,meta:{w:W}};
  const bad=pick(L_WORDS.filter(x=>x.tilde));const others=shuffle(L_WORDS.filter(x=>x!==bad)).slice(0,3);const wrongStr=Math.random()<0.6?noTilde(bad.word):(wrongTilde(bad.word)||noTilde(bad.word));const opts2=[wrongStr,...others.map(x=>x.word)];
  return mcQ('Solo una de estas palabras está <b>mal escrita</b>. ¿Cuál es?',wrongStr,shuffle(opts2),`«${wrongStr}» está mal: se escribe <b>${bad.word}</b>. ${whyShort(bad)}`,{plain:`Mal escrita entre: ${opts2.join(', ')}`,meta:{w:bad}});
};
G.tonica=(lv)=>{
  const t=Math.random();
  if(lv===1||t<0.4){const W=pick(L_WORDS);return mcQ(`¿Cómo es esta palabra?<div class="sylrow" style="margin:12px 0">${W.sy.map((s,i)=>`<span class="${lv===1&&i===W.k?'ton':''}">${s}</span>`).join('')}</div>${lv===1?'<div class="muted" style="font-weight:700;text-align:center">La sílaba que suena más fuerte está en amarillo.</div>':''}`,cap(W.type),L_TYPES,whyShort(W),{plain:`Tipo de «${W.word}»`,say:W.word,meta:{w:W}})}
  if(lv<3||t<0.85){const ws=[];for(const ty of shuffle(['aguda','llana','esdrújula','aguda','llana','esdrújula'])){const c=shuffle(L_WORDS.filter(x=>x.type===ty&&!ws.includes(x)))[0];if(c)ws.push(c)}
    return {kind:'classify',text:'Di cada palabra en voz alta y clasifícala según dónde suena más fuerte:',cats:L_TYPES,items:ws.map(W=>({t:W.word,c:cap(W.type)})),explain:'Aguda: fuerza en la última sílaba (ra-<b>tón</b>). Llana: en la penúltima (<b>me</b>-sa). Esdrújula: en la antepenúltima (<b>pá</b>-ja-ro).',plain:'Clasificar agudas, llanas y esdrújulas',meta:{words:ws.map(w=>w.word)}}}
  const [q,a,o]=pick([['Una palabra aguda lleva tilde cuando termina en…','n, s o vocal',['cualquier consonante','l, r o z']],['Una palabra llana lleva tilde cuando termina en…','una consonante que no es n ni s',['n, s o vocal','cualquier letra']],['Las palabras esdrújulas llevan tilde…','siempre',['nunca','solo si terminan en n']],['¿En qué sílaba suena más fuerte una palabra llana?','En la penúltima',['En la última','En la antepenúltima']],['¿En qué sílaba suena más fuerte una palabra aguda?','En la última',['En la penúltima','En la primera siempre']]]);
  return mcQ(q,a,shuffle([a,...o]),`La respuesta es: <b>${a}</b>.`,{plain:q,meta:{}});
};
const DIAC=[
  ['{Él} vive en Ávila con su familia.','Él','El','«Él» con tilde es una persona (él, ella). «El» sin tilde va delante de un nombre: el perro.'],
  ['{El} perro de mi vecina ladra mucho.','El','Él','«El» sin tilde va delante de un nombre (el perro). «Él» con tilde es una persona.'],
  ['{Tú} eres mi mejor amiga.','Tú','Tu','«Tú» con tilde es la persona con la que hablas. «Tu» sin tilde indica de quién es algo: tu mochila.'],
  ['{Tu} mochila es de color azul.','Tu','Tú','«Tu» sin tilde indica de quién es: tu mochila. «Tú» con tilde es la persona: tú eres.'],
  ['Este regalo es para {mí}.','mí','mi','«Mí» con tilde es la persona: para mí. «Mi» sin tilde indica que algo es mío: mi casa.'],
  ['{Mi} casa tiene un jardín enorme.','Mi','Mí','«Mi» sin tilde indica de quién es: mi casa. «Mí» con tilde va después de para, a, de…: para mí.'],
  ['—¿Vienes al parque? —{Sí}, ahora voy.','Sí','Si','«Sí» con tilde es la respuesta afirmativa. «Si» sin tilde pone una condición: si llueve…'],
  ['{Si} llueve, no saldremos al patio.','Si','Sí','«Si» sin tilde pone una condición. «Sí» con tilde es para decir que sí.'],
  ['Mi abuela toma {té} con leche.','té','te','«Té» con tilde es la bebida. «Te» sin tilde: te quiero, te llamo.'],
  ['{Te} espero en la puerta del cole.','Te','Té','«Te» sin tilde: te espero. «Té» con tilde es la bebida.'],
  ['Quiero {más} macarrones, por favor.','más','mas','«Más» con tilde indica cantidad: más macarrones.']
];
G.diacrit=()=>{const [s,a,b,ex]=pick(DIAC.filter(d=>d[2]!=='mas'));const m=s.match(/^(.*)\{([^}]+)\}(.*)$/);
  return {kind:'blanks',text:'Elige la palabra correcta. ¡Ojo con la tilde!',parts:[m[1],{a:[a],opts:[a,b]},m[3]],bank:[],write:false,strict:true,explain:ex,plain:'Diacrítica: '+s.replace(/[{}]/g,''),meta:{diac:true}}};

/* ===================== conceptos ===================== */
const PLANETS_DEF=[
  {id:'num',name:'Numerilandia',color:'var(--num)',hex:'#4f8cff'},
  {id:'ops',name:'Operatón',color:'var(--ops)',hex:'#ff8a3d'},
  {id:'pro',name:'Problemia',color:'var(--pro)',hex:'#22b996'},
  {id:'med',name:'Medidor',color:'var(--med)',hex:'#a66bff'},
  {id:'geo',name:'Geometrix',color:'var(--geo)',hex:'#ff5fa2'},
  {id:'dat',name:'Datópolis',color:'var(--dat)',hex:'#f2b31b'},
  {id:'gram',name:'Gramaticalia',hex:'#e5484d',subject:'len'},
  {id:'orto',name:'Ortografía',hex:'#00a3c4',subject:'len'},
  {id:'lect',name:'Lectolandia',hex:'#2f9e6b',subject:'len'},
  {id:'acen',name:'Isla de las Tildes',hex:'#f76707',subject:'len'}
];
const SUBJ_BUILTIN=[{id:'mat',name:'Matemáticas',hex:'#4f8cff',builtin:true},{id:'len',name:'Lengua',hex:'#e5484d',builtin:true}];
const SKILLS=[
  ['valor','Valor posicional','num'],['letras','Números en letras','num'],['comparar','Ordenar y comparar','num'],['series','Series numéricas','num'],['romanos','Números romanos','num'],['ordinales','Números ordinales','num'],['negativos','Números negativos','num'],
  ['sumas','Sumas','ops'],['restas','Restas','ops'],['tablas','Tablas de multiplicar','ops'],['multiplicar','Multiplicar por una cifra','ops'],['dividir','Divisiones exactas','ops'],['valorn','El número que falta (n)','ops'],
  ['problemas','Problemas','pro'],['dinero','Decimales y dinero','pro'],['fracciones','Fracciones','pro'],
  ['tiempo','El tiempo','med'],['reloj','El reloj','med'],['unidades','Unidades de medida','med'],['area','Área y perímetro','med'],
  ['angulos','Rectas y ángulos','geo'],['triangulos','Triángulos','geo'],['cuadrilateros','Cuadriláteros','geo'],
  ['datos','Tablas y gráficos','dat'],
  ['sujeto','Sujeto y predicado','gram'],['verbo','El verbo','gram'],['tipospal','Sustantivos, adjetivos y verbos','gram'],
  ['tildes','Tildes en textos','acen'],['acentos','¿Lleva tilde? Ponla tú','acen'],['tonica','Agudas, llanas y esdrújulas','acen'],['diacrit','Tilde diacrítica (él/el, tú/tu…)','acen'],['silabas','Sílabas y sílaba tónica','orto'],['letras_l','Ortografía de letras y mayúsculas','orto'],
  ['lectura','Comprensión lectora','lect'],['vocab','Vocabulario','lect']
].map(([id,name,planet])=>({id,name,planet}));
const SK=Object.fromEntries(SKILLS.map(s=>[s.id,s]));
const ORDER=['valor','sumas','tiempo','angulos','restas','tablas','reloj','comparar','triangulos','series','valorn','problemas','letras','datos','romanos','negativos','dividir','cuadrilateros','unidades','fracciones','dinero','area','multiplicar','ordinales'];
const ORDER_LEN=['sujeto','acentos','lectura','tonica','verbo','tildes','silabas','vocab','diacrit','tipospal','letras_l'];
function makeQ(id,lv){const q=G[id](lv);q.skill=id;q.level=lv;if(!q.plain)q.plain=q.text.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();return q}
